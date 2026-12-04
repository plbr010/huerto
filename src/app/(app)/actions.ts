"use server";
/**
 * Server actions for the subscriber UI. Every action re-checks the session and the active
 * entitlement on the server (requireActive) and then calls the shared service layer, the same
 * functions the assistant uses when a proposal is applied.
 */
import { refresh } from "next/cache";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { ALLERGENS, INGREDIENT_MAP } from "../../../content/source/ingredients";
import { EQUIPMENT, MEAL_SLOTS } from "../../../content/schema";
import { LANG_COOKIE } from "@/lib/request-lang";
import * as app from "@/lib/server/app";
import { asService } from "@/lib/server/db";
import { sha256 } from "@/lib/server/integration";
import { getNow, requireActive, SESSION_COOKIE } from "@/lib/server/session";

const str = (f: FormData, k: string) => String(f.get(k) ?? "");
const list = (f: FormData, k: string) => f.getAll(k).map(String);

/** Only same-site relative paths are accepted as a return address. */
function safeBack(f: FormData, fallback: string) {
  const b = str(f, "back");
  return b.startsWith("/") && !b.startsWith("//") && !b.includes("\\") ? b : fallback;
}

function withParam(path: string, key: string, value: string) {
  const u = new URL(path, "http://x");
  u.searchParams.set(key, value);
  return u.pathname + u.search;
}

/** Runs a mutation; user-facing errors come back to the page as ?err=code. */
async function run(f: FormData, fallback: string, fn: (sid: string) => Promise<unknown>) {
  const { subscriberId } = await requireActive();
  try {
    await fn(subscriberId);
  } catch (e) {
    if (e instanceof app.UserError) redirect(withParam(safeBack(f, fallback), "err", e.code));
    throw e;
  }
  refresh();
}

// ── Plan ────────────────────────────────────────────────────────────────────
export async function mealStatusAction(f: FormData) {
  const status = str(f, "status");
  if (status !== "done" && status !== "skipped" && status !== "planned") return;
  await run(f, "/today", (sid) => app.setItemStatus(sid, str(f, "itemId"), status));
}

export async function pinAction(f: FormData) {
  await run(f, "/week", (sid) => app.togglePin(sid, str(f, "itemId")));
}

export async function undoSwapAction(f: FormData) {
  await run(f, "/today", (sid) => app.undoSwap(sid, str(f, "itemId")));
}

export async function swapAction(f: FormData) {
  const back = safeBack(f, "/today");
  await run(f, back, (sid) => app.swapItem(sid, str(f, "itemId"), str(f, "recipeId")));
  redirect(back);
}

export async function regenerateAction(f: FormData) {
  await run(f, "/week", async (sid) => app.regenerateWeek(sid, await getNow()));
}

export async function moveStatusAction(f: FormData) {
  const status = str(f, "status");
  if (status !== "done" && status !== "planned") return;
  await run(f, "/move", (sid) => app.setMovementStatus(sid, str(f, "id"), status));
}

// ── Recipes ─────────────────────────────────────────────────────────────────
export async function favoriteAction(f: FormData) {
  await run(f, "/explore", (sid) => app.setFavorite(sid, str(f, "recipeId"), str(f, "on") === "1"));
}

export async function hideAction(f: FormData) {
  await run(f, "/explore", (sid) => app.setHidden(sid, str(f, "recipeId"), str(f, "on") === "1"));
}

export async function rateAction(f: FormData) {
  await run(f, "/explore", (sid) => app.rateRecipe(sid, str(f, "recipeId"), Number(str(f, "stars"))));
}

/** Analytics pings from client components: names are whitelisted, props are enumerations only. */
export async function trackAction(name: "cook_mode_started" | "workout_started" | "shopping_list_opened", props?: { focus?: string }) {
  const { subscriberId } = await requireActive();
  if (!["cook_mode_started", "workout_started", "shopping_list_opened"].includes(name)) return;
  await app.trackEvent(subscriberId, name, props);
}

export async function cookDoneAction(itemId: string) {
  const { subscriberId } = await requireActive();
  try {
    await app.setItemStatus(subscriberId, itemId, "done");
  } catch (e) {
    if (!(e instanceof app.UserError)) throw e;
  }
}

// ── Shopping ────────────────────────────────────────────────────────────────
export async function shopCheckAction(f: FormData) {
  await run(f, "/shopping", (sid) => app.toggleShoppingCheck(sid, str(f, "weekStart"), str(f, "ingredientId"), str(f, "on") === "1"));
}

// ── Progress, challenges, review ────────────────────────────────────────────
function intIn(v: string, min: number, max: number): number | null {
  if (v === "") return null;
  const n = Number(v);
  return Number.isInteger(n) && n >= min && n <= max ? n : null;
}

export async function checkinAction(f: FormData) {
  await run(f, "/progress", async (sid) => {
    const units = str(f, "units");
    const w = str(f, "weight").replace(",", ".");
    let kg = w === "" ? null : Number(w);
    if (kg !== null && (!Number.isFinite(kg) || kg <= 0 || kg > 700)) throw new app.UserError("invalid");
    if (kg !== null && units === "us") kg = Math.round((kg / 2.20462) * 10) / 10;
    await app.saveCheckin(sid, {
      day: (await getNow()).toISOString().slice(0, 10),
      energy: intIn(str(f, "energy"), 1, 5),
      mood: intIn(str(f, "mood"), 1, 5),
      water_glasses: intIn(str(f, "water"), 0, 30),
      weight_kg: kg,
      note: str(f, "note").trim() || null,
    });
  });
  redirect(withParam(safeBack(f, "/progress"), "msg", "saved"));
}

