import type { Quiz } from "@/lib/server/integration";

/** Fictional demo subscribers. External ids are prefixed "demo-" so they are easy to spot and delete. */
export const PERSONAS: { id: string; name: string; blurb: string; quiz: Quiz }[] = [
  {
    id: "demo-ana",
    name: "Ana",
    blurb: "es-ES · métrico · vegana · sin gluten · principiante, sin impacto",
    quiz: { locale: "es-ES", units: "metric", diet: "vegan", allergens: ["gluten"], meal_slots: ["breakfast", "lunch", "dinner"], max_cook_min: 30, household: 2, goals: ["eat_more_plants", "save_time"], flavor_likes: ["mediterranean", "spanish"], fitness_level: "beginner", max_impact: "none", equipment: ["none", "mat", "chair"], workouts_per_week: 3, workout_min: 15 },
  },
  {
    id: "demo-sam",
    name: "Sam",
    blurb: "en-US · US units · vegetarian · tree nuts + peanuts · intermediate, moderate impact",
    quiz: { locale: "en-US", units: "us", diet: "vegetarian", allergens: ["tree_nuts", "peanuts"], meal_slots: ["breakfast", "lunch", "dinner", "snack"], max_cook_min: 40, household: 1, goals: ["energy", "move_more"], flavor_likes: ["mexican", "spicy"], fitness_level: "intermediate", max_impact: "moderate", equipment: ["none", "mat", "dumbbells"], workouts_per_week: 4, workout_min: 30 },
  },
  {
    id: "demo-lucia",
    name: "Lucía",
    blurb: "es-ES · US units (language ≠ units) · mostly plants · no mushrooms · 4 people",
    quiz: { locale: "es-ES", units: "us", diet: "mostly_plant", allergens: [], excluded_ingredients: ["mushrooms"], meal_slots: ["lunch", "dinner"], max_cook_min: 45, household: 4, goals: ["save_money"], flavor_likes: ["italian", "north_african"], fitness_level: "beginner", max_impact: "low", equipment: ["none"], workouts_per_week: 2, workout_min: 20 },
  },
];
