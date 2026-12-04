/**
 * Recipe builder: archetypes call these helpers to add ingredient lines and
 * steps. The builder derives diet, allergens, cost and tags from the actual
 * ingredient list, so labels can never drift from content.
 */
import type { Recipe, MealSlot, RecipeDiet } from "../schema";
import type { Grain, Protein, ProteinOp, Veg, VegOp } from "./components";
import type { Flavor, Line, SweetFlavor } from "./flavors";
import { COUNT_NOUNS, ing, type Allergen, type BaseUnit } from "./ingredients";
import { capFirst, shortEn, shortEsThe, theEn, theEs, enList, esList, type L10n } from "./lang";

export interface Selection {
  protein?: Protein;
  pOp?: ProteinOp;
  veg: Veg[];
  vOps: VegOp[];
  grain?: Grain;
  flavor?: Flavor;
  sweet?: SweetFlavor;
  /** Free-form variant key for archetypes with their own options (spreads, bases…). */
  variant?: string;
  seed: number;
}

interface LineAcc {
  qty: number | null;
  unit: BaseUnit;
  optional: boolean;
  note?: L10n;
  scalable: boolean;
  fixed: boolean;
}

const NON_SCALABLE = new Set(["salt", "black_pepper", "bay_leaf", "nutmeg"]);

/** Prep notes for aromatics, by how they are used. */
const AROMA: Record<string, { saute: L10n; roast?: L10n; raw?: L10n }> = {
  onion: { saute: { en: "finely chopped", es: "picad{o} fin{o}" }, roast: { en: "cut into wedges", es: "cortad{o} en gajos" }, raw: { en: "very finely chopped", es: "picad{o} muy fin{o}" } },
  red_onion: { saute: { en: "finely chopped", es: "picad{o} fin{o}" }, roast: { en: "cut into wedges", es: "cortad{o} en gajos" }, raw: { en: "thinly sliced", es: "cortad{o} en juliana fina" } },
  garlic: { saute: { en: "minced", es: "picad{o}" }, roast: { en: "lightly crushed", es: "chafad{o}" }, raw: { en: "finely grated", es: "rallad{o}" } },
  ginger: { saute: { en: "finely grated", es: "rallad{o}" } },
  spring_onion: { saute: { en: "thinly sliced", es: "cortad{o} en rodajas finas" } },
  rosemary: { saute: { en: "leaves finely chopped", es: "con las hojas picadas" } },
  lemon: { saute: { en: "juiced", es: "exprimid{o}" } },
  lime: { saute: { en: "juiced", es: "exprimid{o}" } },
  parsley: { saute: { en: "chopped", es: "picad{o}" } },
  cilantro: { saute: { en: "chopped", es: "picad{o}" } },
  basil: { saute: { en: "leaves torn", es: "en hojas" } },
  mint: { saute: { en: "leaves chopped", es: "con las hojas picadas" } },
  dill: { saute: { en: "chopped", es: "picad{o}" } },
  chives: { saute: { en: "snipped", es: "picad{o}" } },
};

function round(qty: number, unit: BaseUnit, id: string): number {
  const wholeOnly = new Set(["eggs", "corn_tortillas", "flour_tortillas", "pita", "bread", "gf_bread", "burger_buns", "bay_leaf"]);
  switch (unit) {
    case "g":
      if (qty < 20) return Math.max(5, Math.round(qty / 5) * 5);
      if (qty < 100) return Math.round(qty / 10) * 10;
      return Math.round(qty / 25) * 25;
    case "ml":
      return Math.max(25, Math.round(qty / 25) * 25);
    case "unit":
      if (wholeOnly.has(id)) return Math.max(1, Math.round(qty));
      return Math.max(0.5, Math.round(qty * 2) / 2);
    case "clove":
      return Math.max(1, Math.round(qty));
    case "tsp":
    case "tbsp":
      return Math.max(0.25, Math.round(qty * 4) / 4);
    case "pinch":
      return 1;
  }
}

export class Ctx {
  lines = new Map<string, LineAcc>();
  order: string[] = [];
  steps: Recipe["steps"] = [];
  prepMin = 10;
  cookMin = 0;
  tags = new Set<string>();
  storage?: L10n;
  extraTitle?: L10n;

  constructor(
    public servings: number,
    public sel: Selection,
  ) {}

  get p() {
    return this.sel.protein;
  }
  get f() {
    if (!this.sel.flavor) throw new Error("no flavor");
    return this.sel.flavor;
  }
  get sw() {
    if (!this.sel.sweet) throw new Error("no sweet flavor");
    return this.sel.sweet;
  }

  /** Add a portion written in grams; counted ingredients (a leek, an onion) are converted to pieces. */
  addGrams(id: string, grams: number, o: { optional?: boolean; note?: L10n; fixed?: boolean } = {}): string {
    const i = ing(id);
    return this.add(id, i.unit !== "g" && i.gramsPerUnit ? grams / i.gramsPerUnit : grams, o);
  }