export async function challengeDayAction(f: FormData) {
  await run(f, "/guides", (sid) => app.markChallengeDay(sid, str(f, "challengeId"), Number(str(f, "day")), str(f, "on") === "1"));
}

export async function reviewAction(f: FormData) {
  const weekStart = str(f, "weekStart");
  let applied = 0;
  await run(f, "/review", async (sid) => {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(weekStart)) throw new app.UserError("invalid");
    const accept = list(f, "accept");
    const answers: Record<string, string | number> = {};
    const feel = intIn(str(f, "feel"), 1, 5);
    if (feel !== null) answers.feel = feel;
    const hard = str(f, "hard");
    if (["time", "energy", "ingredients", "taste", "nothing"].includes(hard)) answers.hard = hard;
    await app.saveWeeklyReview(sid, weekStart, answers, accept);
    applied = accept.length;
  });
  redirect(`/review?week=${weekStart}&msg=done&n=${applied}`);
}

// ── Preferences ─────────────────────────────────────────────────────────────
const DIETS = ["vegan", "vegetarian", "mostly_plant"] as const;
const LEVELS = ["beginner", "intermediate", "advanced"] as const;
const IMPACTS = ["none", "low", "moderate", "high"] as const;
const GOALS = ["eat_more_plants", "energy", "weight", "save_time", "save_money", "move_more", "sleep", "digestion"];
const pick = <T extends string>(v: string, opts: readonly T[], fallback: T): T => ((opts as readonly string[]).includes(v) ? (v as T) : fallback);
const clampInt = (v: string, min: number, max: number, fallback: number) => {
  const n = Number(v);
  return Number.isFinite(n) ? Math.min(max, Math.max(min, Math.round(n))) : fallback;
};

export async function savePrefsAction(f: FormData) {
  const onboarding = str(f, "onboarding") === "1";
  const { subscriberId } = await requireActive();
  const section = str(f, "section"); // "food" | "move" | "app" | "welcome"
  const patch: app.ProfilePatch = {};
  if (section === "food" || section === "welcome") {
    patch.diet = pick(str(f, "diet"), DIETS, "vegetarian");
    patch.allergens = list(f, "allergens").filter((a) => (ALLERGENS as readonly string[]).includes(a));
    patch.meal_slots = (list(f, "meal_slots").filter((s) => (MEAL_SLOTS as readonly string[]).includes(s)) as app.Profile["meal_slots"]);
    if (!patch.meal_slots.length) patch.meal_slots = ["lunch", "dinner"];
    patch.max_cook_min = clampInt(str(f, "max_cook_min"), 10, 120, 40);
    patch.household = clampInt(str(f, "household"), 1, 8, 2);
  }
  if (section === "food") {
    patch.excluded_ingredients = list(f, "excluded").filter((i) => Object.hasOwn(INGREDIENT_MAP, i));
    patch.goals = list(f, "goals").filter((g) => GOALS.includes(g));
    patch.flavor_likes = list(f, "flavors").filter((x) => /^[a-z_]{2,30}$/.test(x)).slice(0, 20);
  }
  if (section === "move") {
    patch.fitness_level = pick(str(f, "fitness_level"), LEVELS, "beginner");
    patch.max_impact = pick(str(f, "max_impact"), IMPACTS, "low");
    patch.equipment = list(f, "equipment").filter((e) => (EQUIPMENT as readonly string[]).includes(e));
    patch.workouts_per_week = clampInt(str(f, "workouts_per_week"), 0, 7, 3);
    patch.workout_min = clampInt(str(f, "workout_min"), 10, 60, 20);
  }
  if (section === "app" || section === "welcome") {
    patch.locale = str(f, "locale") === "es-ES" ? "es-ES" : "en-US";
    patch.units = str(f, "units") === "us" ? "us" : "metric";
  }
  if (section === "app") {
    const time = /^\d{2}:\d{2}$/.test(str(f, "reminder_time")) ? str(f, "reminder_time") : "18:00";
    patch.reminders = { enabled: str(f, "reminders") === "1", time };
  }
  await app.updateProfile(subscriberId, patch, { onboarded: onboarding });
  if (patch.locale) (await cookies()).set(LANG_COOKIE, patch.locale.slice(0, 2), { path: "/", sameSite: "lax", maxAge: 60 * 60 * 24 * 365 });
  if (onboarding) redirect("/today");
  redirect(`/settings?msg=saved#${section}`);
}

export async function dismissInferenceAction(f: FormData) {
  await run(f, "/settings", (sid) => app.dismissInference(sid, str(f, "key")));
}

export async function confirmDislikeAction(f: FormData) {
  await run(f, "/settings", (sid) => app.confirmDislike(sid, str(f, "ingredientId")));
}

// ── Account ─────────────────────────────────────────────────────────────────
export async function deleteAccountAction(f: FormData) {
  if (str(f, "confirm").trim() !== "DELETE") redirect("/settings?err=invalid#account");
  const { subscriberId } = await requireActive();
  await app.deleteAccount(subscriberId);
  const jar = await cookies();
  const token = jar.get(SESSION_COOKIE)?.value;
  if (token) await asService((q) => q.query("delete from sessions where token_hash = $1", [sha256(token)]));
  jar.delete(SESSION_COOKIE);
  redirect("/access?status=deleted");
}
