/**
 * Recipe batch generator (resumable).
 *
 *   npx tsx content/scripts/generate-recipes.ts            # fill up to targets, keep existing batches
 *   npx tsx content/scripts/generate-recipes.ts --force    # regenerate every batch from scratch
 *   npx tsx content/scripts/generate-recipes.ts --only=curry,stew
 *   npx tsx content/scripts/generate-recipes.ts --force --full   # full catalog (archetype targets)
 *
 * By default the generator builds the Green Diet MVP catalog: a small, curated set
 * (about 100 recipes) that leans on quick vegan dinners. --full uses each archetype's target.
 *
 * Batches are written to content/recipes/batch-NNN.json (100 recipes each).
 * Existing recipes are never rewritten unless --force: new recipes go into new
 * batch files, and their keys/titles are reserved so nothing is duplicated.
 */
import fs from "node:fs";
import path from "node:path";
import { createHash } from "node:crypto";
import type { Recipe } from "../schema";
import { Ctx, finalize, type Selection } from "../source/builder";
import { PROTEINS, DRY_PULSES, VEGETABLES, GRAINS, type Protein, type Veg, type VegOp } from "../source/components";
import { FLAVORS, SWEET_FLAVORS, type Flavor } from "../source/flavors";
import { ing } from "../source/ingredients";
import type { Archetype } from "../source/arch-types";
import { MAIN_ARCHETYPES } from "../source/arch-main";
import { POT_ARCHETYPES } from "../source/arch-pot";
import { MORNING_ARCHETYPES } from "../source/arch-morning";
import { QUICK_ARCHETYPES } from "../source/arch-quick";

// Quick archetypes go last so adding them never changes the recipes generated before them.
export const ARCHETYPES: Archetype[] = [...MAIN_ARCHETYPES, ...POT_ARCHETYPES, ...MORNING_ARCHETYPES, ...QUICK_ARCHETYPES];

const OUT = path.join(__dirname, "..", "recipes");
const BATCH_SIZE = 100;
const args = process.argv.slice(2);
const FORCE = args.includes("--force");
const ONLY = args.find((a) => a.startsWith("--only="))?.slice(7).split(",");
const FULL = args.includes("--full");
const QUICK_IDS = new Set(QUICK_ARCHETYPES.map((a) => a.id));
/**
 * MVP size per archetype: quick weeknight dinners 4, most others 2. Breakfasts and snacks
 * that can be made without gluten get 5, so restrictive profiles still fill a week.
 */
const GF_FRIENDLY = new Set(["fritters", "scramble", "chickpea_omelette", "smoothie", "chia_pudding", "yogurt_bowl", "frittata", "shakshuka", "dip_plate", "crunch", "savory_porridge"]);
export function targetOf(a: Archetype): number {
  if (FULL) return a.target;
  if (QUICK_IDS.has(a.id)) return 4;
  if (GF_FRIENDLY.has(a.id)) return 5;
  return 2;
}
/**
 * In the MVP, breakfasts and snacks avoid nuts, peanuts and sesame where the archetype allows
 * (energy bites are nut-based by nature), and the gluten-free-capable ones avoid gluten too.
 */
function mvpAvoid(a: Archetype): string[] {
  if (FULL || a.meals.includes("dinner") || a.id === "energy_bites") return [];
  return GF_FRIENDLY.has(a.id) ? ["peanuts", "tree_nuts", "sesame", "gluten"] : ["peanuts", "tree_nuts", "sesame"];
}
const isVeganProtein = (p?: Protein) => !p || ing(p.id).diet === "vegan";

