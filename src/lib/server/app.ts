/**
 * Application service layer: the only place that combines the database and the engine.
 * Every subscriber read/write goes through `asSubscriber` (RLS enforced).
 * These functions are the single set of mutations used by both the UI and the assistant.
 */
import type { Exercise, MealSlot, Recipe } from "../../../content/schema";
import { generateMovementWeek, type MovePrefs, type MovementSession } from "../engine/movement";
import {
  alternatives,
  blockReason,
  dayIndex,
  generateWeek,
  emptyWeek,
  inferPreferences,
  passesHardFilters,
  score,
  seedFor,
  weekStartOf,
  type Diet,
  type History,
  type Prefs,
  type Reason,
  type SignalLite,
} from "../engine/plan";
import { buildShoppingList } from "../engine/shopping";
import { INGREDIENT_MAP } from "../../../content/source/ingredients";
import { track, type EventName } from "./analytics";
import { asService, asSubscriber, type Queryable } from "./db";

// ── Catalog (read-only, cached per process) ─────────────────────────────────
interface Catalog {
  recipes: Map<string, Recipe>;
  exercises: Map<string, Exercise>;
}
const cg = globalThis as unknown as { __greenDietCatalog?: Promise<Catalog> };

export function getCatalog(): Promise<Catalog> {
  if (!cg.__greenDietCatalog) {
    cg.__greenDietCatalog = asService(async (q) => {
      const rs = await q.query<{ data: Recipe }>("select data from recipes where status = 'published' order by id");
      const es = await q.query<{ data: Exercise }>("select data from exercises where status = 'published' order by id");
      return { recipes: new Map(rs.map((r) => [r.data.id, r.data])), exercises: new Map(es.map((e) => [e.data.id, e.data])) };
    });
    cg.__greenDietCatalog.catch(() => (cg.__greenDietCatalog = undefined));
  }
  return cg.__greenDietCatalog;
}

export async function trackEvent(subscriberId: string, name: EventName, props?: Record<string, unknown>) {
  await asService((q) => track(q, subscriberId, name, props));
}

// ── Profile ─────────────────────────────────────────────────────────────────
export interface Profile {
  locale: "en-US" | "es-ES";
  units: "metric" | "us";
  diet: Diet;
  allergens: string[];
  excluded_ingredients: string[];
  meal_slots: MealSlot[];
  max_cook_min: number;
  household: number;
  goals: string[];
  flavor_likes: string[];
  equipment: string[];
  fitness_level: "beginner" | "intermediate" | "advanced";
  max_impact: "none" | "low" | "moderate" | "high";
  workouts_per_week: number;
  workout_min: number;
  reminders: { enabled: boolean; time: string };
  dismissed_inferences: string[];
  source: string;
  onboarded_at: Date | null;
}

export async function getProfile(q: Queryable, sid: string): Promise<Profile> {
  const [p] = await q.query<Profile>("select * from profiles where subscriber_id = $1", [sid]);
  if (!p) throw new Error("profile missing");
  return p;
}

export const toPrefs = (p: Profile): Prefs => ({
  diet: p.diet,
  allergens: p.allergens,
  excluded: p.excluded_ingredients,
  slots: p.meal_slots,
  maxCookMin: p.max_cook_min,
  household: p.household,
  goals: p.goals,
  flavorLikes: p.flavor_likes,
  dismissedInferences: p.dismissed_inferences,
});

export const toMovePrefs = (p: Profile): MovePrefs => ({
  level: p.fitness_level,
  maxImpact: p.max_impact,
  equipment: p.equipment,
  perWeek: p.workouts_per_week,
  minutes: p.workout_min,
});

export async function loadHistory(q: Queryable, sid: string, weekStart: string): Promise<History> {
  const fav = await q.query<{ recipe_id: string }>("select recipe_id from favorites where subscriber_id = $1", [sid]);
  const hid = await q.query<{ recipe_id: string }>("select recipe_id from hidden_recipes where subscriber_id = $1", [sid]);
  const rat = await q.query<{ recipe_id: string; stars: number }>("select recipe_id, stars from ratings where subscriber_id = $1", [sid]);
  const sig = await q.query<{ kind: SignalLite["kind"]; recipe_id: string; value: number | null }>(
    "select kind, recipe_id, value from signals where subscriber_id = $1 and not undone order by created_at desc limit 500",
    [sid],
  );
  const recent = await q.query<{ recipe_id: string; days: number }>(
    `select recipe_id, min(($2::date - (week_start + day))::int) as days from plan_items
     where subscriber_id = $1 and week_start < $2::date and week_start >= $2::date - 21 group by recipe_id`,
    [sid, weekStart],
  );
  return {
    favorites: new Set(fav.map((r) => r.recipe_id)),
    hidden: new Set(hid.map((r) => r.recipe_id)),
    ratings: new Map(rat.map((r) => [r.recipe_id, r.stars])),
    recentDays: new Map(recent.map((r) => [r.recipe_id, r.days])),
    signals: sig.map((s) => ({ kind: s.kind, recipeId: s.recipe_id, value: s.value })),
  };
}

