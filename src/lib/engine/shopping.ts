/** Shopping list: aggregate the week's remaining meals, scaled to the household. */
import type { Recipe } from "../../../content/schema";
import { AISLES, INGREDIENT_MAP, type Aisle } from "../../../content/source/ingredients";

export interface ShoppingLine {
  ingredientId: string;
  /** One entry per unit (g and unit lines are merged into g when the weight is known). */
  amounts: { qty: number | null; unit: string }[];
  aisle: Aisle;
  pantry: boolean;
  optionalOnly: boolean;
  recipes: string[];
}

export function buildShoppingList(recipes: Recipe[], household: number, opts: { excludeAllergens?: string[] } = {}): ShoppingLine[] {
  const lines = new Map<string, ShoppingLine>();
  for (const r of recipes) {
    const factor = household / r.servings;
    for (const l of r.ingredients) {
      const m = INGREDIENT_MAP[l.id];
      if (!m) continue;
      if (l.optional && opts.excludeAllergens?.some((a) => m.allergens.includes(a as never))) continue;
      const line =
        lines.get(l.id) ??
        lines
          .set(l.id, { ingredientId: l.id, amounts: [], aisle: m.aisle, pantry: !!m.staple || m.aisle === "spices", optionalOnly: true, recipes: [] })
          .get(l.id)!;
      if (!l.optional) line.optionalOnly = false;
      if (!line.recipes.includes(r.id)) line.recipes.push(r.id);
      let unit: string = l.unit;
      let qty = l.qty === null ? null : l.scalable ? l.qty * factor : l.qty;
      if (unit === "unit" && m.gramsPerUnit && qty !== null && line.amounts.some((a) => a.unit === "g")) {
        unit = "g";
        qty = qty * m.gramsPerUnit;
      }
      const slot = line.amounts.find((a) => a.unit === unit);
      if (!slot) line.amounts.push({ qty, unit });
      else if (slot.qty !== null && qty !== null) slot.qty += qty;
    }
  }
  const out = [...lines.values()];
  for (const l of out) for (const a of l.amounts) if (a.qty !== null) a.qty = roundBuy(a.qty, a.unit);
  return out.sort((a, b) => Number(a.pantry) - Number(b.pantry) || AISLES.indexOf(a.aisle) - AISLES.indexOf(b.aisle) || a.ingredientId.localeCompare(b.ingredientId));
}

function roundBuy(q: number, unit: string): number {
  // Nobody buys half a leek or half a garlic clove: counted items round up to whole pieces.
  if (unit === "unit" || unit === "clove") return Math.ceil(q - 1e-9);
  if (unit === "g" || unit === "ml") return q >= 100 ? Math.ceil(q / 10) * 10 : Math.ceil(q);
  return Math.round(q * 4) / 4;
}
