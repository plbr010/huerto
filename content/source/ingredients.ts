/**
 * Canonical ingredient master list.
 *
 * Every recipe ingredient references one of these ids. The id is what search,
 * swaps, allergen filtering and the shopping list use; names are display only.
 *
 * es field format: "<nombre>|<g><n>" where g = m|f (gender) and n = s|p
 * (singular/plural). Gender/number lets the generator write natural Spanish
 * ("los garbanzos", "la cebolla", "cortadas en dados").
 */

export const ALLERGENS = [
  "gluten",
  "crustaceans",
  "eggs",
  "fish",
  "peanuts",
  "soy",
  "milk",
  "tree_nuts",
  "celery",
  "mustard",
  "sesame",
  "sulphites",
  "lupin",
  "molluscs",
] as const;
export type Allergen = (typeof ALLERGENS)[number];

export const AISLES = [
  "produce",
  "herbs",
  "legumes",
  "grains",
  "bakery",
  "refrigerated",
  "dairy_eggs",
  "fish_meat",
  "frozen",
  "nuts_seeds",
  "spices",
  "condiments",
  "baking",
  "drinks",
] as const;
export type Aisle = (typeof AISLES)[number];

export type IngredientDiet = "vegan" | "vegetarian" | "fish" | "meat";
export type BaseUnit = "g" | "ml" | "unit" | "tsp" | "tbsp" | "clove" | "pinch";
export type Season = "spring" | "summer" | "autumn" | "winter";

export interface Ingredient {
  id: string;
  en: string;
  es: string;
  esGender: "m" | "f";
  esPlural: boolean;
  aisle: Aisle;
  unit: BaseUnit;
  cost: 1 | 2 | 3;
  allergens: Allergen[];
  diet: IngredientDiet;
  season?: Season[];
  /** Ingredient ids that can stand in for this one in most recipes. */
  subs?: string[];
  /** Pantry staples are grouped separately in the shopping list. */
  staple?: boolean;
  /** Short label caveat shown next to the ingredient (e.g. hidden allergens). */
  labelNote?: { en: string; es: string };
  /** Grams per unit, used to sum "unit" and "g" lines in the shopping list. */
  gramsPerUnit?: number;
}

type Opts = Partial<Omit<Ingredient, "id" | "en" | "es" | "esGender" | "esPlural" | "aisle" | "unit" | "cost">>;

function I(id: string, en: string, es: string, aisle: Aisle, unit: BaseUnit, cost: 1 | 2 | 3, o: Opts = {}): Ingredient {
  const [name, gn] = es.split("|");
  if (!gn || gn.length !== 2) throw new Error(`bad es spec for ${id}`);
  return {
    id,
    en,
    es: name,
    esGender: gn[0] as "m" | "f",
    esPlural: gn[1] === "p",
    aisle,
    unit,
    cost,
    allergens: o.allergens ?? [],
    diet: o.diet ?? "vegan",
    ...o,
  };
}

const CHECK_LABEL = {
  en: "Check the label: recipes vary by brand.",
  es: "Revisa la etiqueta: la receta cambia según la marca.",
};