// ── Plan ────────────────────────────────────────────────────────────────────
export interface PlanItemRow {
  id: string;
  week_start: string;
  day: number;
  slot: MealSlot;
  recipe_id: string;
  pinned: boolean;
  status: "planned" | "done" | "skipped";
  reasons: Reason[];
  previous_recipe_id: string | null;
}

export interface MovementRow {
  id: string;
  day: number;
  session: MovementSession;
  status: "planned" | "done" | "skipped";
}

const ws = (d: unknown) => (d instanceof Date ? d.toISOString().slice(0, 10) : String(d).slice(0, 10));

async function readWeek(q: Queryable, sid: string, weekStart: string) {
  const items = await q.query<PlanItemRow>(
    "select id, week_start, day, slot, recipe_id, pinned, status, reasons, previous_recipe_id from plan_items where subscriber_id = $1 and week_start = $2 order by day, array_position(array['breakfast','lunch','dinner','snack'], slot)",
    [sid, weekStart],
  );
  const moves = await q.query<MovementRow>("select id, day, session, status from movement_items where subscriber_id = $1 and week_start = $2 order by day", [sid, weekStart]);
  return { items: items.map((i) => ({ ...i, week_start: ws(i.week_start) })), moves };
}

async function insertItems(q: Queryable, sid: string, weekStart: string, items: { day: number; slot: MealSlot; recipeId: string | null; reasons: Reason[]; kept?: boolean }[]) {
  for (const it of items) {
    if (it.kept || !it.recipeId) continue;
    await q.query(
      `insert into plan_items (subscriber_id, week_start, day, slot, recipe_id, reasons) values ($1, $2, $3, $4, $5, $6)
       on conflict (subscriber_id, week_start, day, slot) do update set recipe_id = excluded.recipe_id, reasons = excluded.reasons,
         status = 'planned', pinned = false, previous_recipe_id = null, updated_at = now()`,
      [sid, weekStart, it.day, it.slot, it.recipeId, it.reasons],
    );
  }
}

/** Get the week's plan, creating it (deterministically) the first time it is viewed. */
export async function ensureWeek(sid: string, now: Date, weekStartOverride?: string) {
  const weekStart = weekStartOverride ?? weekStartOf(now);
  const cat = await getCatalog();
  let created = false;
  const out = await asSubscriber(sid, async (q) => {
    const [plan] = await q.query<{ seed: number; generation: number }>("select seed, generation from plans where subscriber_id = $1 and week_start = $2", [sid, weekStart]);
    if (!plan) {
      const p = await getProfile(q, sid);
      const seed = seedFor(sid, weekStart, 1);
      const h = await loadHistory(q, sid, weekStart);
      const items = generateWeek(cat.recipes, toPrefs(p), h, seed);
      await q.query("insert into plans (subscriber_id, week_start, seed) values ($1, $2, $3) on conflict do nothing", [sid, weekStart, seed]);
      await insertItems(q, sid, weekStart, items);
      for (const m of generateMovementWeek([...cat.exercises.values()], toMovePrefs(p), seed)) {
        await q.query("insert into movement_items (subscriber_id, week_start, day, session) values ($1, $2, $3, $4) on conflict do nothing", [sid, weekStart, m.day, JSON.stringify(m.session)]);
      }
      created = true;
    }
    const w = await readWeek(q, sid, weekStart);
    const [pl] = await q.query<{ generation: number }>("select generation from plans where subscriber_id = $1 and week_start = $2", [sid, weekStart]);
    return { weekStart, generation: pl?.generation ?? 1, ...w };
  });
  if (created) await trackEvent(sid, "plan_generated", { generation: 1 });
  return out;
}

/**
 * Regenerate: completed, pinned and past items stay; the rest is re-chosen with a new seed.
 * Replaced items are written to plan_history first, so nothing is lost.
 */
