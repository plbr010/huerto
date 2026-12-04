import { describe, expect, it } from "vitest";
import { asSubscriber } from "@/lib/server/db";
import { ensureWeek, exploreRecipes, getCatalog, getProfile, regenerateWeek, setItemStatus, swapItem, swapOptions, togglePin, undoSwap, UserError, updateProfile } from "@/lib/server/app";
import { blockReason, generateWeek, inferPreferences, safeSubstitutions, type History, type Prefs } from "@/lib/engine/plan";
import { exerciseAllowed, generateMovementWeek } from "@/lib/engine/movement";
import { buildShoppingList } from "@/lib/engine/shopping";
import { activeSubscriber } from "./helpers";

const emptyHistory = (): History => ({ favorites: new Set(), hidden: new Set(), ratings: new Map(), recentDays: new Map(), signals: [] });
const prefs = (o: Partial<Prefs> = {}): Prefs => ({
  diet: "vegan", allergens: [], excluded: [], slots: ["breakfast", "lunch", "dinner"], maxCookMin: 30, household: 2, goals: [], flavorLikes: [], dismissedInferences: [], ...o,
});

describe("plan engine (pure)", async () => {
  const cat = await getCatalog();

  it("is deterministic for the same inputs", () => {
    const a = generateWeek(cat.recipes, prefs(), emptyHistory(), 42);
    const b = generateWeek(cat.recipes, prefs(), emptyHistory(), 42);
    expect(a).toEqual(b);
    expect(a).toHaveLength(21);
    expect(new Set(a.map((i) => i.recipeId)).size).toBe(21); // no repeats inside a week
  });

  it("never violates hard filters, including optional ingredients", () => {
    const p = prefs({ diet: "vegetarian", allergens: ["peanuts", "tree_nuts", "gluten", "sesame"], excluded: ["mushrooms", "eggplant"], slots: ["breakfast", "lunch", "dinner", "snack"] });
    for (const seed of [1, 2, 3, 4, 5]) {
      for (const it of generateWeek(cat.recipes, p, emptyHistory(), seed)) {
        expect(it.recipeId).not.toBeNull();
        const r = cat.recipes.get(it.recipeId!)!;
        expect(blockReason(r, p, emptyHistory(), it.slot)).toBeNull();
        expect([...r.allergens, ...r.optionalAllergens].some((a) => p.allergens.includes(a))).toBe(false);
        expect(r.ingredients.some((i) => p.excluded.includes(i.id))).toBe(false);
        expect(r.diet).not.toBe("mostly_plant");
      }
    }
  });

  it("leaves a slot empty rather than relaxing a restriction", () => {
    const p = prefs({ allergens: ["gluten", "soy", "peanuts", "tree_nuts", "sesame", "celery", "mustard", "sulphites"], excluded: ["oats", "chickpeas", "banana", "tofu_firm", "black_beans", "lentils_cooked", "quinoa", "rice", "potato", "sweet_potato"], slots: ["breakfast"] });
    const items = generateWeek(cat.recipes, p, emptyHistory(), 3);
    for (const it of items) if (it.recipeId) expect(blockReason(cat.recipes.get(it.recipeId)!, p, emptyHistory(), "breakfast")).toBeNull();
  });

  it("safe substitutions never reintroduce an allergen", () => {
    const p = prefs({ diet: "vegetarian", allergens: ["milk", "soy"] });
    for (const r of [...cat.recipes.values()].slice(0, 400)) for (const s of safeSubstitutions(r, p)) expect(s.allergens.some((a) => p.allergens.includes(a))).toBe(false);
  });

  it("a single swap creates no inference; repeated evidence does, and it can be dismissed", () => {
    const withChickpeas = [...cat.recipes.values()].filter((r) => r.ingredients.some((i) => i.id === "chickpeas" && !i.optional)).slice(0, 4);
    const one: History = { ...emptyHistory(), signals: [{ kind: "swap_away", recipeId: withChickpeas[0].id }] };
    expect(inferPreferences(cat.recipes, one, []).find((i) => i.ingredient === "chickpeas")).toBeUndefined();
    const many: History = { ...emptyHistory(), signals: withChickpeas.map((r) => ({ kind: "skip" as const, recipeId: r.id })) };
    expect(inferPreferences(cat.recipes, many, []).find((i) => i.ingredient === "chickpeas")?.kind).toBe("dislike");
    expect(inferPreferences(cat.recipes, many, ["dislike:chickpeas"]).find((i) => i.ingredient === "chickpeas")).toBeUndefined();
  });

  it("movement sessions respect level, impact and equipment", () => {
    const mp = { level: "beginner" as const, maxImpact: "low" as const, equipment: ["none", "mat"], perWeek: 3, minutes: 20 };
    const week = generateMovementWeek([...cat.exercises.values()], mp, 9);
    expect(week.map((w) => w.day)).toEqual([0, 2, 4]);
    for (const w of week) {
      for (const b of [...w.session.warmup, ...w.session.main, ...w.session.cooldown]) expect(exerciseAllowed(cat.exercises.get(b.exerciseId)!, mp)).toBe(true);
      expect(w.session.main.length).toBeGreaterThan(0);
    }
  });

  it("shopping list scales to the household and merges ingredients", () => {
    const rs = [...cat.recipes.values()].filter((r) => r.ingredients.some((i) => i.id === "garlic")).slice(0, 3);
    const list = buildShoppingList(rs, 4);
    const garlic = list.find((l) => l.ingredientId === "garlic")!;
    expect(garlic.recipes).toHaveLength(3);
  });

  it("shopping list rounds counted items up to whole pieces", () => {
    const rs = [...cat.recipes.values()].filter((r) => r.ingredients.some((i) => i.id === "leek")).slice(0, 4);
    for (const household of [1, 2, 3]) {
      const leek = buildShoppingList(rs, household).find((l) => l.ingredientId === "leek")!;
      for (const a of leek.amounts) if (a.unit === "unit") expect(Number.isInteger(a.qty)).toBe(true);
    }
  });

  it("counted ingredients carry plausible piece counts", () => {
    for (const r of cat.recipes.values())
      for (const l of r.ingredients) if ((l.unit === "unit" || l.unit === "clove") && l.qty !== null) expect(l.qty, `${r.id} ${l.id}`).toBeLessThanOrEqual(16);
  });
});