export const INGREDIENTS: Ingredient[] = [
  // ── Legumes & plant proteins ─────────────────────────────────────────────
  I("chickpeas", "cooked chickpeas", "garbanzos cocidos|mp", "legumes", "g", 1, { subs: ["white_beans", "butter_beans"] }),
  I("black_beans", "cooked black beans", "alubias negras cocidas|fp", "legumes", "g", 1, { subs: ["kidney_beans", "pinto_beans"] }),
  I("white_beans", "cooked white beans", "alubias blancas cocidas|fp", "legumes", "g", 1, { subs: ["butter_beans", "chickpeas"] }),
  I("kidney_beans", "cooked kidney beans", "alubias rojas cocidas|fp", "legumes", "g", 1, { subs: ["black_beans", "pinto_beans"] }),
  I("pinto_beans", "cooked pinto beans", "alubias pintas cocidas|fp", "legumes", "g", 1, { subs: ["kidney_beans", "black_beans"] }),
  I("butter_beans", "cooked butter beans", "judiones cocidos|mp", "legumes", "g", 2, { subs: ["white_beans", "chickpeas"] }),
  I("brown_lentils", "cooked brown lentils", "lentejas pardinas cocidas|fp", "legumes", "g", 1, { subs: ["green_lentils_dry"] }),
  I("green_lentils_dry", "dried green lentils", "lentejas verdinas secas|fp", "legumes", "g", 1, { subs: ["brown_lentils"] }),
  I("red_lentils", "dried red lentils", "lentejas rojas secas|fp", "legumes", "g", 1, { subs: ["yellow_split_peas"] }),
  I("yellow_split_peas", "dried yellow split peas", "guisantes partidos amarillos|mp", "legumes", "g", 1, { subs: ["red_lentils"] }),
  I("tofu_firm", "firm tofu", "tofu firme|ms", "refrigerated", "g", 2, { allergens: ["soy"], subs: ["tempeh", "chickpeas"] }),
  I("tofu_silken", "silken tofu", "tofu sedoso|ms", "refrigerated", "g", 2, { allergens: ["soy"], subs: ["soy_yogurt"] }),
  I("tofu_smoked", "smoked tofu", "tofu ahumado|ms", "refrigerated", "g", 3, { allergens: ["soy"], subs: ["tofu_firm", "tempeh"] }),
  I("tempeh", "tempeh", "tempeh|ms", "refrigerated", "g", 3, { allergens: ["soy"], subs: ["tofu_firm"] }),
  I("edamame", "shelled edamame", "edamame pelado|ms", "frozen", "g", 2, { allergens: ["soy"], subs: ["peas"] }),
  I("seitan", "seitan", "seitán|ms", "refrigerated", "g", 3, { allergens: ["gluten"], subs: ["tofu_firm", "tempeh"], labelNote: CHECK_LABEL }),
  // ── Eggs & dairy (vegetarian) ─────────────────────────────────────────────
  I("eggs", "eggs", "huevos|mp", "dairy_eggs", "unit", 1, { diet: "vegetarian", allergens: ["eggs"], gramsPerUnit: 55 }),
  I("greek_yogurt", "plain Greek yogurt", "yogur griego natural|ms", "dairy_eggs", "g", 2, { diet: "vegetarian", allergens: ["milk"], subs: ["soy_yogurt"] }),
  I("feta", "feta cheese", "queso feta|ms", "dairy_eggs", "g", 2, { diet: "vegetarian", allergens: ["milk"], labelNote: { en: "Choose a vegetarian (microbial rennet) feta if needed.", es: "Elige un feta con cuajo microbiano si lo necesitas." } }),
  I("halloumi", "halloumi", "halloumi|ms", "dairy_eggs", "g", 3, { diet: "vegetarian", allergens: ["milk"], subs: ["tofu_firm"] }),
  I("mozzarella", "mozzarella", "mozzarella|fs", "dairy_eggs", "g", 2, { diet: "vegetarian", allergens: ["milk"] }),
  I("cheddar", "aged cheddar", "queso cheddar curado|ms", "dairy_eggs", "g", 2, { diet: "vegetarian", allergens: ["milk"], subs: ["manchego"] }),
  I("manchego", "manchego cheese", "queso manchego|ms", "dairy_eggs", "g", 3, { diet: "vegetarian", allergens: ["milk"], subs: ["cheddar"] }),
  I("ricotta", "ricotta", "requesón|ms", "dairy_eggs", "g", 2, { diet: "vegetarian", allergens: ["milk"] }),
  I("cottage_cheese", "cottage cheese", "queso cottage|ms", "dairy_eggs", "g", 2, { diet: "vegetarian", allergens: ["milk"], subs: ["ricotta"] }),
  I("hard_cheese", "vegetarian hard cheese", "queso curado vegetariano rallado|ms", "dairy_eggs", "g", 2, { diet: "vegetarian", allergens: ["milk"], subs: ["nutritional_yeast"] }),
  I("milk", "milk", "leche|fs", "dairy_eggs", "ml", 1, { diet: "vegetarian", allergens: ["milk"], subs: ["soy_drink", "oat_drink"] }),
  I("butter", "butter", "mantequilla|fs", "dairy_eggs", "g", 2, { diet: "vegetarian", allergens: ["milk"], subs: ["olive_oil"] }),
  I("honey", "honey", "miel|fs", "condiments", "tbsp", 2, { diet: "vegetarian", subs: ["maple_syrup"] }),
  // ── Fish & meat (mostly plant-based recipes only) ────────────────────────
  I("salmon", "salmon fillet", "lomo de salmón|ms", "fish_meat", "g", 3, { diet: "fish", allergens: ["fish"], subs: ["hake"] }),
  I("hake", "hake fillet", "lomo de merluza|ms", "fish_meat", "g", 3, { diet: "fish", allergens: ["fish"], subs: ["cod"] }),
  I("cod", "cod fillet", "lomo de bacalao fresco|ms", "fish_meat", "g", 3, { diet: "fish", allergens: ["fish"], subs: ["hake"] }),
  I("tuna_canned", "canned tuna in olive oil", "atún en aceite de oliva|ms", "fish_meat", "g", 2, { diet: "fish", allergens: ["fish"], subs: ["sardines_canned"] }),
  I("sardines_canned", "canned sardines", "sardinas en lata|fp", "fish_meat", "g", 2, { diet: "fish", allergens: ["fish"], subs: ["tuna_canned"] }),
  I("prawns", "peeled raw prawns", "langostinos pelados crudos|mp", "fish_meat", "g", 3, { diet: "fish", allergens: ["crustaceans"] }),
  I("mussels", "mussels", "mejillones|mp", "fish_meat", "g", 2, { diet: "fish", allergens: ["molluscs"] }),
  I("chicken_thigh", "boneless chicken thighs", "contramuslos de pollo deshuesados|mp", "fish_meat", "g", 2, { diet: "meat", subs: ["chickpeas"] }),
  // ── Vegetables ───────────────────────────────────────────────────────────
  I("onion", "onion", "cebolla|fs", "produce", "unit", 1, { gramsPerUnit: 150 }),
  I("red_onion", "red onion", "cebolla morada|fs", "produce", "unit", 1, { gramsPerUnit: 150 }),
  I("spring_onion", "scallions", "cebolletas|fp", "produce", "unit", 1, { gramsPerUnit: 15 }),
  I("leek", "leek", "puerro|ms", "produce", "unit", 1, { season: ["autumn", "winter"], gramsPerUnit: 200 }),
  I("garlic", "garlic", "ajo|ms", "produce", "clove", 1, { gramsPerUnit: 5 }),
  I("ginger", "fresh ginger", "jengibre fresco|ms", "produce", "g", 1),
  I("sweet_potato", "sweet potato", "boniato|ms", "produce", "g", 1, { season: ["autumn", "winter"], subs: ["butternut_squash"] }),
  I("potato", "potatoes", "patatas|fp", "produce", "g", 1),
  I("carrot", "carrots", "zanahorias|fp", "produce", "g", 1),
  I("broccoli", "broccoli", "brócoli|ms", "produce", "g", 1, { season: ["autumn", "winter", "spring"], subs: ["cauliflower"] }),
  I("cauliflower", "cauliflower", "coliflor|fs", "produce", "g", 1, { season: ["autumn", "winter"], subs: ["broccoli"] }),
  I("zucchini", "zucchini", "calabacín|ms", "produce", "g", 1, { season: ["summer"], subs: ["eggplant"] }),
  I("eggplant", "eggplant", "berenjena|fs", "produce", "g", 1, { season: ["summer"], subs: ["zucchini"] }),
  I("red_pepper", "red bell pepper", "pimiento rojo|ms", "produce", "g", 1, { season: ["summer", "autumn"] }),
  I("green_pepper", "green bell pepper", "pimiento verde|ms", "produce", "g", 1, { season: ["summer"] }),
  I("tomato", "ripe tomatoes", "tomates maduros|mp", "produce", "g", 1, { season: ["summer"] }),
  I("cherry_tomatoes", "cherry tomatoes", "tomates cherri|mp", "produce", "g", 2, { season: ["summer"] }),
  I("spinach", "baby spinach", "espinacas baby|fp", "produce", "g", 2, { subs: ["chard", "kale"] }),
  I("kale", "kale", "kale|ms", "produce", "g", 2, { season: ["autumn", "winter"], subs: ["spinach", "chard"] }),
  I("chard", "Swiss chard", "acelgas|fp", "produce", "g", 1, { season: ["autumn", "winter", "spring"], subs: ["spinach"] }),
  I("cabbage", "green cabbage", "col|fs", "produce", "g", 1, { season: ["autumn", "winter"] }),
  I("red_cabbage", "red cabbage", "lombarda|fs", "produce", "g", 1, { season: ["autumn", "winter"] }),
  I("mushrooms", "cremini mushrooms", "champiñones|mp", "produce", "g", 2, { season: ["autumn"] }),
  I("butternut_squash", "butternut squash", "calabaza violín|fs", "produce", "g", 1, { season: ["autumn", "winter"], subs: ["sweet_potato"] }),
  I("green_beans", "green beans", "judías verdes|fp", "produce", "g", 1, { season: ["summer"] }),
  I("peas", "frozen peas", "guisantes congelados|mp", "frozen", "g", 1, { subs: ["edamame"] }),
  I("corn", "sweet corn", "maíz dulce|ms", "frozen", "g", 1),
  I("asparagus", "green asparagus", "espárragos trigueros|mp", "produce", "g", 2, { season: ["spring"] }),
  I("artichoke", "jarred artichoke hearts", "corazones de alcachofa en conserva|mp", "produce", "g", 2),
  I("beetroot", "cooked beets", "remolacha cocida|fs", "produce", "g", 1),
  I("cucumber", "cucumber", "pepino|ms", "produce", "g", 1, { season: ["summer"] }),
  I("romaine", "romaine lettuce", "lechuga romana|fs", "produce", "g", 1),
  I("arugula", "arugula", "rúcula|fs", "produce", "g", 2, { subs: ["spinach"] }),
  I("avocado", "ripe avocado", "aguacate maduro|ms", "produce", "unit", 2, { gramsPerUnit: 150 }),
  I("radish", "radishes", "rábanos|mp", "produce", "g", 1, { season: ["spring"] }),
  I("fennel", "fennel bulb", "bulbo de hinojo|ms", "produce", "g", 2, { season: ["autumn", "winter"] }),
  I("celery", "celery", "apio|ms", "produce", "g", 1, { allergens: ["celery"] }),
  I("brussels_sprouts", "Brussels sprouts", "coles de Bruselas|fp", "produce", "g", 2, { season: ["autumn", "winter"] }),
  I("bok_choy", "bok choy", "pak choi|ms", "produce", "g", 2, { subs: ["chard"] }),
  I("bean_sprouts", "bean sprouts", "brotes de soja|mp", "produce", "g", 1, { allergens: ["soy"], labelNote: { en: "Mung bean sprouts; listed as soy in some markets.", es: "Brotes de judía mungo; a veces se venden como soja." } }),
  I("pumpkin_puree", "pumpkin purée", "puré de calabaza|ms", "produce", "g", 2, { season: ["autumn"] }),
  I("roasted_peppers", "jarred roasted red peppers", "pimientos asados en conserva|mp", "produce", "g", 2),
  I("olives", "pitted olives", "aceitunas sin hueso|fp", "condiments", "g", 2),
  I("capers", "capers", "alcaparras|fp", "condiments", "tbsp", 2),
  // ── Fruit ────────────────────────────────────────────────────────────────
  I("banana", "ripe banana", "plátano maduro|ms", "produce", "unit", 1, { gramsPerUnit: 120 }),
  I("apple", "apple", "manzana|fs", "produce", "unit", 1, { season: ["autumn", "winter"], gramsPerUnit: 180 }),
  I("pear", "pear", "pera|fs", "produce", "unit", 1, { season: ["autumn", "winter"], gramsPerUnit: 180 }),
  I("mixed_berries", "frozen mixed berries", "frutos rojos congelados|mp", "frozen", "g", 2),
  I("blueberries", "blueberries", "arándanos|mp", "produce", "g", 3, { season: ["summer"], subs: ["mixed_berries"] }),
  I("strawberries", "strawberries", "fresas|fp", "produce", "g", 2, { season: ["spring"] }),
  I("mango", "frozen mango chunks", "mango congelado en dados|ms", "frozen", "g", 2),
  I("orange", "orange", "naranja|fs", "produce", "unit", 1, { season: ["winter"], gramsPerUnit: 200 }),
  I("peach", "peach", "melocotón|ms", "produce", "unit", 2, { season: ["summer"], gramsPerUnit: 150 }),
  I("lemon", "lemon", "limón|ms", "produce", "unit", 1, { gramsPerUnit: 100 }),
  I("lime", "lime", "lima|fs", "produce", "unit", 1, { gramsPerUnit: 70 }),
  I("dates", "pitted dates", "dátiles sin hueso|mp", "nuts_seeds", "g", 2),
  I("raisins", "raisins", "pasas|fp", "nuts_seeds", "g", 1, { allergens: ["sulphites"], labelNote: CHECK_LABEL }),
  I("dried_apricots", "dried apricots", "orejones de albaricoque|mp", "nuts_seeds", "g", 2, { allergens: ["sulphites"], labelNote: CHECK_LABEL }),
  // ── Grains, pasta, bread ─────────────────────────────────────────────────
  I("brown_rice", "brown rice", "arroz integral|ms", "grains", "g", 1, { subs: ["white_rice", "quinoa"] }),
  I("white_rice", "basmati rice", "arroz basmati|ms", "grains", "g", 1, { subs: ["brown_rice"] }),
  I("short_rice", "short-grain (bomba) rice", "arroz bomba|ms", "grains", "g", 2),
  I("quinoa", "quinoa", "quinoa|fs", "grains", "g", 2, { subs: ["brown_rice", "millet"] }),
  I("millet", "millet", "mijo|ms", "grains", "g", 2, { subs: ["quinoa"] }),
  I("couscous", "couscous", "cuscús|ms", "grains", "g", 1, { allergens: ["gluten"], subs: ["quinoa"] }),
  I("bulgur", "bulgur wheat", "bulgur|ms", "grains", "g", 1, { allergens: ["gluten"], subs: ["quinoa"] }),
  I("pasta", "dried short pasta", "pasta corta seca|fs", "grains", "g", 1, { allergens: ["gluten"], subs: ["gf_pasta"] }),
  I("spaghetti", "spaghetti", "espaguetis|mp", "grains", "g", 1, { allergens: ["gluten"], subs: ["gf_pasta"] }),
  I("gf_pasta", "gluten-free pasta", "pasta sin gluten|fs", "grains", "g", 2, { labelNote: CHECK_LABEL }),
  I("orzo", "orzo", "pasta piñón (orzo)|fs", "grains", "g", 1, { allergens: ["gluten"], subs: ["short_rice"] }),
  I("rice_noodles", "flat rice noodles", "fideos de arroz planos|mp", "grains", "g", 1, { subs: ["soba"] }),
  I("soba", "soba noodles", "fideos soba|mp", "grains", "g", 2, { allergens: ["gluten"], subs: ["rice_noodles"], labelNote: { en: "Most soba also contains wheat.", es: "La mayoría de soba lleva también trigo." } }),
  I("gnocchi", "potato gnocchi", "ñoquis de patata|mp", "refrigerated", "g", 2, { allergens: ["gluten"], labelNote: CHECK_LABEL }),
  I("polenta", "quick-cook polenta", "polenta instantánea|fs", "grains", "g", 1),
  I("oats", "rolled oats", "copos de avena|mp", "grains", "g", 1, { allergens: ["gluten"], subs: ["gf_oats"], labelNote: { en: "Oats are often cross-contaminated with wheat.", es: "La avena suele tener trazas de trigo." } }),
  I("gf_oats", "certified gluten-free oats", "copos de avena sin gluten certificados|mp", "grains", "g", 2),
  I("corn_tortillas", "corn tortillas", "tortillas de maíz|fp", "bakery", "unit", 1, { gramsPerUnit: 30, subs: ["flour_tortillas"] }),
  I("flour_tortillas", "flour tortillas", "tortillas de trigo|fp", "bakery", "unit", 1, { allergens: ["gluten"], gramsPerUnit: 45, subs: ["corn_tortillas"] }),
  I("pita", "whole-wheat pita", "pan de pita integral|ms", "bakery", "unit", 1, { allergens: ["gluten"], gramsPerUnit: 60 }),
  I("bread", "whole-grain bread", "pan integral|ms", "bakery", "unit", 1, { allergens: ["gluten"], gramsPerUnit: 40, subs: ["gf_bread"], labelNote: CHECK_LABEL }),
  I("gf_bread", "gluten-free bread", "pan sin gluten|ms", "bakery", "unit", 2, { gramsPerUnit: 35, labelNote: CHECK_LABEL }),
  I("burger_buns", "whole-wheat burger buns", "panecillos integrales de hamburguesa|mp", "bakery", "unit", 1, { allergens: ["gluten"], gramsPerUnit: 70, labelNote: CHECK_LABEL }),
  I("flour", "all-purpose flour", "harina de trigo|fs", "baking", "g", 1, { allergens: ["gluten"], subs: ["chickpea_flour"] }),
  I("whole_wheat_flour", "whole-wheat flour", "harina integral de trigo|fs", "baking", "g", 1, { allergens: ["gluten"] }),
  I("chickpea_flour", "chickpea flour", "harina de garbanzo|fs", "baking", "g", 1),
  I("breadcrumbs", "breadcrumbs", "pan rallado|ms", "bakery", "g", 1, { allergens: ["gluten"], subs: ["gf_oats"] }),
  I("cornstarch", "cornstarch", "maicena|fs", "baking", "tbsp", 1, { staple: true }),
  I("baking_powder", "baking powder", "levadura química|fs", "baking", "tsp", 1, { staple: true }),
  // ── Nuts & seeds ─────────────────────────────────────────────────────────
  I("almonds", "almonds", "almendras|fp", "nuts_seeds", "g", 2, { allergens: ["tree_nuts"], subs: ["sunflower_seeds"] }),
  I("walnuts", "walnuts", "nueces|fp", "nuts_seeds", "g", 2, { allergens: ["tree_nuts"], subs: ["pumpkin_seeds"] }),
  I("hazelnuts", "hazelnuts", "avellanas|fp", "nuts_seeds", "g", 2, { allergens: ["tree_nuts"], subs: ["sunflower_seeds"] }),
  I("cashews", "cashews", "anacardos|mp", "nuts_seeds", "g", 3, { allergens: ["tree_nuts"], subs: ["sunflower_seeds"] }),
  I("pine_nuts", "pine nuts", "piñones|mp", "nuts_seeds", "g", 3, { allergens: ["tree_nuts"], subs: ["sunflower_seeds"] }),
  I("peanuts", "roasted peanuts", "cacahuetes tostados|mp", "nuts_seeds", "g", 1, { allergens: ["peanuts"], subs: ["pumpkin_seeds"] }),
  I("peanut_butter", "natural peanut butter", "crema de cacahuete natural|fs", "nuts_seeds", "tbsp", 1, { allergens: ["peanuts"], subs: ["sunflower_butter", "tahini"] }),
  I("almond_butter", "almond butter", "crema de almendra|fs", "nuts_seeds", "tbsp", 3, { allergens: ["tree_nuts"], subs: ["sunflower_butter"] }),
  I("sunflower_butter", "sunflower seed butter", "crema de pipas de girasol|fs", "nuts_seeds", "tbsp", 2),
  I("tahini", "tahini", "tahini|ms", "nuts_seeds", "tbsp", 2, { allergens: ["sesame"], subs: ["sunflower_butter"] }),
  I("sunflower_seeds", "sunflower seeds", "pipas de girasol peladas|fp", "nuts_seeds", "g", 1),
  I("pumpkin_seeds", "pumpkin seeds", "pipas de calabaza|fp", "nuts_seeds", "g", 2),
  I("sesame_seeds", "sesame seeds", "semillas de sésamo|fp", "nuts_seeds", "tbsp", 1, { allergens: ["sesame"], subs: ["sunflower_seeds"] }),
  I("chia", "chia seeds", "semillas de chía|fp", "nuts_seeds", "tbsp", 2),
  I("flaxseed", "ground flaxseed", "linaza molida|fs", "nuts_seeds", "tbsp", 1),
  I("coconut_flakes", "unsweetened coconut flakes", "coco en láminas sin azúcar|ms", "nuts_seeds", "g", 2),
  // ── Plant drinks & yogurts ────────────────────────────────────────────────
  I("oat_drink", "unsweetened oat milk", "bebida de avena sin azúcar|fs", "drinks", "ml", 1, { allergens: ["gluten"], subs: ["soy_drink", "rice_drink"], labelNote: CHECK_LABEL }),
  I("soy_drink", "unsweetened soy milk", "bebida de soja sin azúcar|fs", "drinks", "ml", 1, { allergens: ["soy"], subs: ["oat_drink", "rice_drink"] }),
  I("rice_drink", "unsweetened rice milk", "bebida de arroz sin azúcar|fs", "drinks", "ml", 1, { subs: ["soy_drink"] }),
  I("soy_yogurt", "unsweetened soy yogurt", "yogur de soja natural|ms", "refrigerated", "g", 2, { allergens: ["soy"], subs: ["coconut_yogurt"] }),
  I("coconut_yogurt", "unsweetened coconut yogurt", "yogur de coco natural|ms", "refrigerated", "g", 3, { subs: ["soy_yogurt"] }),
  I("coconut_milk", "light coconut milk", "leche de coco ligera|fs", "condiments", "ml", 2),
  // ── Pantry, sauces, condiments ───────────────────────────────────────────
  I("olive_oil", "extra-virgin olive oil", "aceite de oliva virgen extra|ms", "condiments", "tbsp", 1, { staple: true }),
  I("sesame_oil", "toasted sesame oil", "aceite de sésamo tostado|ms", "condiments", "tsp", 2, { allergens: ["sesame"], subs: ["olive_oil"] }),
  I("veg_stock", "low-sodium vegetable broth", "caldo de verduras bajo en sal|ms", "condiments", "ml", 1, { allergens: ["celery"], labelNote: { en: "Many broths contain celery; check the label.", es: "Muchos caldos llevan apio; revisa la etiqueta." } }),
  I("passata", "tomato purée (passata)", "tomate triturado|ms", "condiments", "g", 1),
  I("canned_tomatoes", "canned diced tomatoes", "tomate troceado en conserva|ms", "condiments", "g", 1),
  I("tomato_paste", "tomato paste", "concentrado de tomate|ms", "condiments", "tbsp", 1),
  I("soy_sauce", "soy sauce", "salsa de soja|fs", "condiments", "tbsp", 1, { allergens: ["soy", "gluten"], subs: ["tamari", "coconut_aminos"] }),
  I("tamari", "tamari (gluten-free soy sauce)", "tamari (salsa de soja sin gluten)|ms", "condiments", "tbsp", 2, { allergens: ["soy"], subs: ["coconut_aminos"], labelNote: CHECK_LABEL }),
  I("coconut_aminos", "coconut aminos", "aminos de coco|mp", "condiments", "tbsp", 3),
  I("miso", "white miso", "miso blanco|ms", "condiments", "tbsp", 2, { allergens: ["soy"], labelNote: { en: "Some miso contains barley (gluten).", es: "Algunos misos llevan cebada (gluten)." } }),
  I("gochujang", "gochujang", "gochujang|ms", "condiments", "tbsp", 2, { allergens: ["soy", "gluten"], labelNote: CHECK_LABEL }),
  I("harissa", "harissa paste", "pasta de harissa|fs", "condiments", "tbsp", 2),
  I("dijon", "Dijon mustard", "mostaza de Dijon|fs", "condiments", "tsp", 1, { allergens: ["mustard"] }),
  I("maple_syrup", "maple syrup", "sirope de arce|ms", "condiments", "tbsp", 2, { subs: ["honey"] }),
  I("rice_vinegar", "rice vinegar", "vinagre de arroz|ms", "condiments", "tbsp", 1, { subs: ["cider_vinegar"] }),
  I("cider_vinegar", "apple cider vinegar", "vinagre de manzana|ms", "condiments", "tbsp", 1, { allergens: ["sulphites"], labelNote: CHECK_LABEL }),
  I("sherry_vinegar", "sherry vinegar", "vinagre de Jerez|ms", "condiments", "tbsp", 2, { allergens: ["sulphites"], subs: ["cider_vinegar"] }),
  I("nutritional_yeast", "nutritional yeast", "levadura nutricional|fs", "condiments", "tbsp", 2),
  I("salsa", "tomato salsa", "salsa de tomate picante (salsa mexicana)|fs", "condiments", "g", 1),
  I("hummus", "hummus", "hummus|ms", "refrigerated", "g", 2, { allergens: ["sesame"] }),
  I("cocoa", "unsweetened cocoa powder", "cacao puro en polvo|ms", "baking", "tbsp", 2),
  I("dark_chocolate", "dark chocolate (70%)", "chocolate negro 70 %|ms", "baking", "g", 2, { labelNote: { en: "May contain milk; check the label.", es: "Puede contener leche; revisa la etiqueta." } }),
  I("vanilla", "vanilla extract", "extracto de vainilla|ms", "baking", "tsp", 2, { staple: true }),
  I("salt", "salt", "sal|fs", "spices", "pinch", 1, { staple: true }),
  I("black_pepper", "black pepper", "pimienta negra|fs", "spices", "pinch", 1, { staple: true }),
  // ── Spices & dried herbs ─────────────────────────────────────────────────
  I("cumin", "ground cumin", "comino molido|ms", "spices", "tsp", 1),
  I("smoked_paprika", "smoked paprika", "pimentón de la Vera|ms", "spices", "tsp", 1),
  I("sweet_paprika", "sweet paprika", "pimentón dulce|ms", "spices", "tsp", 1),
  I("turmeric", "ground turmeric", "cúrcuma molida|fs", "spices", "tsp", 1),
  I("curry_powder", "mild curry powder", "curri suave en polvo|ms", "spices", "tsp", 1, { labelNote: { en: "Some blends contain mustard or celery.", es: "Algunas mezclas llevan mostaza o apio." } }),
  I("garam_masala", "garam masala", "garam masala|ms", "spices", "tsp", 2),
  I("cinnamon", "ground cinnamon", "canela molida|fs", "spices", "tsp", 1),
  I("coriander_ground", "ground coriander", "cilantro molido|ms", "spices", "tsp", 1),
  I("chili_flakes", "red pepper flakes", "copos de guindilla|mp", "spices", "tsp", 1),
  I("chipotle", "chipotle chili powder", "chipotle en polvo|ms", "spices", "tsp", 2),
  I("oregano", "dried oregano", "orégano seco|ms", "spices", "tsp", 1),
  I("thyme", "dried thyme", "tomillo seco|ms", "spices", "tsp", 1),
  I("rosemary", "fresh rosemary", "romero fresco|ms", "herbs", "unit", 1, { gramsPerUnit: 2 }),
  I("zaatar", "za'atar", "za'atar|ms", "spices", "tsp", 2, { allergens: ["sesame"] }),
  I("berbere", "berbere spice blend", "mezcla de especias berbere|fs", "spices", "tsp", 2),
  I("cajun", "Cajun seasoning", "especias cajún|fp", "spices", "tsp", 2),
  I("five_spice", "Chinese five-spice", "cinco especias chinas|fp", "spices", "tsp", 2),
  I("nutmeg", "ground nutmeg", "nuez moscada molida|fs", "spices", "pinch", 1),
  I("bay_leaf", "bay leaves", "hojas de laurel|fp", "spices", "unit", 1, { gramsPerUnit: 0.2 }),
  // ── Fresh herbs ──────────────────────────────────────────────────────────
  I("parsley", "fresh parsley", "perejil fresco|ms", "herbs", "g", 1),
  I("cilantro", "fresh cilantro", "cilantro fresco|ms", "herbs", "g", 1, { subs: ["parsley"] }),
  I("basil", "fresh basil", "albahaca fresca|fs", "herbs", "g", 2),
  I("mint", "fresh mint", "hierbabuena fresca|fs", "herbs", "g", 1),
  I("dill", "fresh dill", "eneldo fresco|ms", "herbs", "g", 2, { subs: ["parsley"] }),
  I("chives", "fresh chives", "cebollino fresco|ms", "herbs", "g", 2),
];