export async function regenerateWeek(sid: string, now: Date) {
  const weekStart = weekStartOf(now);
  const today = dayIndex(now);
  const cat = await getCatalog();
  await ensureWeek(sid, now);
  await asSubscriber(sid, async (q) => {
    const p = await getProfile(q, sid);
    const [plan] = await q.query<{ generation: number }>("update plans set generation = generation + 1, updated_at = now() where subscriber_id = $1 and week_start = $2 returning generation", [sid, weekStart]);
    const { items } = await readWeek(q, sid, weekStart);
    const keep = items.filter((i) => i.status !== "planned" || i.pinned || i.day < today);
    const keepKeys = new Set(keep.map((k) => `${k.day}:${k.slot}`));
    // Items for slots the subscriber no longer wants (and that are not kept) are removed.
    for (const i of items) {
      if (keepKeys.has(`${i.day}:${i.slot}`)) continue;
      await q.query("insert into plan_history (subscriber_id, week_start, day, slot, recipe_id, status, replaced_by) values ($1,$2,$3,$4,$5,$6,'regenerate')", [sid, weekStart, i.day, i.slot, i.recipe_id, i.status]);
      if (!p.meal_slots.includes(i.slot)) await q.query("delete from plan_items where id = $1", [i.id]);
    }
    const h = await loadHistory(q, sid, weekStart);
    const seed = seedFor(sid, weekStart, plan.generation);
    const next = generateWeek(cat.recipes, toPrefs(p), h, seed, keep.map((k) => ({ day: k.day, slot: k.slot, recipeId: k.recipe_id })));
    await insertItems(q, sid, weekStart, next);
    // Movement: keep finished sessions, rebuild the rest.
    await q.query("delete from movement_items where subscriber_id = $1 and week_start = $2 and status = 'planned' and day >= $3", [sid, weekStart, today]);
    for (const m of generateMovementWeek([...cat.exercises.values()], toMovePrefs(p), seed)) {
      if (m.day < today) continue;
      await q.query("insert into movement_items (subscriber_id, week_start, day, session) values ($1, $2, $3, $4) on conflict do nothing", [sid, weekStart, m.day, JSON.stringify(m.session)]);
    }
  });
  await trackEvent(sid, "plan_regenerated");
}

export class UserError extends Error {
  constructor(public code: string) {
    super(code);
  }
}

async function ownItem(q: Queryable, sid: string, itemId: string): Promise<PlanItemRow> {
  if (!/^[0-9a-f-]{36}$/i.test(itemId)) throw new UserError("not_found");
  const [it] = await q.query<PlanItemRow>("select id, week_start, day, slot, recipe_id, pinned, status, reasons, previous_recipe_id from plan_items where id = $1 and subscriber_id = $2", [itemId, sid]);
  if (!it) throw new UserError("not_found");
  return { ...it, week_start: ws(it.week_start) };
}

export async function swapOptions(sid: string, itemId: string, n = 5) {
  const cat = await getCatalog();
  return asSubscriber(sid, async (q) => {
    const it = await ownItem(q, sid, itemId);
    const p = await getProfile(q, sid);
    const h = await loadHistory(q, sid, it.week_start);
    const { items } = await readWeek(q, sid, it.week_start);
    const seed = seedFor(sid, it.week_start, 99);
    return { item: it, options: alternatives(cat.recipes, toPrefs(p), h, seed, it.slot, items.map((i) => i.recipe_id), it.recipe_id, n) };
  });
}

/** The same explainable reasons the weekly generator stores, for a recipe placed by hand. */
function reasonsFor(catalog: Map<string, Recipe>, r: Recipe, p: Awaited<ReturnType<typeof getProfile>>, h: History, it: PlanItemRow): Reason[] {
  const inf = inferPreferences(catalog, h, p.dismissed_inferences);
  return score(r, toPrefs(p), h, inf, emptyWeek(), seedFor(it.id, it.week_start, 0), `${it.day}-${it.slot}`).reasons;
}

/** Swap one meal. The new recipe must pass every hard filter; the old one is kept for undo. */
export async function swapItem(sid: string, itemId: string, newRecipeId: string) {
  const cat = await getCatalog();
  const r = cat.recipes.get(newRecipeId);
  if (!r) throw new UserError("unknown_recipe");
  const res = await asSubscriber(sid, async (q) => {
    const it = await ownItem(q, sid, itemId);
    if (it.status === "done") throw new UserError("already_done");
    const p = await getProfile(q, sid);
    const h = await loadHistory(q, sid, it.week_start);
    const block = blockReason(r, toPrefs(p), h, it.slot);
    if (block) throw new UserError(`blocked_${block}`);
    if (it.recipe_id === newRecipeId) return { itemId, previous: it.previous_recipe_id };
    await q.query("insert into plan_history (subscriber_id, week_start, day, slot, recipe_id, status, replaced_by) values ($1,$2,$3,$4,$5,$6,'swap')", [sid, it.week_start, it.day, it.slot, it.recipe_id, it.status]);
    const reasons = reasonsFor(cat.recipes, r, p, h, it);
    await q.query("update plan_items set recipe_id = $2, previous_recipe_id = $3, status = 'planned', reasons = $4, updated_at = now() where id = $1", [itemId, newRecipeId, it.recipe_id, reasons]);
    await q.query("insert into signals (subscriber_id, kind, recipe_id) values ($1, 'swap_away', $2)", [sid, it.recipe_id]);
    return { itemId, previous: it.recipe_id, slot: it.slot };
  });
  await trackEvent(sid, "meal_swapped", { slot: res.slot });
  return res;
}

