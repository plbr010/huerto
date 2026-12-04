/**
 * Activation analytics without personal data.
 * - The id is an HMAC of the subscriber id (pseudonymous, not reversible without the salt).
 * - Only whitelisted event names and property keys are stored; values must be short
 *   enumerations or small numbers. Weight, allergies, notes, chat text, emails: never.
 */
import crypto from "node:crypto";
import type { Queryable } from "./db";
import { env } from "./env";

export const EVENTS = {
  app_opened: [],
  plan_generated: ["generation"],
  plan_regenerated: [],
  recipe_opened: ["source"],
  cook_mode_started: [],
  meal_completed: ["slot"],
  meal_swapped: ["slot"],
  swap_undone: [],
  favorite_added: [],
  shopping_list_opened: [],
  shopping_item_checked: [],
  workout_started: ["focus"],
  workout_completed: ["focus"],
  checkin_saved: [],
  weekly_review_completed: ["applied_count"],
  preferences_updated: [],
  assistant_message_sent: ["simulated"],
  assistant_proposal_applied: ["kind"],
  guide_opened: [],
  challenge_day_completed: [],
  data_exported: [],
} as const satisfies Record<string, readonly string[]>;

export type EventName = keyof typeof EVENTS;

export function anonId(subscriberId: string): string {
  return crypto.createHmac("sha256", env.analyticsSalt || "unset").update(subscriberId).digest("hex").slice(0, 24);
}

export function sanitizeProps(name: EventName, props: Record<string, unknown> = {}): Record<string, string | number | boolean> {
  const allowed: readonly string[] = EVENTS[name];
  const out: Record<string, string | number | boolean> = {};
  for (const k of allowed) {
    const v = props[k];
    if (typeof v === "number" && Number.isFinite(v) && Math.abs(v) < 10_000) out[k] = v;
    else if (typeof v === "boolean") out[k] = v;
    else if (typeof v === "string" && /^[a-z_]{1,32}$/.test(v)) out[k] = v;
  }
  return out;
}

export async function track(q: Queryable, subscriberId: string, name: EventName, props?: Record<string, unknown>) {
  if (!(name in EVENTS)) return;
  await q.query("insert into analytics_events (anon_id, name, props) values ($1, $2, $3)", [anonId(subscriberId), name, JSON.stringify(sanitizeProps(name, props))]);
}
