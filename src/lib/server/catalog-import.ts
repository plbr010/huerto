/**
 * Idempotent catalog importer: content/recipes/*.json and content/exercises/*.json → DB.
 * Every item is re-validated against the schema; invalid items are reported and skipped.
 * Rows are upserted by id and only rewritten when their content hash changes, so running
 * it twice is a no-op. Items removed from the files are marked draft (never deleted, so
 * plans that reference them keep working).
 */
import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import { exerciseSchema, recipeSchema, type Exercise, type Recipe } from "../../../content/schema";
import type { Queryable } from "./db";

const hash = (v: unknown) => crypto.createHash("sha256").update(JSON.stringify(v)).digest("hex").slice(0, 16);

function readBatches(dir: string): unknown[] {
  const abs = path.join(/*turbopackIgnore: true*/ process.cwd(), dir);
  return fs
    .readdirSync(abs)
    .filter((f) => f.endsWith(".json"))
    .sort()
    .flatMap((f) => JSON.parse(fs.readFileSync(path.join(abs, f), "utf8")) as unknown[]);
}

export interface ImportReport {
  kind: "recipes" | "exercises";
  inserted: number;
  updated: number;
  unchanged: number;
  invalid: string[];
  retired: number;
}

export async function importCatalog(db: Queryable): Promise<ImportReport[]> {
  return [await importRecipes(db), await importExercises(db)];
}

async function importRecipes(db: Queryable): Promise<ImportReport> {
  const rep: ImportReport = { kind: "recipes", inserted: 0, updated: 0, unchanged: 0, invalid: [], retired: 0 };
  const existing = new Map((await db.query<{ id: string; content_hash: string }>("select id, content_hash from recipes")).map((r) => [r.id, r.content_hash]));
  const seen = new Set<string>();
  for (const raw of readBatches("content/recipes")) {
    const parsed = recipeSchema.safeParse(raw);
    if (!parsed.success) {
      rep.invalid.push((raw as { id?: string }).id ?? "?");
      continue;
    }
    const r: Recipe = parsed.data;
    seen.add(r.id);
    const h = hash(r);
    if (existing.get(r.id) === h) {
      rep.unchanged++;
      continue;
    }
    await db.query(
      `insert into recipes (id, status, version, batch, diet, meal_types, allergens, optional_allergens, ingredient_ids, total_min, data, content_hash)
       values ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12)
       on conflict (id) do update set status=excluded.status, version=excluded.version, batch=excluded.batch, diet=excluded.diet,
         meal_types=excluded.meal_types, allergens=excluded.allergens, optional_allergens=excluded.optional_allergens,
         ingredient_ids=excluded.ingredient_ids, total_min=excluded.total_min, data=excluded.data, content_hash=excluded.content_hash, imported_at=now()`,
      [r.id, r.status, r.version, r.batch, r.diet, r.mealTypes, r.allergens, r.optionalAllergens, r.ingredients.map((i) => i.id), r.totalMin, JSON.stringify(r), h],
    );
    if (existing.has(r.id)) rep.updated++;
    else rep.inserted++;
  }
  for (const id of existing.keys()) {
    if (!seen.has(id)) {
      await db.query("update recipes set status = 'draft' where id = $1 and status <> 'draft'", [id]);
      rep.retired++;
    }
  }
  await db.query("insert into content_imports (kind, inserted, updated, unchanged) values ('recipes', $1, $2, $3)", [rep.inserted, rep.updated, rep.unchanged]);
  return rep;
}

async function importExercises(db: Queryable): Promise<ImportReport> {
  const rep: ImportReport = { kind: "exercises", inserted: 0, updated: 0, unchanged: 0, invalid: [], retired: 0 };
  const existing = new Map((await db.query<{ id: string; content_hash: string }>("select id, content_hash from exercises")).map((r) => [r.id, r.content_hash]));
  const seen = new Set<string>();
  for (const raw of readBatches("content/exercises")) {
    const parsed = exerciseSchema.safeParse(raw);
    if (!parsed.success) {
      rep.invalid.push((raw as { id?: string }).id ?? "?");
      continue;
    }
    const e: Exercise = parsed.data;
    seen.add(e.id);
    const h = hash(e);
    if (existing.get(e.id) === h) {
      rep.unchanged++;
      continue;
    }
    await db.query(
      `insert into exercises (id, status, version, category, level, impact, equipment, data, content_hash)
       values ($1,$2,$3,$4,$5,$6,$7,$8,$9)
       on conflict (id) do update set status=excluded.status, version=excluded.version, category=excluded.category, level=excluded.level,
         impact=excluded.impact, equipment=excluded.equipment, data=excluded.data, content_hash=excluded.content_hash, imported_at=now()`,
      [e.id, e.status, e.version, e.category, e.level, e.impact, e.equipment, JSON.stringify(e), h],
    );
    if (existing.has(e.id)) rep.updated++;
    else rep.inserted++;
  }
  for (const id of existing.keys()) {
    if (!seen.has(id)) {
      await db.query("update exercises set status = 'draft' where id = $1 and status <> 'draft'", [id]);
      rep.retired++;
    }
  }
  await db.query("insert into content_imports (kind, inserted, updated, unchanged) values ('exercises', $1, $2, $3)", [rep.inserted, rep.updated, rep.unchanged]);
  return rep;
}