export const INGREDIENT_MAP: Record<string, Ingredient> = Object.fromEntries(INGREDIENTS.map((i) => [i.id, i]));

export function ing(id: string): Ingredient {
  const i = INGREDIENT_MAP[id];
  if (!i) throw new Error(`Unknown ingredient id: ${id}`);
  return i;
}

/**
 * Count nouns for ingredients measured in "unit" or "clove", so the UI can write
 * "2 cebollas", "1 diente de ajo", "2 slices whole-grain bread".
 * es gender refers to the counted noun (diente → m, rebanada → f).
 */
export const COUNT_NOUNS: Record<string, { en: [string, string]; es: [string, string]; esGender: "m" | "f" }> = {
  eggs: { en: ["egg", "eggs"], es: ["huevo", "huevos"], esGender: "m" },
  onion: { en: ["onion", "onions"], es: ["cebolla", "cebollas"], esGender: "f" },
  red_onion: { en: ["red onion", "red onions"], es: ["cebolla morada", "cebollas moradas"], esGender: "f" },
  spring_onion: { en: ["scallion", "scallions"], es: ["cebolleta", "cebolletas"], esGender: "f" },
  leek: { en: ["leek", "leeks"], es: ["puerro", "puerros"], esGender: "m" },
  garlic: { en: ["garlic clove", "garlic cloves"], es: ["diente de ajo", "dientes de ajo"], esGender: "m" },
  avocado: { en: ["ripe avocado", "ripe avocados"], es: ["aguacate maduro", "aguacates maduros"], esGender: "m" },
  banana: { en: ["ripe banana", "ripe bananas"], es: ["plátano maduro", "plátanos maduros"], esGender: "m" },
  apple: { en: ["apple", "apples"], es: ["manzana", "manzanas"], esGender: "f" },
  pear: { en: ["pear", "pears"], es: ["pera", "peras"], esGender: "f" },
  orange: { en: ["orange", "oranges"], es: ["naranja", "naranjas"], esGender: "f" },
  peach: { en: ["peach", "peaches"], es: ["melocotón", "melocotones"], esGender: "m" },
  lemon: { en: ["lemon", "lemons"], es: ["limón", "limones"], esGender: "m" },
  lime: { en: ["lime", "limes"], es: ["lima", "limas"], esGender: "f" },
  corn_tortillas: { en: ["corn tortilla", "corn tortillas"], es: ["tortilla de maíz", "tortillas de maíz"], esGender: "f" },
  flour_tortillas: { en: ["flour tortilla", "flour tortillas"], es: ["tortilla de trigo", "tortillas de trigo"], esGender: "f" },
  pita: { en: ["whole-wheat pita", "whole-wheat pitas"], es: ["pan de pita integral", "panes de pita integrales"], esGender: "m" },
  bread: { en: ["slice whole-grain bread", "slices whole-grain bread"], es: ["rebanada de pan integral", "rebanadas de pan integral"], esGender: "f" },
  gf_bread: { en: ["slice gluten-free bread", "slices gluten-free bread"], es: ["rebanada de pan sin gluten", "rebanadas de pan sin gluten"], esGender: "f" },
  burger_buns: { en: ["whole-wheat bun", "whole-wheat buns"], es: ["panecillo integral", "panecillos integrales"], esGender: "m" },
  rosemary: { en: ["sprig fresh rosemary", "sprigs fresh rosemary"], es: ["ramita de romero fresco", "ramitas de romero fresco"], esGender: "f" },
  bay_leaf: { en: ["bay leaf", "bay leaves"], es: ["hoja de laurel", "hojas de laurel"], esGender: "f" },
};
