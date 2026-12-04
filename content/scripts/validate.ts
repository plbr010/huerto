/**
 * Catalog validator. Exits 1 on any error.
 *
 *   npx tsx content/scripts/validate.ts           # recipes + exercises
 *   npx tsx content/scripts/validate.ts --report  # also writes content/reports/*.json|md
 *
 * Checks: schema, unique ids/titles, translations present and not mixed,
 * ingredient references, units, step ↔ ingredient coherence, derived labels
 * (diet, allergens, quick tag) matching the ingredient list, substitutions,
 * near-duplicates (same method + similar core ingredients) and per-profile coverage.
 */
import fs from "node:fs";
import path from "node:path";
import { recipeSchema, exerciseSchema, type Recipe, type Exercise } from "../schema";
import { INGREDIENT_MAP, COUNT_NOUNS, ing } from "../source/ingredients";
import { deriveDiet } from "../source/builder";
import { coreSet, jaccard } from "./generate-recipes";
// Validate the exported JSON (what the importer loads), not the TypeScript source.
const EXERCISES: Exercise[] = fs.readdirSync("content/exercises").filter((f) => f.endsWith(".json")).sort()
  .flatMap((f) => JSON.parse(fs.readFileSync(path.join("content/exercises", f), "utf8")));
import { mentions } from "./mentions";

const PUBLIC_DIR = path.join(__dirname, "..", "..", "public");

const ROOT = path.join(__dirname, "..");
const errors: string[] = [];
const warnings: string[] = [];
const err = (id: string, m: string) => errors.push(`${id}: ${m}`);
const warn = (id: string, m: string) => warnings.push(`${id}: ${m}`);

export function loadRecipes(): Recipe[] {
  const dir = path.join(ROOT, "recipes");
  return fs
    .readdirSync(dir)
    .filter((f) => /^batch-\d+\.json$/.test(f))
    .sort()
    .flatMap((f) => JSON.parse(fs.readFileSync(path.join(dir, f), "utf8")) as Recipe[]);
}

// Words that betray an untranslated or mixed-language string.
const EN_IN_ES = /\b(the|and|with|until|minutes|cook|add|stir|serve|bake|tray|skillet|oven|bowl)\b/i;
const ES_IN_EN = /\b(el|los|las|con|hasta|minutos|añade|cocina|sirve|hornea|sartén|bandeja|y)\b/i;
const PLACEHOLDER = /\{[a-zA-Z]\}|undefined|null|NaN|\s{2,}|\s[,.]|,,|\.\.(?!\.)|\bthe the\b|\bel el\b|\bde el\b/;

function checkText(id: string, field: string, t: { en: string; es: string }) {
  if (!t.en?.trim() || !t.es?.trim()) return err(id, `${field}: missing translation`);
  if (t.en === t.es && t.en.length > 12) err(id, `${field}: es identical to en`);
  if (PLACEHOLDER.test(t.en)) err(id, `${field}.en malformed: "${t.en.slice(0, 80)}"`);
  if (PLACEHOLDER.test(t.es)) err(id, `${field}.es malformed: "${t.es.slice(0, 80)}"`);
  const stripTokens = (s: string) => s.replace(/\[\[[^\]]+\]\]/g, "");
  if (EN_IN_ES.test(stripTokens(t.es))) warn(id, `${field}.es may contain English: "${t.es.match(EN_IN_ES)?.[0]}"`);
  if (ES_IN_EN.test(stripTokens(t.en))) warn(id, `${field}.en may contain Spanish: "${t.en.match(ES_IN_EN)?.[0]}"`);
}

