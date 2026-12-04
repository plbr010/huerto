import "server-only";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { asService } from "./db";
import { env } from "./env";
import { accessStatus, lookupSession, type AccessStatus } from "./integration";

export const SESSION_COOKIE = "greendiet_session";
export const DEMO_CLOCK_COOKIE = "greendiet_demo_days";

/** Current time. In demo mode a cookie can move the clock forward to test "next week". */
export async function getNow(): Promise<Date> {
  const now = new Date();
  if (!env.demoEnabled) return now;
  const days = Number((await cookies()).get(DEMO_CLOCK_COOKIE)?.value ?? 0);
  if (!Number.isFinite(days) || days <= 0 || days > 400) return now;
  return new Date(now.getTime() + days * 86_400_000);
}

export interface Viewer {
  subscriberId: string;
  status: AccessStatus;
  currentPeriodEnd: Date | null;
  now: Date;
}

/** Who is this request, and what does the server say about their access? */
export async function getViewer(): Promise<Viewer | null> {
  const token = (await cookies()).get(SESSION_COOKIE)?.value;
  if (!token) return null;
  const now = await getNow();
  return asService(async (q) => {
    const sid = await lookupSession(q, token);
    if (!sid) return null;
    const a = await accessStatus(q, sid, now);
    return { subscriberId: sid, status: a.status, currentPeriodEnd: a.currentPeriodEnd, now };
  });
}

/** Gate for every subscriber page and action: active entitlement, checked on the server. */
export async function requireActive(): Promise<Viewer> {
  const v = await getViewer();
  if (!v) redirect("/access");
  if (v.status !== "active") redirect(`/access?status=${v.status}`);
  return v;
}
