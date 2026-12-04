/**
 * Deterministic, explainable meal-plan engine. No external AI.
 *
 * 1. Hard filters (never relaxed automatically): diet, allergens — including optional
 *    ingredients —, excluded ingredients, hidden recipes, meal slot, published status.
 * 2. Ranking by preferences, time, favourites, ratings, history, variety and ingredient reuse.
 * 3. Ties are broken by a seeded hash, so the same inputs always give the same plan.
 */
import type { MealSlot, Recipe } from "../../../content/schema";
import { INGREDIENT_MAP } from "../../../content/source/ingredients";

export type Diet = "vegan" | "vegetarian" | "mostly_plant";

export interface Prefs {
  diet: Diet;
  allergens: string[];
  excluded: string[];
  slots: MealSlot[];
  maxCookMin: number;
  household: number;
  goals: string[];
  flavorLikes: string[];
  dismissedInferences: string[];
}

export interface SignalLite {
  kind: "favorite" | "unfavorite" | "hide" | "unhide" | "swap_away" | "skip" | "complete" | "rating" | "repeat";
  recipeId: string;
  value?: number | null;
}

export interface History {
  favorites: Set<string>;
  hidden: Set<string>;
  ratings: Map<string, number>;
  /** recipe id → days since it was last planned or cooked (only the last ~21 days). */
  recentDays: Map<string, number>;
  signals: SignalLite[];
}

export type Reason =
  | "fits_diet"
  | "fits_time"
  | "over_time"
  | "matches_taste"
  | "favorite"
  | "rated_high"
  | "budget_goal"
  | "quick_goal"
  | "reuses_ingredients"
  | "new_for_you"
  | "liked_ingredient"
  | "avoids_disliked";

export interface Scored {
  recipe: Recipe;
  score: number;
  reasons: Reason[];
}

// ── Hard filters ─────────────────────────────────────────────────────────────
const DIET_OK: Record<Diet, Recipe["diet"][]> = {
  vegan: ["vegan"],
  vegetarian: ["vegan", "vegetarian"],
  mostly_plant: ["vegan", "vegetarian", "mostly_plant"],
};

export type BlockReason = "draft" | "diet" | "allergen" | "excluded_ingredient" | "hidden" | "slot";

export function blockReason(r: Recipe, p: Prefs, h: Pick<History, "hidden">, slot?: MealSlot): BlockReason | null {
  if (r.status !== "published") return "draft";
  if (!DIET_OK[p.diet].includes(r.diet)) return "diet";
  // Optional ingredients count: a "garnish" of peanuts is still peanuts.
  if (r.allergens.some((a) => p.allergens.includes(a)) || r.optionalAllergens.some((a) => p.allergens.includes(a))) return "allergen";
  if (r.ingredients.some((i) => p.excluded.includes(i.id))) return "excluded_ingredient";
  if (h.hidden.has(r.id)) return "hidden";
  if (slot && !r.mealTypes.includes(slot)) return "slot";
  return null;
}

export const passesHardFilters = (r: Recipe, p: Prefs, h: Pick<History, "hidden">, slot?: MealSlot) => blockReason(r, p, h, slot) === null;

/** Substitutions shown to this subscriber: never one that brings back a restriction. */
export function safeSubstitutions(r: Recipe, p: Prefs) {
  return r.substitutions.filter((s) => {
    if (s.allergens.some((a) => p.allergens.includes(a))) return false;
    if (p.excluded.includes(s.replacement)) return false;
    if (p.diet === "vegan" && s.diet !== "vegan") return false;
    if (p.diet === "vegetarian" && (s.diet === "fish" || s.diet === "meat")) return false;
    return true;
  });
}

// ── Inferred preferences (soft, explainable, correctable) ────────────────────
export interface Inference {
  ingredient: string;
  kind: "dislike" | "like";
  evidence: number; // distinct recipes behind it
}

const CORE = (r: Recipe) =>
  r.ingredients.filter((i) => !i.optional && !INGREDIENT_MAP[i.id]?.staple && !["spices", "condiments", "herbs"].includes(INGREDIENT_MAP[i.id]?.aisle ?? "")).map((i) => i.id);

/**
 * An ingredient becomes an inferred dislike only with repeated evidence: negative signals on
 * at least 3 different recipes that contain it, and more negative than positive. A single swap
 * never creates an inference.
 */