  /** Add an ingredient line. qty is per serving unless `fixed`. */
  add(id: string, qty: number | null, o: { optional?: boolean; note?: L10n; fixed?: boolean } = {}): string {
    const i = ing(id);
    const existing = this.lines.get(id);
    const scalable = !NON_SCALABLE.has(id) && qty !== null;
    if (existing) {
      if (existing.qty !== null && qty !== null) existing.qty += o.fixed ? qty : qty * this.servings;
      if (!o.optional) existing.optional = false;
      if (!existing.note && o.note) existing.note = o.note;
      return id;
    }
    this.lines.set(id, {
      qty: qty === null ? null : o.fixed ? qty : qty * this.servings,
      unit: i.unit,
      optional: !!o.optional,
      note: o.note,
      scalable,
      fixed: !!o.fixed,
    });
    this.order.push(id);
    return id;
  }

  addLines(lines: Line[], o: { optional?: boolean; mode?: "saute" | "roast" | "raw" } = {}): string[] {
    return lines.map(([id, q]) => this.add(id, q, { optional: o.optional, note: this.aromaNote(id, o.mode ?? "saute") }));
  }

  aromaNote(id: string, mode: "saute" | "roast" | "raw"): L10n | undefined {
    const a = AROMA[id];
    if (!a) return undefined;
    return a[mode] ?? a.saute;
  }

  /** Olive oil for cooking; at least 1 tbsp in total. */
  oil(perServing = 0.5): string {
    this.add("olive_oil", Math.max(perServing, 1 / this.servings));
    return "olive_oil";
  }

  seasoning(): string[] {
    this.add("salt", null);
    this.add("black_pepper", null);
    return ["salt", "black_pepper"];
  }

  addVeg(v: Veg, role: "main" | "side", op: VegOp): string {
    const note = op === "raw" && v.rawCut ? v.rawCut : v.cut;
    return this.addGrams(v.id, v.qty * (role === "side" ? 0.7 : 1), { note });
  }

  addProtein(p: Protein, scale = 1): string {
    return this.add(p.id, p.qty * scale, { note: p.prep });
  }

  addGrain(g: Grain, scale = 1): string {
    return this.add(g.id, g.qty * scale);
  }

  step(en: string, es: string, uses: string[], timerMin?: number) {
    this.steps.push({ en, es, uses: [...new Set(uses)], ...(timerMin ? { timerSec: Math.round(timerMin * 60) } : {}) });
  }

  /** Protein/grain op text with placeholders filled in. */
  opText(p: Protein, op: ProteinOp): L10n & { min: number } {
    const t = p.ops[op];
    if (!t) throw new Error(`${p.id} has no op ${op}`);
    return { en: fillEn(t.en, p.id, "{p}"), es: fillEs(t.es, p.id, "{p}"), min: t.min };
  }
  grainText(g: Grain): L10n {
    return { en: fillEn(g.cook.en, g.id, "{g}"), es: fillEs(g.cook.es, g.id, "{g}") };
  }

  /** Optional garnish line from the flavor, if any. */
  garnish(): string | undefined {
    const g = this.sel.flavor?.garnish;
    // Never repeat an ingredient the dish already uses (e.g. flaxseed in the batter and on top).
    if (!g || this.lines.has(g[0])) return undefined;
    return this.add(g[0], g[1], { optional: true });
  }
}

export function fillEn(t: string, id: string, ph: string) {
  return t.replaceAll(ph, shortEn(id));
}
export function fillEs(t: string, id: string, ph: string) {
  return t.replaceAll(ph.toUpperCase(), capFirst(shortEsThe(id))).replaceAll(ph, shortEsThe(id));
}

export const E = (ids: (string | undefined)[]) => theEn(ids.filter(Boolean) as string[]);
export const S = (ids: (string | undefined)[]) => theEs(ids.filter(Boolean) as string[]);
/** One list mixing ingredient ids and extra phrases: "the X, the Y and 200 ml water". */
export const EL = (ids: (string | undefined)[], extra: string[]) => enList([...new Set(ids.filter(Boolean) as string[])].map((id, i) => (i === 0 ? "the " : "") + shortEn(id)).concat(extra));
export const SL = (ids: (string | undefined)[], extra: string[]) => esList([...new Set(ids.filter(Boolean) as string[])].map(shortEsThe).concat(extra));
export const EC = (ids: (string | undefined)[]) => capFirst(E(ids));
export const SC = (ids: (string | undefined)[]) => capFirst(S(ids));

// ─── Finalisation: derive labels from the ingredient list ──────────────────

const DIET_RANK = { vegan: 0, vegetarian: 1, fish: 2, meat: 2 } as const;

export function deriveDiet(ids: string[]): RecipeDiet {
  const r = Math.max(0, ...ids.map((id) => DIET_RANK[ing(id).diet]));
  return r === 0 ? "vegan" : r === 1 ? "vegetarian" : "mostly_plant";
}

