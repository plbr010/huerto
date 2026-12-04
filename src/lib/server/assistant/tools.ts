/**
 * Assistant tools. Every tool runs on the server, bound to the subscriber id taken from the
 * verified session: the model never supplies or sees a user id. Tools only read the catalog and
 * the subscriber's own data, or create *proposals* that the subscriber applies with a button.
 */
import type Anthropic from "@anthropic-ai/sdk";
import { MEAL_SLOTS, type MealSlot } from "../../../../content/schema";
import { INGREDIENT_MAP, INGREDIENTS } from "../../../../content/source/ingredients";
import { exerciseAllowed } from "../../engine/movement";
import { blockReason, dayIndex, weekStartOf } from "../../engine/plan";
import type { Lang } from "../../format";
import { ensureWeek, exploreRecipes, getCatalog, getProfile, loadHistory, toMovePrefs, toPrefs } from "../app";
import { asSubscriber } from "../db";

export interface ToolContext {
  sid: string;
  lang: Lang;
  now: Date;
  /** Filled by tools during one turn: what the UI renders as cards and buttons. */
  cards: { kind: "recipe" | "exercise"; id: string }[];
  proposals: string[];
  /** Optional observer (cost script): sees tool names and result sizes, never stored. */
  trace?: (name: string, input: unknown, output: unknown) => void;
}

export const TOOLS: Anthropic.Tool[] = [
  {
    name: "get_plan",
    description: "Get the subscriber's planned meals and workout for a day of the current week (default today). Returns plan item ids needed for swap proposals.",
    input_schema: { type: "object", properties: { day: { type: "integer", minimum: 0, maximum: 6, description: "0 = Monday … 6 = Sunday. Omit for today." } }, additionalProperties: false },
  },
  {
    name: "get_preferences",
    description: "Get the subscriber's food and movement preferences: diet, allergens, excluded ingredients, meals planned, usual max cooking time, household size, fitness level, max impact and equipment. These filters are always enforced by the app.",
    input_schema: { type: "object", properties: {}, additionalProperties: false },
  },
  {
    name: "search_recipes",
    description: "Search the app's recipe catalog. Results already respect the subscriber's diet, allergens, excluded and hidden recipes. Use for any recipe suggestion; never invent recipes.",
    input_schema: {
      type: "object",
      properties: {
        query: { type: "string", description: "Free text, e.g. 'curry' or 'garbanzos'." },
        meal: { type: "string", enum: [...MEAL_SLOTS] },
        max_minutes: { type: "integer", minimum: 5, maximum: 180 },
        ingredient_id: { type: "string", description: "Exact ingredient id from a previous result, e.g. 'chickpeas'." },
      },
      additionalProperties: false,
    },
  },
  {
    name: "get_recipe",
    description: "Get one recipe's details (time, ingredients, allergens, steps summary) by its id.",
    input_schema: { type: "object", properties: { recipe_id: { type: "string" } }, required: ["recipe_id"], additionalProperties: false },
  },
  {
    name: "get_exercises",
    description: "List exercises from the app's library that fit the subscriber's level, impact limit and equipment, optionally filtered by body focus. Each includes an easier alternative when there is one.",
    input_schema: { type: "object", properties: { focus: { type: "string", enum: ["lower", "upper", "core", "full", "back", "hips", "shoulders"] } }, additionalProperties: false },
  },
  {
    name: "show_cards",
    description: "Show recipe or exercise cards in the chat so the subscriber can open them. Only ids returned by other tools are accepted. At most 4.",
    input_schema: {
      type: "object",
      properties: { recipe_ids: { type: "array", items: { type: "string" }, maxItems: 4 }, exercise_ids: { type: "array", items: { type: "string" }, maxItems: 4 } },
      additionalProperties: false,
    },
  },
  {
    name: "propose_swap",
    description: "Propose replacing one planned meal with a catalog recipe. Creates a button; nothing changes until the subscriber taps Apply. Fails if the recipe breaks their filters.",
    input_schema: { type: "object", properties: { plan_item_id: { type: "string" }, recipe_id: { type: "string" } }, required: ["plan_item_id", "recipe_id"], additionalProperties: false },
  },
  {
    name: "propose_favorite",
    description: "Propose saving a recipe to the subscriber's favourites. Creates a button; nothing changes until they tap it.",
    input_schema: { type: "object", properties: { recipe_id: { type: "string" } }, required: ["recipe_id"], additionalProperties: false },
  },
];