/** Undo the last swap on an item and withdraw the weak "swap away" signal. */
export async function undoSwap(sid: string, itemId: string) {
  const cat = await getCatalog();
  const ok = await asSubscriber(sid, async (q) => {
    const it = await ownItem(q, sid, itemId);
    if (!it.previous_recipe_id) return false;
    const prev = cat.recipes.get(it.previous_recipe_id);
    const reasons = prev ? reasonsFor(cat.recipes, prev, await getProfile(q, sid), await loadHistory(q, sid, it.week_start), it) : [];
    await q.query("update plan_items set recipe_id = $2, previous_recipe_id = null, reasons = $3, updated_at = now() where id = $1", [itemId, it.previous_recipe_id, reasons]);
    await q.query(
      `update signals set undone = true where id = (select id from signals where subscriber_id = $1 and kind = 'swap_away' and recipe_id = $2 and not undone order by created_at desc limit 1)`,
      [sid, it.previous_recipe_id],
    );
    return true;
  });
  if (ok) await trackEvent(sid, "swap_undone");
  return ok;
}

export async function setItemStatus(sid: string, itemId: string, status: "planned" | "done" | "skipped") {
  const it = await asSubscriber(sid, async (q) => {
    const it = await ownItem(q, sid, itemId);
    await q.query("update plan_items set status = $2, updated_at = now() where id = $1", [itemId, status]);
    if (status === "done") await q.query("insert into signals (subscriber_id, kind, recipe_id) values ($1, 'complete', $2)", [sid, it.recipe_id]);
    if (status === "skipped") await q.query("insert into signals (subscriber_id, kind, recipe_id) values ($1, 'skip', $2)", [sid, it.recipe_id]);
    if (status === "planned")
      await q.query(
        "update signals set undone = true where id = (select id from signals where subscriber_id = $1 and recipe_id = $2 and kind in ('complete','skip') and not undone order by created_at desc limit 1)",
        [sid, it.recipe_id],
      );
    return it;
  });
  if (status === "done") await trackEvent(sid, "meal_completed", { slot: it.slot });
}

export async function togglePin(sid: string, itemId: string) {
  await asSubscriber(sid, async (q) => {
    await ownItem(q, sid, itemId);
    await q.query("update plan_items set pinned = not pinned where id = $1", [itemId]);
  });
}

export async function setMovementStatus(sid: string, id: string, status: "planned" | "done" | "skipped") {
  if (!/^[0-9a-f-]{36}$/i.test(id)) throw new UserError("not_found");
  const focus = await asSubscriber(sid, async (q) => {
    const rows = await q.query<{ session: MovementSession }>("update movement_items set status = $2, updated_at = now() where id = $1 and subscriber_id = $3 returning session", [id, status, sid]);
    if (!rows.length) throw new UserError("not_found");
    return rows[0].session.focus;
  });
  if (status === "done") await trackEvent(sid, "workout_completed", { focus });
}

// ── Recipe feedback ─────────────────────────────────────────────────────────
export async function setFavorite(sid: string, recipeId: string, on: boolean) {
  const cat = await getCatalog();
  if (!cat.recipes.has(recipeId)) throw new UserError("unknown_recipe");
  await asSubscriber(sid, async (q) => {
    if (on) await q.query("insert into favorites (subscriber_id, recipe_id) values ($1, $2) on conflict do nothing", [sid, recipeId]);
    else await q.query("delete from favorites where subscriber_id = $1 and recipe_id = $2", [sid, recipeId]);
    await q.query("insert into signals (subscriber_id, kind, recipe_id) values ($1, $2, $3)", [sid, on ? "favorite" : "unfavorite", recipeId]);
  });
  if (on) await trackEvent(sid, "favorite_added");
}

export async function setHidden(sid: string, recipeId: string, on: boolean) {
  const cat = await getCatalog();
  if (!cat.recipes.has(recipeId)) throw new UserError("unknown_recipe");
  await asSubscriber(sid, async (q) => {
    if (on) await q.query("insert into hidden_recipes (subscriber_id, recipe_id) values ($1, $2) on conflict do nothing", [sid, recipeId]);
    else await q.query("delete from hidden_recipes where subscriber_id = $1 and recipe_id = $2", [sid, recipeId]);
    await q.query("insert into signals (subscriber_id, kind, recipe_id) values ($1, $2, $3)", [sid, on ? "hide" : "unhide", recipeId]);
  });
}

