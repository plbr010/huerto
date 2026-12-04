/**
 * Renders the original code-drawn illustrations into public/art/.
 *
 *   npx tsx content/scripts/render-art.ts
 *
 * Recipes: public/art/recipes/<id>.svg (vessel from the archetype, food from the real ingredients).
 * Exercises: public/art/exercises/<id>.svg (start and end positions of the movement).
 * Old files for items no longer in the catalog are removed.
 */
import fs from "node:fs";
import path from "node:path";
import type { Exercise, Recipe } from "../schema";
import { recipeSvg } from "../source/art-recipe";
import { exerciseSvg } from "../source/art-exercise";

const ROOT = path.join(__dirname, "..", "..");
const read = <T>(dir: string): T[] =>
  fs.readdirSync(dir).filter((f) => /^batch-\d+\.json$/.test(f)).sort().flatMap((f) => JSON.parse(fs.readFileSync(path.join(dir, f), "utf8")) as T[]);

function write(dir: string, files: Map<string, string>) {
  fs.mkdirSync(dir, { recursive: true });
  for (const f of fs.readdirSync(dir)) if (f.endsWith(".svg") && !files.has(f)) fs.rmSync(path.join(dir, f));
  for (const [f, svg] of files) fs.writeFileSync(path.join(dir, f), svg + "\n");
}

const recipes = read<Recipe>(path.join(ROOT, "content", "recipes"));
const exercises = read<Exercise>(path.join(ROOT, "content", "exercises"));
write(path.join(ROOT, "public", "art", "recipes"), new Map(recipes.map((r) => [`${r.id}.svg`, recipeSvg(r)])));
write(path.join(ROOT, "public", "art", "exercises"), new Map(exercises.map((e) => [`${e.id}.svg`, exerciseSvg(e)])));
console.log(`Illustrations: ${recipes.length} recipes, ${exercises.length} exercises`);
