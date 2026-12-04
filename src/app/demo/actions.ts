"use server";
/**
 * Demo-only actions. They simulate the funnel partner: every event is signed and POSTed to the
 * real integration endpoint, so the same verification, dedupe and ordering code runs.
 * Disabled (404) unless DEMO_MODE=true outside production.
 */
import crypto from "node:crypto";
import { cookies, headers } from "next/headers";
import { notFound, redirect } from "next/navigation";
import { asService } from "@/lib/server/db";
import { env } from "@/lib/server/env";
import { SIGNATURE_HEADER, sign } from "@/lib/server/integration";
import { DEMO_CLOCK_COOKIE, SESSION_COOKIE } from "@/lib/server/session";
import { PERSONAS } from "./personas";

async function origin() {
  const h = await headers();
  const host = h.get("host") ?? "localhost:3000";
  return `${host.startsWith("localhost") || host.startsWith("127.") ? "http" : "https"}://${host}`;
}

async function post(path: string, payload: unknown) {
  const body = JSON.stringify(payload);
  const res = await fetch(`${await origin()}${path}`, {
    method: "POST",
    headers: { "Content-Type": "application/json", [SIGNATURE_HEADER]: sign(env.funnelSecret, body) },
    body,
    cache: "no-store",
  });
  return { status: res.status, json: (await res.json().catch(() => ({}))) as Record<string, string> };
}

function guard() {
  if (!env.demoEnabled) notFound();
}

const iso = (d: Date) => d.toISOString();
const plusDays = (n: number) => new Date(Date.now() + n * 86_400_000);

function event(type: string, ext: string, extra: Record<string, unknown> = {}, occurredAt = new Date()) {
  return { event_id: `demo_${crypto.randomUUID()}`, type, occurred_at: iso(occurredAt), subscriber: { external_id: ext }, data: extra };
}

async function remember(line: string) {
  const jar = await cookies();
  const prev = (jar.get("greendiet_demo_log")?.value ?? "").split("|").filter(Boolean).slice(-7);
  jar.set("greendiet_demo_log", [...prev, line].join("|"), { path: "/demo", sameSite: "lax", httpOnly: true });
}

export async function demoEventAction(f: FormData) {
  guard();
  const persona = PERSONAS.find((p) => p.id === String(f.get("persona")));
  if (!persona) return;
  const kind = String(f.get("kind"));
  const ext = persona.id;
  let evt;
  switch (kind) {
    case "quiz":
      evt = event("quiz.completed", ext, { quiz: persona.quiz });
      break;
    case "pending":
      evt = event("access.pending", ext);
      break;
    case "granted":
      evt = event("access.granted", ext, { current_period_end: iso(plusDays(30)) });
      break;
    case "renewed":
      evt = event("access.renewed", ext, { current_period_end: iso(plusDays(60)) });
      break;
    case "expired":
      evt = event("access.expired", ext);
      break;
    case "late_pending":
      // Out-of-order: a "pending" that happened an hour ago arrives after "granted".
      evt = event("access.pending", ext, {}, new Date(Date.now() - 3_600_000));
      break;
    case "duplicate": {
      const last = (await cookies()).get(`greendiet_demo_last_${ext}`)?.value;
      if (!last) return redirect("/demo");
      evt = JSON.parse(Buffer.from(last, "base64url").toString());
      break;
    }
    default:
      return;
  }
  const r = await post("/api/integration/events", evt);
  (await cookies()).set(`greendiet_demo_last_${ext}`, Buffer.from(JSON.stringify(evt)).toString("base64url"), { path: "/demo", httpOnly: true, sameSite: "lax" });
  await remember(`${persona.name} · ${evt.type}${kind === "duplicate" ? " (resent)" : kind === "late_pending" ? " (late)" : ""} → HTTP ${r.status} ${r.json.outcome ?? r.json.error ?? ""}`);
  redirect("/demo");
}

/** One click: quiz + payment approved + one-time link, then follow the link like a real subscriber. */
export async function demoQuickStartAction(f: FormData) {
  guard();
  const persona = PERSONAS.find((p) => p.id === String(f.get("persona")));
  if (!persona) return;
  await post("/api/integration/events", event("quiz.completed", persona.id, { quiz: persona.quiz }, new Date(Date.now() - 1000)));
  await post("/api/integration/events", event("access.granted", persona.id, { current_period_end: iso(plusDays(30)) }));
  await remember(`${persona.name} · quiz.completed + access.granted`);
  await enter(persona.id);
}

export async function demoEnterAction(f: FormData) {
  guard();
  const persona = PERSONAS.find((p) => p.id === String(f.get("persona")));
  if (!persona) return;
  await enter(persona.id);
}

async function enter(ext: string) {
  const r = await post("/api/integration/access-links", { external_id: ext });
  if (r.status !== 200) {
    await remember(`access-link → HTTP ${r.status} ${r.json.error ?? ""}`);
    redirect("/demo");
  }
  const u = new URL(r.json.url);
  redirect(`${u.pathname}${u.search}`); // same path on whatever port the dev server runs
}

export async function demoResetAction(f: FormData) {
  guard();
  const persona = PERSONAS.find((p) => p.id === String(f.get("persona")));
  if (!persona) return;
  await asService((q) => q.query("delete from subscribers where external_id = $1", [persona.id]));
  const jar = await cookies();
  jar.delete(SESSION_COOKIE);
  await remember(`${persona.name} · reset (all data deleted)`);
  redirect("/demo");
}

export async function demoClockAction(f: FormData) {
  guard();
  const jar = await cookies();
  const cur = Number(jar.get(DEMO_CLOCK_COOKIE)?.value ?? 0) || 0;
  const next = String(f.get("op")) === "reset" ? 0 : Math.min(400, cur + 7);
  if (next === 0) jar.delete(DEMO_CLOCK_COOKIE);
  else jar.set(DEMO_CLOCK_COOKIE, String(next), { path: "/", sameSite: "lax", httpOnly: true });
  redirect("/demo");
}

export async function demoClearLogAction() {
  guard();
  (await cookies()).delete({ name: "greendiet_demo_log", path: "/demo" });
  redirect("/demo");
}
