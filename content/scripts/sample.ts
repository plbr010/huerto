/* eslint-disable @typescript-eslint/no-explicit-any -- dev-only review script */
/** Print a deterministic sample of recipes, one per archetype prefix given, for human review. */
import { readdirSync, readFileSync } from "node:fs";
const all = readdirSync("content/recipes").flatMap((f) => JSON.parse(readFileSync(`content/recipes/${f}`, "utf8")));
const lang = (process.env.LANG_REVIEW ?? "es") as "en" | "es";
for (const a of process.argv.slice(2)) {
  const pool = all.filter((r: any) => r.id.startsWith(`rcp-${a}-`)); const r = pool[Math.floor(pool.length / 2)];
  if (!r) continue;
  console.log(`\n## ${r.id} | ${r.title[lang]} | ${r.diet} | ${r.prepMin}+${r.cookMin} min | serves ${r.servings} | allergens ${r.allergens.join(",")}`);
  console.log(r.description[lang]);
  for (const i of r.ingredients) console.log(` - ${i.qty ?? "~"} ${i.unit} ${i.id}${i.optional ? " (opt)" : ""}${i.note ? " — " + i.note[lang] : ""}`);
  r.steps.forEach((s: any, k: number) => console.log(` ${k + 1}. ${s[lang]}`));
  console.log(" subs:", r.substitutions.map((s: any) => `${s.ingredient}→${s.replacement}`).join(", "));
}