export function validateRecipes(recipes: Recipe[]) {
  const ids = new Set<string>();
  const titlesEn = new Map<string, string>();
  const titlesEs = new Map<string, string>();
  for (const r of recipes) {
    if (r.image && !fs.existsSync(path.join(PUBLIC_DIR, r.image.src))) err(r.id, `image file missing: ${r.image.src} (run content/scripts/render-art.ts)`);
    const parsed = recipeSchema.safeParse(r);
    if (!parsed.success) {
      err(r.id ?? "?", `schema: ${parsed.error.issues.slice(0, 3).map((i) => `${i.path.join(".")} ${i.message}`).join("; ")}`);
      continue;
    }
    if (ids.has(r.id)) err(r.id, "duplicate id");
    ids.add(r.id);
    const te = r.title.en.toLowerCase(), ts = r.title.es.toLowerCase();
    if (titlesEn.has(te)) err(r.id, `duplicate en title with ${titlesEn.get(te)}`);
    if (titlesEs.has(ts)) err(r.id, `duplicate es title with ${titlesEs.get(ts)}`);
    titlesEn.set(te, r.id); titlesEs.set(ts, r.id);
    checkText(r.id, "title", r.title);
    checkText(r.id, "description", r.description);
    if (r.storage) checkText(r.id, "storage", r.storage);

    const lineIds = new Set<string>();
    for (const l of r.ingredients) {
      const m = INGREDIENT_MAP[l.id];
      if (!m) { err(r.id, `unknown ingredient ${l.id}`); continue; }
      if (lineIds.has(l.id)) err(r.id, `ingredient listed twice: ${l.id}`);
      lineIds.add(l.id);
      if (l.unit !== m.unit) err(r.id, `unit ${l.unit} for ${l.id} (expected ${m.unit})`);
      if (l.qty === null && !["salt", "black_pepper"].includes(l.id)) err(r.id, `missing quantity for ${l.id}`);
      if ((l.unit === "unit" || l.unit === "clove") && !COUNT_NOUNS[l.id]) err(r.id, `no count noun for ${l.id}`);
      // Counted items (pieces, cloves): a recipe for a few people never needs dozens.
      if (l.qty !== null && (l.unit === "unit" || l.unit === "clove") && l.qty > (l.id === "corn_tortillas" || l.id === "flour_tortillas" ? 16 : 12)) err(r.id, `implausible count ${l.qty} ${l.id}`);
      if (l.qty !== null && l.unit === "g" && l.qty > 2500) warn(r.id, `very large quantity ${l.qty} g ${l.id}`);
      if (l.note) checkText(r.id, `note(${l.id})`, l.note);
    }
    // Steps ↔ ingredients.
    const used = new Set<string>();
    r.steps.forEach((s, i) => {
      checkText(r.id, `step${i + 1}`, s);
      for (const u of s.uses) {
        if (!lineIds.has(u)) err(r.id, `step ${i + 1} uses ${u}, which is not in the ingredient list`);
        else for (const lang of ["en", "es"] as const) if (!mentions(s[lang], u, lang)) err(r.id, `step ${i + 1} (${lang}) claims ${u} but never names it`);
        used.add(u);
      }
    });
    for (const l of r.ingredients) if (!used.has(l.id)) err(r.id, `ingredient ${l.id} is never used in the steps`);

    // Derived labels must match ingredients.
    const required = r.ingredients.filter((i) => !i.optional).map((i) => i.id);
    if (deriveDiet(required) !== r.diet) err(r.id, `diet ${r.diet} does not match ingredients (${deriveDiet(required)})`);
    const allergens = [...new Set(required.flatMap((id) => ing(id).allergens))].sort();
    if (JSON.stringify(allergens) !== JSON.stringify([...r.allergens].sort())) err(r.id, `allergens ${r.allergens} ≠ derived ${allergens}`);
    const optAll = [...new Set(r.ingredients.filter((i) => i.optional).flatMap((i) => ing(i.id).allergens))].filter((a) => !allergens.includes(a)).sort();
    if (JSON.stringify(optAll) !== JSON.stringify([...r.optionalAllergens].sort())) err(r.id, `optional allergens mismatch`);
    if (r.totalMin !== r.prepMin + r.cookMin) err(r.id, "totalMin ≠ prep + cook");
    if (r.tags.includes("quick") && r.totalMin > 15) err(r.id, "tagged quick but takes > 15 min");
    for (const s of r.substitutions) {
      if (!INGREDIENT_MAP[s.replacement]) err(r.id, `substitution to unknown ${s.replacement}`);
      else if (JSON.stringify([...s.allergens].sort()) !== JSON.stringify([...ing(s.replacement).allergens].sort())) err(r.id, `substitution ${s.replacement} allergens wrong`);
      if (!lineIds.has(s.ingredient)) err(r.id, `substitution for ${s.ingredient} not in recipe`);
    }
  }

  // Near-duplicates: same archetype and similar core ingredients.
  const dupes: string[] = [];
  const byArch = new Map<string, Recipe[]>();
  for (const r of recipes) byArch.set(r.archetype, [...(byArch.get(r.archetype) ?? []), r]);
  for (const [, list] of byArch) {
    const cores = list.map((r) => coreSet(r));
    for (let i = 0; i < list.length; i++)
      for (let j = i + 1; j < list.length; j++) {
        const s = jaccard(cores[i], cores[j]);
        if (s >= 0.67) dupes.push(`${list[i].id} ~ ${list[j].id} (${s.toFixed(2)})`);
      }
  }
  dupes.forEach((d) => err("duplicate?", d));
  return { dupes };
}