export async function rateRecipe(sid: string, recipeId: string, stars: number) {
  const cat = await getCatalog();
  if (!cat.recipes.has(recipeId) || !Number.isInteger(stars) || stars < 1 || stars > 5) throw new UserError("invalid");
  await asSubscriber(sid, async (q) => {
    await q.query(
      "insert into ratings (subscriber_id, recipe_id, stars) values ($1, $2, $3) on conflict (subscriber_id, recipe_id) do update set stars = excluded.stars, updated_at = now()",
      [sid, recipeId, stars],
    );
    await q.query("insert into signals (subscriber_id, kind, recipe_id, value) values ($1, 'rating', $2, $3)", [sid, recipeId, stars]);
  });
}

export async function recipeState(sid: string, recipeId: string) {
  return asSubscriber(sid, async (q) => {
    const [f] = await q.query("select 1 from favorites where subscriber_id = $1 and recipe_id = $2", [sid, recipeId]);
    const [h] = await q.query("select 1 from hidden_recipes where subscriber_id = $1 and recipe_id = $2", [sid, recipeId]);
    const [r] = await q.query<{ stars: number }>("select stars from ratings where subscriber_id = $1 and recipe_id = $2", [sid, recipeId]);
    return { favorite: !!f, hidden: !!h, stars: r?.stars ?? null };
  });
}

// ── Shopping ────────────────────────────────────────────────────────────────
export async function shoppingList(sid: string, now: Date) {
  const week = await ensureWeek(sid, now);
  const cat = await getCatalog();
  return asSubscriber(sid, async (q) => {
    const p = await getProfile(q, sid);
    const today = dayIndex(now);
    const remaining = week.items.filter((i) => i.status === "planned" && i.day >= today);
    const recipes = remaining.map((i) => cat.recipes.get(i.recipe_id)).filter(Boolean) as Recipe[];
    const checked = new Set((await q.query<{ ingredient_id: string }>("select ingredient_id from shopping_checks where subscriber_id = $1 and week_start = $2", [sid, week.weekStart])).map((r) => r.ingredient_id));
    return { weekStart: week.weekStart, meals: remaining.length, lines: buildShoppingList(recipes, p.household, { excludeAllergens: p.allergens }), checked, units: p.units };
  });
}

export async function toggleShoppingCheck(sid: string, weekStart: string, ingredientId: string, on: boolean) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(weekStart) || !/^[a-z_]{2,40}$/.test(ingredientId)) throw new UserError("invalid");
  await asSubscriber(sid, async (q) => {
    if (on) await q.query("insert into shopping_checks (subscriber_id, week_start, ingredient_id) values ($1, $2, $3) on conflict do nothing", [sid, weekStart, ingredientId]);
    else await q.query("delete from shopping_checks where subscriber_id = $1 and week_start = $2 and ingredient_id = $3", [sid, weekStart, ingredientId]);
  });
}

// ── Preferences ─────────────────────────────────────────────────────────────
export type ProfilePatch = Partial<Omit<Profile, "source" | "onboarded_at" | "dismissed_inferences">>;

const PROFILE_COLUMNS = new Set([
  "locale", "units", "diet", "allergens", "excluded_ingredients", "meal_slots", "max_cook_min", "household", "goals",
  "flavor_likes", "equipment", "fitness_level", "max_impact", "workouts_per_week", "workout_min", "reminders",
]);

/** Saving preferences marks them as the subscriber's own: later quiz events no longer override. */
export async function updateProfile(sid: string, patch: ProfilePatch, opts: { onboarded?: boolean } = {}) {
  const set: string[] = [];
  const vals: unknown[] = [sid];
  for (const [k, v] of Object.entries(patch)) {
    if (!PROFILE_COLUMNS.has(k) || v === undefined) continue;
    vals.push(k === "reminders" ? JSON.stringify(v) : v);
    set.push(`${k} = $${vals.length}`);
  }
  set.push("user_edited_at = now()", "source = 'user'", "updated_at = now()");
  if (opts.onboarded) set.push("onboarded_at = coalesce(onboarded_at, now())");
  await asSubscriber(sid, (q) => q.query(`update profiles set ${set.join(", ")} where subscriber_id = $1`, vals));
  await trackEvent(sid, "preferences_updated");
}

export async function inferences(sid: string, now: Date) {
  const cat = await getCatalog();
  return asSubscriber(sid, async (q) => {
    const p = await getProfile(q, sid);
    const h = await loadHistory(q, sid, weekStartOf(now));
    return inferPreferences(cat.recipes, h, p.dismissed_inferences);
  });
}