export function inferPreferences(catalog: Map<string, Recipe>, h: History, dismissed: string[]): Inference[] {
  const neg = new Map<string, Set<string>>();
  const pos = new Map<string, Set<string>>();
  const add = (m: Map<string, Set<string>>, ing: string, rid: string) => (m.get(ing) ?? m.set(ing, new Set()).get(ing)!).add(rid);
  for (const s of h.signals) {
    const r = catalog.get(s.recipeId);
    if (!r) continue;
    const negative = s.kind === "skip" || s.kind === "hide" || s.kind === "swap_away" || (s.kind === "rating" && (s.value ?? 3) <= 2);
    const positive = s.kind === "complete" || s.kind === "favorite" || s.kind === "repeat" || (s.kind === "rating" && (s.value ?? 3) >= 4);
    for (const ing of CORE(r)) {
      if (negative) add(neg, ing, r.id);
      if (positive) add(pos, ing, r.id);
    }
  }
  const out: Inference[] = [];
  for (const [ing, rs] of neg) {
    const p = pos.get(ing)?.size ?? 0;
    if (rs.size >= 3 && rs.size > p * 2 && !dismissed.includes(`dislike:${ing}`)) out.push({ ingredient: ing, kind: "dislike", evidence: rs.size });
  }
  for (const [ing, rs] of pos) {
    const n = neg.get(ing)?.size ?? 0;
    if (rs.size >= 3 && rs.size > n * 2 && !dismissed.includes(`like:${ing}`)) out.push({ ingredient: ing, kind: "like", evidence: rs.size });
  }
  return out.sort((a, b) => b.evidence - a.evidence || a.ingredient.localeCompare(b.ingredient));
}

// ── Scoring ──────────────────────────────────────────────────────────────────
export function hashUnit(...parts: (string | number)[]): number {
  // FNV-1a → [0, 1)
  let h = 0x811c9dc5;
  for (const ch of parts.join("|")) {
    h ^= ch.charCodeAt(0);
    h = Math.imul(h, 0x01000193) >>> 0;
  }
  return h / 0x100000000;
}

export interface WeekContext {
  pickedIds: Set<string>;
  archetypeCount: Map<string, number>;
  perishables: Map<string, number>; // ingredient id → times used this week
}

export const emptyWeek = (): WeekContext => ({ pickedIds: new Set(), archetypeCount: new Map(), perishables: new Map() });

const PERISHABLE_AISLES = new Set(["produce", "herbs", "refrigerated", "dairy_eggs", "fish_meat", "bakery"]);

export function score(r: Recipe, p: Prefs, h: History, inf: Inference[], week: WeekContext, seed: number, slotKey: string): Scored {
  let s = 0;
  const reasons: Reason[] = ["fits_diet"];
  if (r.totalMin <= p.maxCookMin) {
    s += 2;
    reasons.push("fits_time");
  } else {
    s -= Math.min(4, (r.totalMin - p.maxCookMin) / 10);
    reasons.push("over_time");
  }
  if (p.flavorLikes.includes(r.cuisine) || p.flavorLikes.some((f) => r.tags.includes(f))) {
    s += 1.5;
    reasons.push("matches_taste");
  }
  if (p.goals.includes("save_money") && r.cost === "budget") {
    s += 1;
    reasons.push("budget_goal");
  }
  if (p.goals.includes("save_time") && (r.tags.includes("quick") || r.totalMin <= 20)) {
    s += 1;
    reasons.push("quick_goal");
  }
  if (h.favorites.has(r.id)) {
    s += 3;
    reasons.push("favorite");
  }
  const stars = h.ratings.get(r.id);
  if (stars !== undefined) {
    s += { 1: -3, 2: -1.5, 3: 0, 4: 1, 5: 2 }[stars] ?? 0;
    if (stars >= 4) reasons.push("rated_high");
  }
  // Behaviour: a single swap is a weak signal; repeated skips weigh more.
  let swaps = 0,
    skips = 0,
    completes = 0;
  for (const sg of h.signals) {
    if (sg.recipeId !== r.id) continue;
    if (sg.kind === "swap_away") swaps++;
    else if (sg.kind === "skip") skips++;
    else if (sg.kind === "complete" || sg.kind === "repeat") completes++;
  }
  s += -0.4 * swaps - 0.8 * skips + Math.min(1.5, 0.5 * completes);

  const core = CORE(r);
  for (const i of inf) {
    if (!core.includes(i.ingredient)) continue;
    if (i.kind === "dislike") {
      s -= 1.5;
      if (!reasons.includes("avoids_disliked")) reasons.push("avoids_disliked");
    } else {
      s += 0.7;
      if (!reasons.includes("liked_ingredient")) reasons.push("liked_ingredient");
    }
  }
  // Variety across weeks: recently planned recipes sink unless they are favourites.
  const days = h.recentDays.get(r.id);
  if (days !== undefined) s -= h.favorites.has(r.id) ? 1 : days < 7 ? 5 : 3;
  else if (!h.favorites.has(r.id)) reasons.push("new_for_you");
  // Variety inside the week.
  s -= 2 * (week.archetypeCount.get(r.archetype) ?? 0);
  // Ingredient reuse: buy a bunch of coriander once, use it twice.
  let reuse = 0;
  for (const l of r.ingredients) {
    const m = INGREDIENT_MAP[l.id];
    if (!l.optional && m && PERISHABLE_AISLES.has(m.aisle) && !m.staple && week.perishables.has(l.id)) reuse += 0.4;
  }
  if (reuse > 0) {
    s += Math.min(1.6, reuse);
    reasons.push("reuses_ingredients");
  }
  s += hashUnit(seed, slotKey, r.id) * 0.9;
  return { recipe: r, score: Math.round(s * 1000) / 1000, reasons };
}

