/**
 * Funnel integration contract (see docs/integration-contract.md).
 *
 * The partner's backend (never a browser) sends HMAC-signed requests:
 *   POST /api/integration/events        access + quiz events, idempotent by event_id
 *   POST /api/integration/access-links  returns a one-time login URL for a subscriber
 *
 * Signature header:  X-Green-Diet-Signature: t=<unix seconds>,v1=<hex HMAC-SHA256(secret, `${t}.${rawBody}`)>
 * Requests older/newer than 5 minutes are rejected (replay protection).
 */
import crypto from "node:crypto";
import { z } from "zod";
import { ALLERGENS, INGREDIENT_MAP } from "../../../content/source/ingredients";
import type { Queryable } from "./db";

export const SIGNATURE_HEADER = "x-green-diet-signature";
const TOLERANCE_SEC = 300;

export function sign(secret: string, body: string, t = Math.floor(Date.now() / 1000)): string {
  const mac = crypto.createHmac("sha256", secret).update(`${t}.${body}`).digest("hex");
  return `t=${t},v1=${mac}`;
}

export function verifySignature(secret: string, body: string, header: string | null, nowSec = Math.floor(Date.now() / 1000)): boolean {
  if (!secret || !header) return false;
  const parts = Object.fromEntries(header.split(",").map((p) => p.trim().split("=", 2) as [string, string]));
  const t = Number(parts.t);
  if (!Number.isFinite(t) || Math.abs(nowSec - t) > TOLERANCE_SEC || !parts.v1) return false;
  const expected = crypto.createHmac("sha256", secret).update(`${t}.${body}`).digest("hex");
  const a = Buffer.from(expected, "hex");
  const b = Buffer.from(parts.v1, "hex");
  return a.length === b.length && crypto.timingSafeEqual(a, b);
}

export const sha256 = (s: string) => crypto.createHash("sha256").update(s).digest("hex");
export const randomToken = () => crypto.randomBytes(32).toString("base64url");

// ── Event schema ────────────────────────────────────────────────────────────
const externalId = z.string().min(1).max(200).regex(/^[A-Za-z0-9._:-]+$/, "opaque id: letters, digits, . _ : -");

export const quizSchema = z
  .object({
    locale: z.enum(["en-US", "es-ES"]).optional(),
    units: z.enum(["metric", "us"]).optional(),
    diet: z.enum(["vegan", "vegetarian", "mostly_plant"]).optional(),
    allergens: z.array(z.enum(ALLERGENS)).max(14).optional(),
    excluded_ingredients: z
      .array(z.string().refine((id) => Object.hasOwn(INGREDIENT_MAP, id), "unknown ingredient id"))
      .max(50)
      .optional(),
    meal_slots: z.array(z.enum(["breakfast", "lunch", "dinner", "snack"])).min(1).optional(),
    max_cook_min: z.number().int().min(10).max(120).optional(),
    household: z.number().int().min(1).max(8).optional(),
    goals: z.array(z.enum(["eat_more_plants", "energy", "weight", "save_time", "save_money", "move_more", "sleep", "digestion"])).max(8).optional(),
    flavor_likes: z.array(z.string().max(40)).max(20).optional(),
    fitness_level: z.enum(["beginner", "intermediate", "advanced"]).optional(),
    max_impact: z.enum(["none", "low", "moderate", "high"]).optional(),
    equipment: z.array(z.enum(["none", "mat", "chair", "wall", "dumbbells", "resistance_band", "step", "towel"])).optional(),
    workouts_per_week: z.number().int().min(0).max(7).optional(),
    workout_min: z.number().int().min(10).max(60).optional(),
  })
  .strict();
export type Quiz = z.infer<typeof quizSchema>;

export const eventSchema = z.object({
  event_id: z.string().min(8).max(200),
  type: z.enum(["access.pending", "access.granted", "access.renewed", "access.expired", "access.revoked", "quiz.completed"]),
  occurred_at: z.iso.datetime({ offset: true }),
  subscriber: z.object({ external_id: externalId }),
  data: z
    .object({
      current_period_end: z.iso.datetime({ offset: true }).optional(),
      quiz: quizSchema.optional(),
    })
    .default({}),
});
export type IntegrationEvent = z.infer<typeof eventSchema>;

export type EventOutcome = "applied" | "duplicate" | "stale" | "ignored";

async function upsertSubscriber(q: Queryable, ext: string): Promise<string> {
  const id = crypto.randomUUID();
  const rows = await q.query<{ id: string }>(
    `insert into subscribers (id, external_id) values ($1, $2)
     on conflict (external_id) do update set external_id = excluded.external_id returning id`,
    [id, ext],
  );
  await q.query("insert into profiles (subscriber_id) values ($1) on conflict do nothing", [rows[0].id]);
  return rows[0].id;
}