/** "That's not right": the inference disappears and stops affecting the ranking. */
export async function dismissInference(sid: string, key: string) {
  if (!/^(like|dislike):[a-z_]{2,40}$/.test(key)) throw new UserError("invalid");
  await asSubscriber(sid, (q) =>
    q.query("update profiles set dismissed_inferences = array_append(array_remove(dismissed_inferences, $2), $2) where subscriber_id = $1", [sid, key]),
  );
}

/** Explicitly turn an inferred dislike into a hard exclusion (only on the subscriber's request). */
export async function confirmDislike(sid: string, ingredientId: string) {
  if (!/^[a-z_]{2,40}$/.test(ingredientId)) throw new UserError("invalid");
  await asSubscriber(sid, (q) =>
    q.query(
      "update profiles set excluded_ingredients = array_append(array_remove(excluded_ingredients, $2), $2), user_edited_at = now(), source = 'user' where subscriber_id = $1",
      [sid, ingredientId],
    ),
  );
}

// ── Check-ins, reviews, challenges, progress ────────────────────────────────
export interface CheckinInput {
  day: string;
  energy?: number | null;
  mood?: number | null;
  water_glasses?: number | null;
  weight_kg?: number | null;
  note?: string | null;
}

export async function saveCheckin(sid: string, c: CheckinInput) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(c.day)) throw new UserError("invalid");
  await asSubscriber(sid, (q) =>
    q.query(
      `insert into checkins (subscriber_id, day, energy, mood, water_glasses, weight_kg, note) values ($1,$2,$3,$4,$5,$6,$7)
       on conflict (subscriber_id, day) do update set energy = excluded.energy, mood = excluded.mood, water_glasses = excluded.water_glasses,
         weight_kg = excluded.weight_kg, note = excluded.note`,
      [sid, c.day, c.energy ?? null, c.mood ?? null, c.water_glasses ?? null, c.weight_kg ?? null, c.note?.slice(0, 500) ?? null],
    ),
  );
  await trackEvent(sid, "checkin_saved"); // no values: weight and mood never reach analytics
}

export async function progress(sid: string, now: Date) {
  return asSubscriber(sid, async (q) => {
    const checkins = await q.query<{ day: string; energy: number | null; mood: number | null; water_glasses: number | null; weight_kg: string | null; note: string | null }>(
      "select day::text as day, energy, mood, water_glasses, weight_kg::text as weight_kg, note from checkins where subscriber_id = $1 and day > $2::date - 28 order by day",
      [sid, now.toISOString().slice(0, 10)],
    );
    const weeks = await q.query<{ week_start: string; meals_done: number; meals_total: number; moves_done: number; moves_total: number }>(
      `select w.week_start::text as week_start,
         (select count(*)::int from plan_items i where i.subscriber_id = $1 and i.week_start = w.week_start and i.status = 'done') as meals_done,
         (select count(*)::int from plan_items i where i.subscriber_id = $1 and i.week_start = w.week_start) as meals_total,
         (select count(*)::int from movement_items m where m.subscriber_id = $1 and m.week_start = w.week_start and m.status = 'done') as moves_done,
         (select count(*)::int from movement_items m where m.subscriber_id = $1 and m.week_start = w.week_start) as moves_total
       from plans w where w.subscriber_id = $1 order by w.week_start desc limit 8`,
      [sid],
    );
    const days = await q.query<{ d: string }>(
      `select distinct (week_start + day)::text as d from plan_items where subscriber_id = $1 and status = 'done'
       union select distinct (week_start + day)::text from movement_items where subscriber_id = $1 and status = 'done' order by 1 desc`,
      [sid],
    );
    // Streak: consecutive days (ending today or yesterday) with at least one completed meal or workout.
    const set = new Set(days.map((x) => x.d));
    let streak = 0;
    const cur = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate()));
    if (!set.has(cur.toISOString().slice(0, 10))) cur.setUTCDate(cur.getUTCDate() - 1);
    while (set.has(cur.toISOString().slice(0, 10))) {
      streak++;
      cur.setUTCDate(cur.getUTCDate() - 1);
    }
    const [fav] = await q.query<{ n: number }>("select count(*)::int as n from favorites where subscriber_id = $1", [sid]);
    return { checkins, weeks, streak, favorites: fav.n, activeDays: set.size };
  });
}

export async function challengeProgress(sid: string) {
  return asSubscriber(sid, (q) => q.query<{ challenge_id: string; day: number }>("select challenge_id, day from challenge_progress where subscriber_id = $1", [sid]));
}