const norm = (s: string) => s.toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "");
const STOP = new Set(["fresh", "cooked", "dried", "ground", "whole", "plain", "baby", "frozen", "tinned", "canned", "fresco", "fresca", "cocido", "cocidos", "cocida", "cocidas", "seco", "molido"]);
let ALIASES: { id: string; alias: string }[] | null = null;

/** Finds the catalog ingredient a free-text message talks about ("garbanzos", "chickpeas", "cooked chickpeas"). */
export function findIngredient(text: string): string | undefined {
  ALIASES ??= INGREDIENTS.flatMap((i) => {
    const names = [i.id.replace(/_/g, " "), i.en, i.es].map(norm);
    const heads = [norm(i.en).split(" ").pop()!, norm(i.es).split(" ")[0]].filter((w) => w.length >= 4 && !STOP.has(w));
    return [...new Set([...names, ...heads])].map((alias) => ({ id: i.id, alias }));
  }).sort((a, b) => b.alias.length - a.alias.length);
  const t = ` ${norm(text).replace(/[^a-z0-9ñ ]+/g, " ")} `;
  return ALIASES.find((a) => t.includes(` ${a.alias} `))?.id;
}

const str = (v: unknown, max = 80) => (typeof v === "string" ? v.slice(0, max) : undefined);

export async function runTool(name: string, input: Record<string, unknown>, ctx: ToolContext): Promise<unknown> {
  const out = await runToolInner(name, input, ctx);
  ctx.trace?.(name, input, out);
  return out;
}