export function validateExercises(list: Exercise[]) {
  const ids = new Set<string>();
  const keys = new Map<string, string>();
  const titles = new Set<string>();
  for (const e of list) {
    if (e.media.kind !== "none" && !fs.existsSync(path.join(PUBLIC_DIR, e.media.src))) err(e.id, `media file missing: ${e.media.src} (run content/scripts/render-art.ts)`);
    const p = exerciseSchema.safeParse(e);
    if (!p.success) { err(e.id ?? "?", `schema: ${p.error.issues.slice(0, 3).map((i) => `${i.path.join(".")} ${i.message}`).join("; ")}`); continue; }
    if (ids.has(e.id)) err(e.id, "duplicate id");
    ids.add(e.id);
    if (titles.has(e.title.en.toLowerCase())) err(e.id, "duplicate title");
    titles.add(e.title.en.toLowerCase());
    const k = e.pattern;
    if (keys.has(k)) err(e.id, `same movement pattern as ${keys.get(k)} (${k})`);
    keys.set(k, e.id);
    checkText(e.id, "title", e.title);
    checkText(e.id, "description", e.description);
    checkText(e.id, "startPosition", e.startPosition);
    e.steps.forEach((s, i) => checkText(e.id, `step${i + 1}`, s));
    e.mistakes.forEach((s, i) => checkText(e.id, `mistake${i + 1}`, s));
    if (e.dose.kind === "reps" && !e.dose.reps) err(e.id, "reps dose without reps");
    if (e.dose.kind === "time" && !e.dose.seconds) err(e.id, "time dose without seconds");
  }
  for (const e of list) {
    if (e.easier && !ids.has(e.easier)) err(e.id, `easier → unknown ${e.easier}`);
    if (e.harder && !ids.has(e.harder)) err(e.id, `harder → unknown ${e.harder}`);
    if (e.easier === e.id) err(e.id, "easier points to itself");
  }
}

function coverage(recipes: Recipe[]) {
  const pub = recipes.filter((r) => r.status === "published");
  const profiles: Record<string, (r: Recipe) => boolean> = {
    vegan: (r) => r.diet === "vegan",
    vegetarian: (r) => r.diet !== "mostly_plant",
    mostly_plant: () => true,
    "vegan, no gluten": (r) => r.diet === "vegan" && !r.allergens.includes("gluten"),
    "vegan, no peanuts/tree nuts": (r) => r.diet === "vegan" && !r.allergens.some((a) => a === "peanuts" || a === "tree_nuts"),
    "vegan, no soy": (r) => r.diet === "vegan" && !r.allergens.includes("soy"),
    "vegetarian, no eggs/milk": (r) => r.diet !== "mostly_plant" && !r.allergens.some((a) => a === "eggs" || a === "milk"),
    "vegan, ≤20 min": (r) => r.diet === "vegan" && r.totalMin <= 20,
  };
  const out: Record<string, Record<string, number>> = {};
  for (const [name, f] of Object.entries(profiles)) {
    out[name] = {};
    for (const slot of ["breakfast", "lunch", "dinner", "snack"]) out[name][slot] = pub.filter((r) => f(r) && r.mealTypes.includes(slot as Recipe["mealTypes"][number])).length;
  }
  return out;
}