export function rankForSlot(catalog: Recipe[], p: Prefs, h: History, inf: Inference[], week: WeekContext, seed: number, slot: MealSlot, slotKey: string, exclude: Set<string> = new Set()): Scored[] {
  const out: Scored[] = [];
  for (const r of catalog) {
    if (exclude.has(r.id) || week.pickedIds.has(r.id)) continue;
    if (!passesHardFilters(r, p, h, slot)) continue;
    out.push(score(r, p, h, inf, week, seed, slotKey));
  }
  return out.sort((a, b) => b.score - a.score || a.recipe.id.localeCompare(b.recipe.id));
}

export function addToWeek(week: WeekContext, r: Recipe) {
  week.pickedIds.add(r.id);
  week.archetypeCount.set(r.archetype, (week.archetypeCount.get(r.archetype) ?? 0) + 1);
  for (const l of r.ingredients) {
    const m = INGREDIENT_MAP[l.id];
    if (!l.optional && m && PERISHABLE_AISLES.has(m.aisle) && !m.staple) week.perishables.set(l.id, (week.perishables.get(l.id) ?? 0) + 1);
  }
}

export interface PlanItem {
  day: number;
  slot: MealSlot;
  recipeId: string | null; // null = nothing passes the hard filters (never relaxed)
  reasons: Reason[];
  kept?: boolean;
}

export interface KeepItem {
  day: number;
  slot: MealSlot;
  recipeId: string;
}

/**
 * Seven days × the subscriber's meal slots. `keep` holds items that must survive a
 * regeneration (completed, pinned, past days); everything else is chosen fresh.
 */
export function generateWeek(catalogMap: Map<string, Recipe>, p: Prefs, h: History, seed: number, keep: KeepItem[] = []): PlanItem[] {
  const catalog = [...catalogMap.values()];
  const inf = inferPreferences(catalogMap, h, p.dismissedInferences);
  const week = emptyWeek();
  const kept = new Map(keep.map((k) => [`${k.day}:${k.slot}`, k]));
  for (const k of keep) {
    const r = catalogMap.get(k.recipeId);
    if (r) addToWeek(week, r);
  }
  const items: PlanItem[] = [];
  for (let day = 0; day < 7; day++) {
    for (const slot of SLOT_ORDER.filter((s) => p.slots.includes(s))) {
      const k = kept.get(`${day}:${slot}`);
      if (k) {
        items.push({ day, slot, recipeId: k.recipeId, reasons: [], kept: true });
        continue;
      }
      const ranked = rankForSlot(catalog, p, h, inf, week, seed, slot, `${day}:${slot}`);
      const best = ranked[0];
      if (!best) {
        items.push({ day, slot, recipeId: null, reasons: [] });
        continue;
      }
      addToWeek(week, best.recipe);
      items.push({ day, slot, recipeId: best.recipe.id, reasons: best.reasons });
    }
  }
  return items;
}

export const SLOT_ORDER: MealSlot[] = ["breakfast", "lunch", "dinner", "snack"];

/** Alternatives for one slot, given the rest of the week. */
export function alternatives(catalogMap: Map<string, Recipe>, p: Prefs, h: History, seed: number, slot: MealSlot, weekIds: string[], currentId: string, n = 5): Scored[] {
  const week = emptyWeek();
  for (const id of weekIds) {
    if (id === currentId) continue;
    const r = catalogMap.get(id);
    if (r) addToWeek(week, r);
  }
  const inf = inferPreferences(catalogMap, h, p.dismissedInferences);
  return rankForSlot([...catalogMap.values()], p, h, inf, week, seed + 7919, slot, `alt:${slot}`, new Set([currentId])).slice(0, n);
}

/** Monday of the week containing `d` (UTC date arithmetic, ISO yyyy-mm-dd). */
export function weekStartOf(d: Date): string {
  const x = new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate()));
  const dow = (x.getUTCDay() + 6) % 7;
  x.setUTCDate(x.getUTCDate() - dow);
  return x.toISOString().slice(0, 10);
}

export function dayIndex(d: Date): number {
  return (d.getUTCDay() + 6) % 7;
}

export function seedFor(subscriberId: string, weekStart: string, generation: number): number {
  return Math.floor(hashUnit(subscriberId, weekStart, generation) * 2 ** 31);
}