export function finalize(
  c: Ctx,
  meta: {
    id: string;
    batch: number;
    archetype: string;
    family: string;
    cuisine: string;
    technique: string;
    mealTypes: MealSlot[];
    difficulty: Recipe["difficulty"];
    title: L10n;
    description: L10n;
    key: string;
  },
): Recipe {
  // Seasoning mentioned in prose ("a pinch of salt") counts as a use of the salt line.
  if (c.lines.has("salt")) for (const s of c.steps) if (/\bsalt(ed)?\b/.test(s.en) && !s.uses.includes("salt")) s.uses.push("salt");
  const ingredients = c.order.map((id) => {
    const l = c.lines.get(id)!;
    return {
      id,
      qty: l.qty === null ? null : round(l.qty, l.unit, id),
      unit: l.unit,
      optional: l.optional,
      scalable: l.scalable,
      ...(l.note ? { note: agreeNote(id, l.note, l.qty === null ? null : round(l.qty, l.unit, id)) } : {}),
    };
  });
  const required = ingredients.filter((i) => !i.optional).map((i) => i.id);
  const optional = ingredients.filter((i) => i.optional).map((i) => i.id);
  const allergens = uniq(required.flatMap((id) => ing(id).allergens)).sort() as Allergen[];
  const optionalAllergens = uniq(optional.flatMap((id) => ing(id).allergens))
    .filter((a) => !allergens.includes(a as Allergen))
    .sort() as Allergen[];
  const diet = deriveDiet(required);

  // Cost: average of non-staple ingredient cost scores.
  const core = required.filter((id) => !ing(id).staple && ing(id).aisle !== "spices");
  const avg = core.reduce((s, id) => s + ing(id).cost, 0) / Math.max(1, core.length);
  const cost = avg <= 1.35 ? "budget" : avg <= 1.8 ? "moderate" : "premium";

  const totalMin = c.prepMin + c.cookMin;
  const tags = new Set(c.tags);
  if (totalMin <= 15) tags.add("quick");
  if (totalMin <= 30) tags.add("under_30");
  if (cost === "budget") tags.add("budget");
  if (c.sel.flavor?.spicy || required.includes("chili_flakes") || required.includes("harissa")) tags.add("spicy");
  // Season: tag when a seasonal produce item drives the dish.
  const seasonal = required.map((id) => ing(id).season).filter(Boolean) as string[][];
  if (seasonal.length) {
    const common = seasonal.reduce((a, b) => a.filter((s) => b.includes(s)));
    if (common.length && common.length <= 2) common.forEach((s) => tags.add(`season:${s}`));
  }

  // Substitutions for core ingredients that have a sensible swap.
  const substitutions = [] as Recipe["substitutions"];
  for (const id of required) {
    const subs = ing(id).subs ?? [];
    for (const r of subs.slice(0, 2)) {
      if (required.includes(r)) continue;
      const ri = ing(r);
      // Never suggest a swap that moves the recipe away from plant-based.
      if (DIET_RANK[ri.diet] > DIET_RANK[ing(id).diet] && DIET_RANK[ri.diet] > 0) continue;
      substitutions.push({ ingredient: id, replacement: r, allergens: [...ri.allergens], diet: ri.diet, ...(ri.labelNote ? { note: ri.labelNote } : {}) });
    }
    if (substitutions.length >= 4) break;
  }

  return {
    id: meta.id,
    status: "published",
    version: 1,
    batch: meta.batch,
    title: meta.title,
    description: meta.description,
    archetype: meta.archetype,
    family: meta.family,
    cuisine: meta.cuisine,
    technique: meta.technique,
    mealTypes: meta.mealTypes,
    diet,
    difficulty: meta.difficulty,
    prepMin: c.prepMin,
    cookMin: c.cookMin,
    totalMin,
    servings: c.servings,
    cost,
    tags: [...tags].sort(),
    allergens,
    optionalAllergens,
    ingredients,
    steps: c.steps,
    substitutions,
    ...(c.storage ? { storage: c.storage } : {}),
    // Original code-drawn illustration (content/scripts/render-art.ts); never presented as a photo.
    image: {
      src: `/art/recipes/${meta.id}.svg`,
      alt: { en: `Illustration: ${meta.title.en}`, es: `Ilustración: ${meta.title.es}` },
      license: "original",
      source: "illustration",
    },
    provenance: {
      origin: "original",
      method: "Composed by the Green Diet content pipeline from original component texts (cooking actions, flavor systems, archetype methods) written for this project.",
      generator: "green-diet-recipes@1",
      review: "automatic",
      key: meta.key,
    },
  };
}

function uniq<T>(a: T[]): T[] {
  return [...new Set(a)];
}

/** Resolve Spanish {o} agreement in prep notes against the noun actually shown on the line. */
function agreeNote(id: string, note: L10n, qty: number | null): L10n {
  const cn = COUNT_NOUNS[id];
  const i = ing(id);
  const gender = cn ? cn.esGender : i.esGender;
  const plural = cn ? qty === null || qty > 1 : !!i.esPlural;
  const suffix = (gender === "m" ? "o" : "a") + (plural ? "s" : "");
  return { en: note.en, es: note.es.replaceAll("{o}", suffix) };
}