describe("plan persistence (db)", () => {
  it("search matches every word and still applies hard filters", async () => {
    const sid = await activeSubscriber("search-1", { diet: "vegan", allergens: ["gluten"] });
    const res = await exploreRecipes(sid, { q: "garbanzos tomate" }, "es");
    expect(res.total).toBeGreaterThan(0);
    const cat = await getCatalog();
    expect(res.total).toBeLessThan(cat.recipes.size / 4); // both words must match, not either
    for (const r of res.results) {
      expect(r.ingredients.some((i) => i.id.startsWith("chickpea"))).toBe(true);
      expect(r.allergens).not.toContain("gluten");
      expect(r.diet).toBe("vegan");
    }
  });

  it("creates a persistent week, swaps with undo, and regenerates while keeping history", async () => {
    const sid = await activeSubscriber("plan-1", { diet: "vegan", allergens: ["peanuts"], meal_slots: ["breakfast", "lunch", "dinner"] });
    const monday = new Date("2026-12-07T09:00:00Z");
    const w1 = await ensureWeek(sid, monday);
    const w1b = await ensureWeek(sid, monday);
    expect(w1.items).toHaveLength(21);
    expect(w1b.items.map((i) => i.recipe_id)).toEqual(w1.items.map((i) => i.recipe_id)); // persistent

    const target = w1.items[1];
    const { options } = await swapOptions(sid, target.id);
    expect(options.length).toBeGreaterThan(0);
    await swapItem(sid, target.id, options[0].recipe.id);
    let w = await ensureWeek(sid, monday);
    expect(w.items.find((i) => i.id === target.id)!.recipe_id).toBe(options[0].recipe.id);
    expect(w.items.find((i) => i.id === target.id)!.reasons.length).toBeGreaterThan(0); // still explainable
    await undoSwap(sid, target.id);
    w = await ensureWeek(sid, monday);
    expect(w.items.find((i) => i.id === target.id)!.recipe_id).toBe(target.recipe_id);
    expect(w.items.find((i) => i.id === target.id)!.reasons.length).toBeGreaterThan(0);

    // A recipe that breaks a hard filter is refused even if requested directly.
    const cat = await getCatalog();
    const peanut = [...cat.recipes.values()].find((r) => r.allergens.includes("peanuts") && r.mealTypes.includes(target.slot))!;
    await expect(swapItem(sid, target.id, peanut.id)).rejects.toBeInstanceOf(UserError);

    // Regenerate on Wednesday: Monday/Tuesday, done and pinned items stay.
    const wed = new Date("2026-12-09T09:00:00Z");
    const doneItem = w.items.find((i) => i.day === 4)!;
    const pinnedItem = w.items.find((i) => i.day === 5)!;
    await setItemStatus(sid, doneItem.id, "done");
    await togglePin(sid, pinnedItem.id);
    await regenerateWeek(sid, wed);
    const after = await ensureWeek(sid, wed);
    const byKey = (x: typeof after.items) => new Map(x.map((i) => [`${i.day}:${i.slot}`, i.recipe_id]));
    const before = byKey(w.items);
    const now = byKey(after.items);
    for (const i of w.items.filter((i) => i.day < 2)) expect(now.get(`${i.day}:${i.slot}`)).toBe(before.get(`${i.day}:${i.slot}`));
    expect(now.get(`${doneItem.day}:${doneItem.slot}`)).toBe(doneItem.recipe_id);
    expect(now.get(`${pinnedItem.day}:${pinnedItem.slot}`)).toBe(pinnedItem.recipe_id);
    const changed = after.items.filter((i) => i.day >= 2 && before.get(`${i.day}:${i.slot}`) !== i.recipe_id);
    expect(changed.length).toBeGreaterThan(0);
    const hist = await asSubscriber(sid, (q) => q.query("select * from plan_history where subscriber_id = $1 and replaced_by = 'regenerate'", [sid]));
    expect(hist.length).toBeGreaterThan(0);
    expect(after.generation).toBe(2);
  });

  it("changing preferences marks them as the subscriber's own", async () => {
    const sid = await activeSubscriber("pref-1");
    await updateProfile(sid, { household: 4, allergens: ["sesame"] });
    const p = await asSubscriber(sid, (q) => getProfile(q, sid));
    expect(p.household).toBe(4);
    expect(p.source).toBe("user");
  });
});
