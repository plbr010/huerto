import { z } from "zod";
import { ALLERGENS } from "./source/ingredients";

export const MEAL_SLOTS = ["breakfast", "lunch", "dinner", "snack"] as const;
export type MealSlot = (typeof MEAL_SLOTS)[number];
export const RECIPE_DIETS = ["vegan", "vegetarian", "mostly_plant"] as const;
export type RecipeDiet = (typeof RECIPE_DIETS)[number];
export const UNITS = ["g", "ml", "unit", "tsp", "tbsp", "clove", "pinch"] as const;

const l10n = z.object({ en: z.string().min(2), es: z.string().min(2) });
const allergen = z.enum(ALLERGENS);

export const recipeSchema = z.object({
  id: z.string().regex(/^rcp-[a-z0-9-]+$/),
  status: z.enum(["published", "draft"]),
  version: z.number().int().positive(),
  batch: z.number().int().positive(),
  title: l10n,
  description: l10n,
  archetype: z.string(),
  family: z.string(),
  cuisine: z.string(),
  technique: z.string(),
  mealTypes: z.array(z.enum(MEAL_SLOTS)).min(1),
  diet: z.enum(RECIPE_DIETS),
  difficulty: z.enum(["easy", "medium", "hard"]),
  prepMin: z.number().int().min(0),
  cookMin: z.number().int().min(0),
  totalMin: z.number().int().positive(),
  servings: z.number().int().positive(),
  cost: z.enum(["budget", "moderate", "premium"]),
  tags: z.array(z.string()),
  allergens: z.array(allergen),
  optionalAllergens: z.array(allergen),
  ingredients: z
    .array(
      z.object({
        id: z.string(),
        qty: z.number().positive().nullable(),
        unit: z.enum(UNITS),
        optional: z.boolean(),
        scalable: z.boolean(),
        note: l10n.optional(),
      }),
    )
    .min(3),
  steps: z
    .array(
      z.object({
        en: z.string().min(10),
        es: z.string().min(10),
        uses: z.array(z.string()),
        timerSec: z.number().int().positive().optional(),
      }),
    )
    .min(3),
  substitutions: z.array(
    z.object({
      ingredient: z.string(),
      replacement: z.string(),
      allergens: z.array(allergen),
      diet: z.enum(["vegan", "vegetarian", "fish", "meat"]),
      note: l10n.optional(),
    }),
  ),
  storage: l10n.optional(),
  image: z
    .object({ src: z.string(), alt: l10n, license: z.string(), source: z.string() })
    .nullable(),
  provenance: z.object({
    origin: z.literal("original"),
    method: z.string(),
    generator: z.string(),
    review: z.enum(["automatic", "automatic+sample"]),
    /** Distinctness key (archetype + core components); stable across regenerations. */
    key: z.string(),
  }),
});
export type Recipe = z.infer<typeof recipeSchema>;
export type RecipeIngredientLine = Recipe["ingredients"][number];
export type RecipeStep = Recipe["steps"][number];

export const EXERCISE_CATEGORIES = ["strength", "low_impact", "mobility", "stability", "balance", "cardio"] as const;
export const EQUIPMENT = ["none", "mat", "chair", "wall", "dumbbells", "resistance_band", "step", "towel"] as const;
export type Equipment = (typeof EQUIPMENT)[number];

export const exerciseSchema = z.object({
  id: z.string().regex(/^ex-[a-z0-9-]+$/),
  status: z.enum(["published", "draft"]),
  version: z.number().int().positive(),
  title: l10n,
  description: l10n,
  category: z.enum(EXERCISE_CATEGORIES),
  bodyFocus: z.array(z.enum(["lower", "upper", "core", "full", "back", "hips", "shoulders"])).min(1),
  pattern: z.string(), // movement pattern; distinctness key together with position
  level: z.enum(["beginner", "intermediate", "advanced"]),
  equipment: z.array(z.enum(EQUIPMENT)).min(1),
  impact: z.enum(["none", "low", "moderate", "high"]),
  startPosition: l10n,
  steps: z.array(l10n).min(2),
  dose: z.object({
    kind: z.enum(["reps", "time"]),
    sets: z.number().int().min(1),
    reps: z.number().int().positive().optional(),
    seconds: z.number().int().positive().optional(),
    perSide: z.boolean().optional(),
  }),
  restSec: z.number().int().min(0),
  mistakes: z.array(l10n).min(1),
  easier: z.string().nullable(), // exercise id of a simpler alternative
  harder: z.string().nullable(),
  media: z.object({ kind: z.literal("none") }).or(z.object({ kind: z.enum(["video", "image"]), src: z.string(), license: z.string() })),
  provenance: z.object({ origin: z.literal("original"), author: z.string() }),
});
export type Exercise = z.infer<typeof exerciseSchema>;