/** Apply one verified event. Idempotent (event_id) and order-safe (occurred_at). */
export async function processEvent(q: Queryable, evt: IntegrationEvent): Promise<{ outcome: EventOutcome; subscriberId: string }> {
  const dup = await q.query("select 1 from integration_events where event_id = $1", [evt.event_id]);
  if (dup.length) {
    const [s] = await q.query<{ id: string }>("select id from subscribers where external_id = $1", [evt.subscriber.external_id]);
    return { outcome: "duplicate", subscriberId: s?.id ?? "" };
  }
  const sid = await upsertSubscriber(q, evt.subscriber.external_id);
  const at = new Date(evt.occurred_at);
  let outcome: EventOutcome = "applied";

  if (evt.type === "quiz.completed") {
    if (!evt.data.quiz) outcome = "ignored";
    else outcome = await applyQuiz(q, sid, evt.data.quiz, at);
  } else {
    const status = evt.type === "access.pending" ? "pending" : evt.type === "access.granted" || evt.type === "access.renewed" ? "active" : "expired";
    const end = evt.data.current_period_end ? new Date(evt.data.current_period_end) : null;
    const rows = await q.query<{ subscriber_id: string }>(
      `insert into entitlements (subscriber_id, status, current_period_end, last_event_at) values ($1, $2, $3, $4)
       on conflict (subscriber_id) do update set status = excluded.status, current_period_end = excluded.current_period_end,
         last_event_at = excluded.last_event_at, updated_at = now()
       where entitlements.last_event_at < excluded.last_event_at
       returning subscriber_id`,
      [sid, status, end, at],
    );
    if (!rows.length) outcome = "stale"; // an equal-or-newer event already decided the state
    // Sessions are kept on expiry on purpose: every page and action re-checks the entitlement, so an
    // expired subscriber can see why, renew, and still download their data, but cannot use the app.
  }
  await q.query(
    "insert into integration_events (event_id, type, external_id, occurred_at, outcome) values ($1, $2, $3, $4, $5)",
    [evt.event_id, evt.type, evt.subscriber.external_id, at, outcome],
  );
  return { outcome, subscriberId: sid };
}

/** Quiz answers seed preferences; once the subscriber edits them in the app, the app wins. */
async function applyQuiz(q: Queryable, sid: string, quiz: Quiz, at: Date): Promise<EventOutcome> {
  const [p] = await q.query<{ user_edited_at: Date | null; quiz_applied_at: Date | null }>(
    "select user_edited_at, quiz_applied_at from profiles where subscriber_id = $1",
    [sid],
  );
  if (p?.user_edited_at) return "ignored";
  if (p?.quiz_applied_at && new Date(p.quiz_applied_at) >= at) return "stale";
  const cols: Record<string, unknown> = {
    locale: quiz.locale,
    units: quiz.units,
    diet: quiz.diet,
    allergens: quiz.allergens,
    excluded_ingredients: quiz.excluded_ingredients,
    meal_slots: quiz.meal_slots,
    max_cook_min: quiz.max_cook_min,
    household: quiz.household,
    goals: quiz.goals,
    flavor_likes: quiz.flavor_likes,
    fitness_level: quiz.fitness_level,
    max_impact: quiz.max_impact,
    equipment: quiz.equipment,
    workouts_per_week: quiz.workouts_per_week,
    workout_min: quiz.workout_min,
  };
  const set: string[] = [];
  const vals: unknown[] = [sid];
  for (const [k, v] of Object.entries(cols)) {
    if (v === undefined) continue;
    vals.push(v);
    set.push(`${k} = $${vals.length}`);
  }
  vals.push(at);
  set.push(`quiz_applied_at = $${vals.length}`, `source = 'quiz'`, "updated_at = now()");
  await q.query(`update profiles set ${set.join(", ")} where subscriber_id = $1`, vals);
  return "applied";
}

// ── Access links and sessions ───────────────────────────────────────────────
export const ACCESS_LINK_TTL_MIN = 15;
export const SESSION_TTL_DAYS = 30;

export async function issueAccessToken(q: Queryable, externalIdValue: string): Promise<{ token: string; expiresAt: Date } | null> {
  const [s] = await q.query<{ id: string }>("select id from subscribers where external_id = $1", [externalIdValue]);
  if (!s) return null;
  const token = randomToken();
  const expiresAt = new Date(Date.now() + ACCESS_LINK_TTL_MIN * 60_000);
  await q.query("insert into access_tokens (token_hash, subscriber_id, expires_at) values ($1, $2, $3)", [sha256(token), s.id, expiresAt]);
  return { token, expiresAt };
}

/** Single use: a token works once and only before it expires. */
export async function consumeAccessToken(q: Queryable, token: string): Promise<string | null> {
  if (!token || token.length > 100) return null;
  const rows = await q.query<{ subscriber_id: string }>(
    "update access_tokens set used_at = now() where token_hash = $1 and used_at is null and expires_at > now() returning subscriber_id",
    [sha256(token)],
  );
  return rows[0]?.subscriber_id ?? null;
}

export async function createSession(q: Queryable, subscriberId: string): Promise<{ token: string; expiresAt: Date }> {
  const token = randomToken();
  const expiresAt = new Date(Date.now() + SESSION_TTL_DAYS * 86_400_000);
  await q.query("insert into sessions (token_hash, subscriber_id, expires_at) values ($1, $2, $3)", [sha256(token), subscriberId, expiresAt]);
  return { token, expiresAt };
}

export async function lookupSession(q: Queryable, token: string): Promise<string | null> {
  if (!token || token.length > 100) return null;
  const rows = await q.query<{ subscriber_id: string }>("select subscriber_id from sessions where token_hash = $1 and expires_at > now()", [sha256(token)]);
  return rows[0]?.subscriber_id ?? null;
}

export type AccessStatus = "active" | "pending" | "expired" | "none";

/** Server-side entitlement decision. `now` lets the demo clock move forward. */
export async function accessStatus(q: Queryable, subscriberId: string, now: Date): Promise<{ status: AccessStatus; currentPeriodEnd: Date | null }> {
  const [e] = await q.query<{ status: string; current_period_end: Date | null }>(
    "select status, current_period_end from entitlements where subscriber_id = $1",
    [subscriberId],
  );
  if (!e) return { status: "none", currentPeriodEnd: null };
  const end = e.current_period_end ? new Date(e.current_period_end) : null;
  if (e.status === "active" && end && end.getTime() < now.getTime()) return { status: "expired", currentPeriodEnd: end };
  return { status: e.status as AccessStatus, currentPeriodEnd: end };
}