async function runToolInner(name: string, input: Record<string, unknown>, ctx: ToolContext): Promise<unknown> {
  const { sid, lang } = ctx;
  const cat = await getCatalog();
  switch (name) {
    case "get_plan": {
      const week = await ensureWeek(sid, ctx.now);
      const d = typeof input.day === "number" && input.day >= 0 && input.day <= 6 ? Math.floor(input.day) : dayIndex(ctx.now);
      return {
        day: d,
        is_today: d === dayIndex(ctx.now),
        meals: week.items
          .filter((i) => i.day === d)
          .map((i) => ({ plan_item_id: i.id, meal: i.slot, status: i.status, recipe_id: i.recipe_id, title: cat.recipes.get(i.recipe_id)?.title[lang], minutes: cat.recipes.get(i.recipe_id)?.totalMin })),
        workouts: week.moves
          .filter((m) => m.day === d)
          .map((m) => ({ focus: m.session.focus, minutes: m.session.estMin, status: m.status, exercise_ids: [...m.session.warmup, ...m.session.main, ...m.session.cooldown].map((b) => b.exerciseId) })),
      };
    }
    case "get_preferences": {
      const p = await asSubscriber(sid, (q) => getProfile(q, sid));
      return {
        diet: p.diet,
        allergens: p.allergens,
        excluded_ingredients: p.excluded_ingredients.map((i) => INGREDIENT_MAP[i]?.[lang] ?? i),
        meals_planned: p.meal_slots,
        usual_max_cook_minutes: p.max_cook_min,
        household: p.household,
        goals: p.goals,
        fitness_level: p.fitness_level,
        max_impact: p.max_impact,
        equipment: p.equipment,
        workouts_per_week: p.workouts_per_week,
      };
    }
    case "search_recipes": {
      const meal = MEAL_SLOTS.includes(input.meal as MealSlot) ? (input.meal as MealSlot) : undefined;
      const ingredient = str(input.ingredient_id, 40);
      let ing = ingredient && Object.hasOwn(INGREDIENT_MAP, ingredient) ? ingredient : undefined;
      let q = str(input.query) ?? "";
      // A query that names one ingredient (in either language) becomes an exact ingredient filter.
      if (!ing && q) {
        const hit = findIngredient(q);
        if (hit && norm(q).split(" ").length <= 3) {
          ing = hit;
          q = "";
        }
      }
      const maxMin = typeof input.max_minutes === "number" ? Math.max(5, Math.min(180, input.max_minutes)) : undefined;
      const { total, results } = await exploreRecipes(sid, { q, slot: meal, maxMin, ingredient: ing }, lang, 0, 6);
      return { total_matches: total, recipes: results.map((r) => ({ recipe_id: r.id, title: r.title[lang], minutes: r.totalMin, meals: r.mealTypes, diet: r.diet, cost: r.cost })) };
    }
    case "get_recipe": {
      const r = cat.recipes.get(str(input.recipe_id) ?? "");
      if (!r) return { error: "unknown recipe_id" };
      const p = await asSubscriber(sid, async (q) => ({ prefs: toPrefs(await getProfile(q, sid)), h: await loadHistory(q, sid, weekStartOf(ctx.now)) }));
      return {
        recipe_id: r.id,
        title: r.title[lang],
        description: r.description[lang],
        minutes: r.totalMin,
        servings: r.servings,
        meals: r.mealTypes,
        diet: r.diet,
        allergens: r.allergens,
        fits_subscriber_filters: blockReason(r, p.prefs, p.h) === null,
        ingredients: r.ingredients.map((i) => `${INGREDIENT_MAP[i.id]?.[lang] ?? i.id}${i.optional ? " (optional)" : ""}`),
        steps: r.steps.length,
      };
    }
    case "get_exercises": {
      const p = await asSubscriber(sid, (q) => getProfile(q, sid));
      const focus = str(input.focus, 20);
      const list = [...cat.exercises.values()].filter((e) => exerciseAllowed(e, toMovePrefs(p)) && (!focus || e.bodyFocus.includes(focus as never)));
      return {
        exercises: list.slice(0, 12).map((e) => ({ exercise_id: e.id, title: e.title[lang], level: e.level, impact: e.impact, focus: e.bodyFocus, easier_id: e.easier && cat.exercises.has(e.easier) ? e.easier : null })),
      };
    }
    case "show_cards": {
      const rids = Array.isArray(input.recipe_ids) ? input.recipe_ids.map(String).filter((id) => cat.recipes.has(id)).slice(0, 4) : [];
      const eids = Array.isArray(input.exercise_ids) ? input.exercise_ids.map(String).filter((id) => cat.exercises.has(id)).slice(0, 4) : [];
      for (const id of rids) if (!ctx.cards.some((c) => c.id === id)) ctx.cards.push({ kind: "recipe", id });
      for (const id of eids) if (!ctx.cards.some((c) => c.id === id)) ctx.cards.push({ kind: "exercise", id });
      return { shown: rids.length + eids.length };
    }
    case "propose_swap": {
      const itemId = str(input.plan_item_id, 40) ?? "";
      const recipeId = str(input.recipe_id) ?? "";
      const r = cat.recipes.get(recipeId);
      if (!r || !/^[0-9a-f-]{36}$/i.test(itemId)) return { error: "unknown plan_item_id or recipe_id" };
      return asSubscriber(sid, async (q) => {
        const [it] = await q.query<{ slot: MealSlot; day: number; status: string; recipe_id: string; week_start: string }>(
          "select slot, day, status, recipe_id, week_start::text as week_start from plan_items where id = $1 and subscriber_id = $2",
          [itemId, sid],
        );
        if (!it) return { error: "unknown plan_item_id" };
        if (it.status === "done") return { error: "that meal is already done" };
        const block = blockReason(r, toPrefs(await getProfile(q, sid)), await loadHistory(q, sid, it.week_start), it.slot);
        if (block) return { error: `not allowed for this subscriber (${block})` };
        const [row] = await q.query<{ id: string }>("insert into assistant_proposals (subscriber_id, kind, payload) values ($1, 'swap', $2) returning id", [
          sid,
          JSON.stringify({ itemId, recipeId, slot: it.slot, day: it.day, fromRecipeId: it.recipe_id }),
        ]);
        ctx.proposals.push(row.id);
        if (!ctx.cards.some((c) => c.id === recipeId)) ctx.cards.push({ kind: "recipe", id: recipeId });
        return { ok: true, note: "A button was shown. The swap happens only if the subscriber taps Apply." };
      });
    }
    case "propose_favorite": {
      const recipeId = str(input.recipe_id) ?? "";
      if (!cat.recipes.has(recipeId)) return { error: "unknown recipe_id" };
      const [row] = await asSubscriber(sid, (q) => q.query<{ id: string }>("insert into assistant_proposals (subscriber_id, kind, payload) values ($1, 'favorite', $2) returning id", [sid, JSON.stringify({ recipeId })]));
      ctx.proposals.push(row.id);
      return { ok: true, note: "A button was shown." };
    }
    default:
      return { error: `unknown tool ${name}` };
  }
}