export async function markChallengeDay(sid: string, challengeId: string, day: number, done: boolean) {
  if (!/^[a-z0-9-]{2,40}$/.test(challengeId) || !Number.isInteger(day) || day < 1 || day > 30) throw new UserError("invalid");
  await asSubscriber(sid, (q) =>
    done
      ? q.query("insert into challenge_progress (subscriber_id, challenge_id, day) values ($1, $2, $3) on conflict do nothing", [sid, challengeId, day])
      : q.query("delete from challenge_progress where subscriber_id = $1 and challenge_id = $2 and day = $3", [sid, challengeId, day]),
  );
  if (done) await trackEvent(sid, "challenge_day_completed");
}

// ── Weekly review ───────────────────────────────────────────────────────────
export interface ReviewSuggestion {
  key: "shorter_cooking" | "fewer_slots_snack" | "more_workouts" | "fewer_workouts" | "budget_goal";
  patch: ProfilePatch;
}

export async function weeklySummary(sid: string, weekStart: string) {
  const cat = await getCatalog();
  return asSubscriber(sid, async (q) => {
    const p = await getProfile(q, sid);
    const { items, moves } = await readWeek(q, sid, weekStart);
    const [review] = await q.query<{ answers: Record<string, unknown>; applied: string[] }>("select answers, applied from weekly_reviews where subscriber_id = $1 and week_start = $2", [sid, weekStart]);
    const done = items.filter((i) => i.status === "done");
    const skipped = items.filter((i) => i.status === "skipped");
    const swaps = (await q.query<{ n: number }>("select count(*)::int as n from plan_history where subscriber_id = $1 and week_start = $2 and replaced_by = 'swap'", [sid, weekStart]))[0].n;
    const slowSkipped = skipped.filter((i) => (cat.recipes.get(i.recipe_id)?.totalMin ?? 0) > 30).length;
    const suggestions: ReviewSuggestion[] = [];
    if (slowSkipped >= 2 && p.max_cook_min > 20) suggestions.push({ key: "shorter_cooking", patch: { max_cook_min: Math.max(15, p.max_cook_min - 10) } });
    const snackSkips = skipped.filter((i) => i.slot === "snack").length;
    if (snackSkips >= 3 && p.meal_slots.includes("snack")) suggestions.push({ key: "fewer_slots_snack", patch: { meal_slots: p.meal_slots.filter((s) => s !== "snack") } });
    const movesDone = moves.filter((m) => m.status === "done").length;
    if (moves.length && movesDone === moves.length && p.workouts_per_week < 6) suggestions.push({ key: "more_workouts", patch: { workouts_per_week: p.workouts_per_week + 1 } });
    if (moves.length >= 3 && movesDone <= 1) suggestions.push({ key: "fewer_workouts", patch: { workouts_per_week: Math.max(1, p.workouts_per_week - 1) } });
    return {
      weekStart,
      mealsDone: done.length,
      mealsTotal: items.length,
      skipped: skipped.length,
      swaps,
      movesDone,
      movesTotal: moves.length,
      topRecipes: done.slice(0, 3).map((i) => i.recipe_id),
      suggestions,
      review: review ?? null,
    };
  });
}

/** Saves the ritual's answers and applies only the suggestions the subscriber ticked. */
export async function saveWeeklyReview(sid: string, weekStart: string, answers: Record<string, string | number>, accept: string[]) {
  const sum = await weeklySummary(sid, weekStart);
  // A suggestion already applied this week is never applied twice (saving the review again is safe).
  const before = new Set(sum.review?.applied ?? []);
  const chosen = sum.suggestions.filter((s) => accept.includes(s.key) && !before.has(s.key));
  const patch: ProfilePatch = Object.assign({}, ...chosen.map((c) => c.patch));
  if (chosen.length) await updateProfile(sid, patch);
  await asSubscriber(sid, (q) =>
    q.query(
      "insert into weekly_reviews (subscriber_id, week_start, answers, applied) values ($1, $2, $3, $4) on conflict (subscriber_id, week_start) do update set answers = excluded.answers, applied = excluded.applied",
      [sid, weekStart, JSON.stringify(answers), JSON.stringify([...before, ...chosen.map((c) => c.key)])],
    ),
  );
  await trackEvent(sid, "weekly_review_completed", { applied_count: chosen.length });
}

// ── Data rights ─────────────────────────────────────────────────────────────
export async function exportData(sid: string) {
  const data = await asSubscriber(sid, async (q) => {
    const tables = ["profiles", "plans", "plan_items", "plan_history", "movement_items", "signals", "favorites", "hidden_recipes", "ratings", "shopping_checks", "checkins", "weekly_reviews", "challenge_progress", "assistant_messages", "assistant_proposals", "assistant_usage"];
    const out: Record<string, unknown> = { exported_at: new Date().toISOString(), subscriber_id: sid };
    for (const t of tables) out[t] = await q.query(`select * from ${t} where subscriber_id = $1`, [sid]);
    out.entitlement = await q.query("select status, current_period_end from entitlements where subscriber_id = $1", [sid]);
    return out;
  });
  await trackEvent(sid, "data_exported");
  return data;
}