function mulberry32(seed: number) {
  return () => {
    seed |= 0;
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
const hash = (s: string) => createHash("sha1").update(s).digest("hex");
const seedOf = (s: string) => parseInt(hash(s).slice(0, 8), 16);

const ALL_PROTEINS = [...PROTEINS, ...DRY_PULSES];
const STARCHY = new Set(["potato", "sweet_potato", "butternut_squash"]);
const LEAFY = new Set(["spinach", "kale", "chard", "arugula", "romaine", "bok_choy"]);
const CLASH: [string, string][] = [["cherry_tomatoes", "tomato"], ["red_pepper", "roasted_peppers"], ["cabbage", "red_cabbage"], ["red_pepper", "green_pepper"]];
const DAIRY = new Set(["feta", "halloumi", "ricotta", "mozzarella", "cottage_cheese"]);
const FISH = new Set(["salmon", "hake", "cod", "tuna_canned", "sardines_canned", "prawns"]);
const ASIAN = new Set(["ginger_soy", "miso_sesame", "gochujang", "peanut_lime", "thai_lime", "coconut_curry", "peanut_stew"]);

function vegPairOk(vs: Veg[]): boolean {
  if (new Set(vs.map((v) => v.id)).size !== vs.length) return false;
  if (vs.filter((v) => STARCHY.has(v.id)).length > 1) return false;
  if (vs.filter((v) => LEAFY.has(v.id)).length > 1) return false;
  for (const [a, b] of CLASH) if (vs.some((v) => v.id === a) && vs.some((v) => v.id === b)) return false;
  const seasons = vs.map((v) => ing(v.id).season).filter(Boolean) as string[][];
  if (seasons.length === 2 && !seasons[0].some((s) => seasons[1].includes(s))) return false;
  return true;
}

function flavorOk(p: Protein | undefined, f: Flavor | undefined): boolean {
  if (!p || !f) return true;
  if (DAIRY.has(p.id) && ASIAN.has(f.id)) return false;
  if (FISH.has(p.id) && ["bbq_maple", "peanut_stew", "berbere"].includes(f.id)) return false;
  // Avoid doubling one allergen-heavy component: peanut flavor + peanut garnish is fine, but
  // peanut flavor on top of a sesame/soy-heavy protein would be fine too. Keep combos broad.
  return true;
}

function defaultKey(a: Archetype, s: Selection): string {
  return [a.id, s.protein?.id ?? "-", s.veg.map((v) => v.id).sort().join("+"), s.grain?.id ?? "-", s.variant ?? "-", s.sweet?.id ?? ""].join("|");
}

/** Core ingredients used for near-duplicate detection. */
export function coreSet(r: Recipe): Set<string> {
  const skipAisles = new Set(["spices", "condiments", "herbs", "baking"]);
  return new Set(
    r.ingredients
      .filter((i) => !i.optional)
      .map((i) => i.id)
      .filter((id) => {
        const g = ing(id);
        return !g.staple && !skipAisles.has(g.aisle) && !["onion", "red_onion", "garlic", "ginger", "lemon", "lime", "spring_onion"].includes(id);
      }),
  );
}
export function jaccard(a: Set<string>, b: Set<string>): number {
  let inter = 0;
  for (const x of a) if (b.has(x)) inter++;
  return inter / (a.size + b.size - inter || 1);
}

function candidates(a: Archetype, rng: () => number, n: number): Selection[] {
  const pPool: (Protein | undefined)[] = a.protein?.none
    ? [undefined]
    : a.protein
      ? ALL_PROTEINS.filter((p) => (!a.protein!.pool || a.protein!.pool.includes(p.id)) && a.protein!.ops.some((op) => p.ops[op]))
      : [undefined];
  const slotPools = a.veg.slots.map((slot) =>
    VEGETABLES.filter((v) => (!slot.pool || slot.pool.includes(v.id)) && slot.ops.some((op) => v.ops[op] !== undefined)),
  );
  const gPool = a.grain ? GRAINS.filter((g) => a.grain!.pool.includes(g.id)) : [undefined];
  const isSweet = a.flavor && "sweet" in a.flavor;
  const fPool = !a.flavor || isSweet ? [undefined] : FLAVORS.filter((f) => (a.flavor as { pool?: string[] }).pool?.includes(f.id) ?? f.fits.includes((a.flavor as { family: Flavor["fits"][number] }).family));
  const sPool = isSweet ? SWEET_FLAVORS.filter((s) => !(a.flavor as { pool?: string[] }).pool || (a.flavor as { pool?: string[] }).pool!.includes(s.id)) : [undefined];
  const vPool = a.variants ?? [undefined];
  const pick = <T>(arr: T[]) => arr[Math.floor(rng() * arr.length)];
  const out: Selection[] = [];
  const seen = new Set<string>();
  for (let i = 0; i < n * 40 && out.length < n; i++) {
    const protein = pick(pPool);
    const veg = slotPools.map((p) => pick(p));
    if (veg.length && !vegPairOk(veg)) continue;
    const flavor = pick(fPool);
    if (!flavorOk(protein, flavor)) continue;
    const pOp = protein && a.protein ? pick(a.protein.ops.filter((op) => protein.ops[op])) : undefined;
    const vOps = veg.map((v, idx) => a.veg.slots[idx].ops.find((op) => v.ops[op] !== undefined) as VegOp);
    const s: Selection = { protein, pOp, veg, vOps, grain: pick(gPool), flavor, sweet: pick(sPool), variant: pick(vPool), seed: Math.floor(rng() * 1e9) };
    const sig = [defaultKey(a, s), flavor?.id].join("#");
    if (seen.has(sig)) continue;
    seen.add(sig);
    out.push(s);
  }
  return out;
}

function main() {
  fs.mkdirSync(OUT, { recursive: true });
  const existing: Recipe[] = [];
  if (FORCE) {
    for (const f of fs.readdirSync(OUT)) if (/^batch-\d+\.json$/.test(f)) fs.unlinkSync(path.join(OUT, f));
  } else {
    for (const f of fs.readdirSync(OUT).sort()) if (/^batch-\d+\.json$/.test(f)) existing.push(...JSON.parse(fs.readFileSync(path.join(OUT, f), "utf8")));
  }
  const keys = new Set(existing.map((r) => r.provenance.key));
  const titlesEn = new Set(existing.map((r) => r.title.en.toLowerCase()));
  const titlesEs = new Set(existing.map((r) => r.title.es.toLowerCase()));
  const ids = new Set(existing.map((r) => r.id));
  const byArch = new Map<string, Recipe[]>();
  for (const r of existing) byArch.set(r.archetype, [...(byArch.get(r.archetype) ?? []), r]);
  const globalUse = new Map<string, number>();
  const bump = (k: string) => globalUse.set(k, (globalUse.get(k) ?? 0) + 1);
  for (const r of existing) r.ingredients.forEach((i) => bump(`i:${i.id}`));

  const fresh: Recipe[] = [];
  const log: string[] = [];
  for (const a of ARCHETYPES) {
    if (ONLY && !ONLY.includes(a.id)) continue;
    const have = byArch.get(a.id) ?? [];
    const need = targetOf(a) - have.length;
    if (need <= 0) continue;
    // Seed prefix kept from the project's working name so the selected recipes stay stable.
    const rng = mulberry32(seedOf(`huerto:${a.id}`));
    const pool = candidates(a, rng, Math.max(400, need * 25));
    const use = new Map<string, number>();
    const u = (k: string) => use.get(k) ?? 0;
    for (const r of have) {
      r.ingredients.forEach((i) => use.set(`i:${i.id}`, u(`i:${i.id}`) + 1));
    }
    let made = 0;
    let rejected = 0;
    // Selections set aside by the MVP allergen preference; used only if the archetype runs short.
    const deferred: Selection[] = [];
    let relaxed = false;
    for (;;) {
      if (made >= need) break;
      if (!pool.length) {
        if (relaxed || !deferred.length) break;
        relaxed = true;
        pool.push(...deferred);
      }
      // Score: prefer components this archetype (and the whole catalog) has used least.
      let bestIdx = -1;
      let best = Infinity;
      for (let i = 0; i < pool.length; i++) {
        const s = pool[i];
        const sc =
          u(`p:${s.protein?.id}`) * 3 +
          s.veg.reduce((acc, v) => acc + u(`v:${v.id}`) * 2, 0) +
          u(`f:${s.flavor?.id ?? s.sweet?.id}`) * 2 +
          u(`g:${s.grain?.id}`) +
          u(`x:${s.variant}`) +
          (globalUse.get(`f:${s.flavor?.id}`) ?? 0) * 0.05 +
          ((s.seed % 1000) / 1000) * 1.5 +
          // The MVP is plant-based first: pick vegan proteins whenever the archetype allows it.
          (!FULL && !isVeganProtein(s.protein) ? 50 : 0);
        if (sc < best) {
          best = sc;
          bestIdx = i;
        }
      }
      const s = pool.splice(bestIdx, 1)[0];
      const key = a.key ? a.key(s) : defaultKey(a, s);
      if (keys.has(key)) continue;
      let recipe: Recipe;
      try {
        const c = new Ctx(a.servings, s);
        a.build(c);
        const id = `rcp-${a.id.replaceAll("_", "-")}-${hash(key).slice(0, 7)}`;
        if (ids.has(id)) continue;
        recipe = finalize(c, {
          id,
          batch: 0,
          archetype: a.id,
          family: a.family,
          cuisine: s.flavor?.cuisine ?? (s.sweet ? "breakfast" : "international"),
          technique: a.technique,
          mealTypes: a.meals,
          difficulty: a.difficulty,
          title: a.title(c),
          description: a.desc(c),
          key,
        });
      } catch (e) {
        rejected++;
        if (rejected < 4) log.push(`  ${a.id}: build failed (${(e as Error).message})`);
        continue;
      }
      const avoid = mvpAvoid(a);
      if (!relaxed && avoid.length && [...recipe.allergens, ...recipe.optionalAllergens].some((x) => avoid.includes(x))) { deferred.push(s); continue; }
      const te = recipe.title.en.toLowerCase(), ts = recipe.title.es.toLowerCase();
      if (titlesEn.has(te) || titlesEs.has(ts)) { rejected++; continue; }
      // Near-duplicate guard within the archetype.
      const core = coreSet(recipe);
      const siblings = [...have, ...fresh.filter((r) => r.archetype === a.id)];
      if (siblings.some((r) => jaccard(core, coreSet(r)) >= 0.67)) { rejected++; continue; }
      keys.add(key); titlesEn.add(te); titlesEs.add(ts); ids.add(recipe.id);
      fresh.push(recipe);
      made++;
      use.set(`p:${s.protein?.id}`, u(`p:${s.protein?.id}`) + 1);
      s.veg.forEach((v) => use.set(`v:${v.id}`, u(`v:${v.id}`) + 1));
      use.set(`f:${s.flavor?.id ?? s.sweet?.id}`, u(`f:${s.flavor?.id ?? s.sweet?.id}`) + 1);
      use.set(`g:${s.grain?.id}`, u(`g:${s.grain?.id}`) + 1);
      use.set(`x:${s.variant}`, u(`x:${s.variant}`) + 1);
      bump(`f:${s.flavor?.id}`);
    }
    log.push(`${a.id.padEnd(18)} +${made} (target ${targetOf(a)}, had ${have.length}, rejected ${rejected})`);
  }

  // Append fresh recipes into new batch files.
  const existingBatches = fs.readdirSync(OUT).filter((f) => /^batch-\d+\.json$/.test(f)).length;
  let batchNo = existingBatches;
  for (let i = 0; i < fresh.length; i += BATCH_SIZE) {
    batchNo++;
    const chunk = fresh.slice(i, i + BATCH_SIZE).map((r) => ({ ...r, batch: batchNo }));
    const file = path.join(OUT, `batch-${String(batchNo).padStart(3, "0")}.json`);
    fs.writeFileSync(file, JSON.stringify(chunk, null, 1) + "\n");
  }
  console.log(log.join("\n"));
  console.log(`\nExisting: ${existing.length}  New: ${fresh.length}  Total: ${existing.length + fresh.length}  Batches: ${batchNo}`);
}

if (require.main === module) main();