function countBy<T>(arr: T[], f: (x: T) => string | string[]) {
  const m: Record<string, number> = {};
  for (const x of arr) for (const k of [f(x)].flat()) m[k] = (m[k] ?? 0) + 1;
  return Object.fromEntries(Object.entries(m).sort((a, b) => b[1] - a[1]));
}

function main() {
  const recipes = loadRecipes();
  validateRecipes(recipes);
  validateExercises(EXERCISES);
  const pubRecipes = recipes.filter((r) => r.status === "published");
  const bilingualRecipes = pubRecipes.filter((r) => r.title.en && r.title.es && r.steps.every((s) => s.en && s.es));
  const badRecipeIds = new Set(errors.map((e) => e.split(":")[0]));
  const validRecipes = bilingualRecipes.filter((r) => !badRecipeIds.has(r.id));
  const pubEx = EXERCISES.filter((e) => e.status === "published" && !badRecipeIds.has(e.id));
  const report = {
    generatedAt: new Date().toISOString(),
    recipes: {
      files: fs.readdirSync(path.join(ROOT, "recipes")).filter((f) => f.endsWith(".json")).length,
      total: recipes.length,
      published: pubRecipes.length,
      bilingual: bilingualRecipes.length,
      validPublishedBilingual: validRecipes.length,
      byMeal: countBy(pubRecipes, (r) => r.mealTypes),
      byDiet: countBy(pubRecipes, (r) => r.diet),
      byDifficulty: countBy(pubRecipes, (r) => r.difficulty),
      byCost: countBy(pubRecipes, (r) => r.cost),
      byArchetype: countBy(pubRecipes, (r) => r.archetype),
      byCuisine: countBy(pubRecipes, (r) => r.cuisine),
      tags: countBy(pubRecipes, (r) => r.tags),
      coverage: coverage(pubRecipes),
    },
    exercises: {
      total: EXERCISES.length,
      published: EXERCISES.filter((e) => e.status === "published").length,
      validPublishedBilingual: pubEx.length,
      byCategory: countBy(pubEx, (e) => e.category),
      byLevel: countBy(pubEx, (e) => e.level),
      byEquipment: countBy(pubEx, (e) => e.equipment),
      byImpact: countBy(pubEx, (e) => e.impact),
    },
    errors: errors.length,
    warnings: warnings.length,
  };
  if (process.argv.includes("--report")) {
    const dir = path.join(ROOT, "reports");
    fs.mkdirSync(dir, { recursive: true });
    fs.writeFileSync(path.join(dir, "validation.json"), JSON.stringify({ ...report, errorList: errors, warningList: warnings }, null, 2));
  }
  console.log(JSON.stringify({ recipes: { total: report.recipes.total, published: report.recipes.published, valid: report.recipes.validPublishedBilingual }, exercises: { total: report.exercises.total, valid: report.exercises.validPublishedBilingual } }));
  console.log("coverage:", JSON.stringify(report.recipes.coverage));
  console.log(`errors: ${errors.length}  warnings: ${warnings.length}`);
  errors.slice(0, 40).forEach((e) => console.log("  ERR", e));
  if (process.argv.includes("--warnings")) warnings.slice(0, 60).forEach((w) => console.log("  WARN", w));
  process.exit(errors.length ? 1 : 0);
}

if (require.main === module) main();