/**
 * Deletes every row tied to the subscriber (cascade). The partner keeps billing records;
 * a later access event would create a fresh, empty account.
 */
export async function deleteAccount(sid: string) {
  await asService(async (q) => {
    await q.query("delete from subscribers where id = $1", [sid]);
  });
}

// ── Explore / search (shared by the Explore screen and the assistant) ─────────
export interface ExploreQuery {
  q?: string;
  slot?: MealSlot;
  maxMin?: number;
  cuisine?: string;
  tag?: string;
  favoritesOnly?: boolean;
  ingredient?: string;
}

const norm = (s: string) => s.toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "");

/** Recipes that pass the subscriber's hard filters, then the optional search filters. */
export async function exploreRecipes(sid: string, query: ExploreQuery, lang: "en" | "es", offset = 0, limit = 24) {
  const cat = await getCatalog();
  const { p, h } = await asSubscriber(sid, async (q) => ({ p: toPrefs(await getProfile(q, sid)), h: await loadHistory(q, sid, weekStartOf(new Date())) }));
  const terms = norm(query.q ?? "").split(/\s+/).filter((t) => t.length > 1).slice(0, 6);
  const out: Recipe[] = [];
  for (const r of cat.recipes.values()) {
    if (!passesHardFilters(r, p, h)) continue;
    if (query.slot && !r.mealTypes.includes(query.slot)) continue;
    if (query.maxMin && r.totalMin > query.maxMin) continue;
    if (query.cuisine && r.cuisine !== query.cuisine) continue;
    if (query.tag && !r.tags.includes(query.tag)) continue;
    if (query.favoritesOnly && !h.favorites.has(r.id)) continue;
    if (query.ingredient && !r.ingredients.some((i) => i.id === query.ingredient && !i.optional)) continue;
    if (terms.length) {
      const hay = norm([r.title[lang], r.title.en, r.cuisine, ...r.ingredients.map((i) => (INGREDIENT_MAP[i.id] ? INGREDIENT_MAP[i.id][lang] + " " + INGREDIENT_MAP[i.id].en : i.id))].join(" "));
      if (!terms.every((t) => hay.includes(t))) continue;
    }
    out.push(r);
  }
  // Stable, explainable order: favourites, then higher ratings, then quicker.
  out.sort((a, b) => Number(h.favorites.has(b.id)) - Number(h.favorites.has(a.id)) || (h.ratings.get(b.id) ?? 0) - (h.ratings.get(a.id) ?? 0) || a.totalMin - b.totalMin || a.id.localeCompare(b.id));
  return { total: out.length, results: out.slice(offset, offset + limit), favorites: h.favorites };
}

export async function hiddenRecipes(sid: string) {
  return asSubscriber(sid, async (q) => (await q.query<{ recipe_id: string }>("select recipe_id from hidden_recipes where subscriber_id = $1 order by created_at desc", [sid])).map((r) => r.recipe_id));
}

/** In-app reminders: which nudges apply right now (no external messages are ever sent). */
export async function reminderState(sid: string, now: Date) {
  return asSubscriber(sid, async (q) => {
    const today = now.toISOString().slice(0, 10);
    const [c] = await q.query("select 1 from checkins where subscriber_id = $1 and day = $2", [sid, today]);
    const d = dayIndex(now);
    // Sunday: review this week. Monday/Tuesday: review last week if it was planned and not reviewed.
    let reviewWeek: string | null = null;
    const thisWeek = weekStartOf(now);
    const lastWeek = weekStartOf(new Date(now.getTime() - 7 * 86_400_000));
    const candidate = d === 6 ? thisWeek : d <= 1 ? lastWeek : null;
    if (candidate) {
      const [pl] = await q.query("select 1 from plans where subscriber_id = $1 and week_start = $2", [sid, candidate]);
      const [rv] = await q.query("select 1 from weekly_reviews where subscriber_id = $1 and week_start = $2", [sid, candidate]);
      if (pl && !rv) reviewWeek = candidate;
    }
    return { checkedInToday: !!c, reviewWeek };
  });
}

export async function getMovementItem(sid: string, id: string) {
  if (!/^[0-9a-f-]{36}$/i.test(id)) return null;
  const [row] = await asSubscriber(sid, (q) => q.query<MovementRow & { week_start: string }>("select id, day, session, status, week_start::text as week_start from movement_items where id = $1 and subscriber_id = $2", [id, sid]));
  return row ?? null;
}

export { passesHardFilters };
