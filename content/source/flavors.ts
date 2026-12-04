/**
 * Flavor profiles. Quantities are per serving, in each ingredient's base unit.
 * A profile is a seasoning system, not a dish: archetypes decide how it's used.
 */
export type Family =
  | "roast"
  | "simmer"
  | "stirfry"
  | "pasta"
  | "bowl"
  | "salad"
  | "handheld"
  | "soup"
  | "rice";

export type Line = [id: string, qty: number];

export interface Flavor {
  id: string;
  cuisine: string;
  /** Title prefix in English, e.g. "Smoky Paprika". */
  en: string;
  /** Title suffix in Spanish, e.g. "con pimentón de la Vera". */
  es: string;
  /** Adjective-ish phrase for descriptions. */
  descEn: string;
  descEs: string;
  aromatics: Line[];
  spices: Line[];
  /** Liquid base for simmered dishes. */
  sauce: Line[];
  /** Cold dressing for bowls, salads and handhelds. */
  dressing: Line[];
  finish: Line[];
  garnish?: Line; // always optional
  fits: Family[];
  spicy?: boolean;
}

export const FLAVORS: Flavor[] = [
  {
    id: "smoky_paprika", cuisine: "spanish", en: "Smoky Paprika", es: "con pimentón de la Vera",
    descEn: "smoky, Spanish-style", descEs: "ahumado, de inspiración española",
    aromatics: [["onion", 0.25], ["garlic", 1]], spices: [["smoked_paprika", 0.5], ["cumin", 0.25]],
    sauce: [["canned_tomatoes", 100]], dressing: [["olive_oil", 1], ["sherry_vinegar", 0.5]],
    finish: [["parsley", 3]], garnish: ["almonds", 10],
    fits: ["roast", "simmer", "pasta", "bowl", "salad", "handheld", "soup", "rice"],
  },
  {
    id: "mediterranean_herb", cuisine: "mediterranean", en: "Lemon-Oregano", es: "al limón y orégano",
    descEn: "bright, herby Mediterranean", descEs: "fresco y mediterráneo",
    aromatics: [["red_onion", 0.25], ["garlic", 1]], spices: [["oregano", 0.5]],
    sauce: [["passata", 100]], dressing: [["olive_oil", 1], ["lemon", 0.25]],
    finish: [["parsley", 3]], garnish: ["olives", 15],
    fits: ["roast", "simmer", "pasta", "bowl", "salad", "handheld", "soup", "rice"],
  },
  {
    id: "moroccan", cuisine: "north_african", en: "Moroccan-Spiced", es: "con especias marroquíes",
    descEn: "warmly spiced North African", descEs: "especiado, de inspiración norteafricana",
    aromatics: [["onion", 0.25], ["garlic", 1]], spices: [["cumin", 0.5], ["cinnamon", 0.25], ["coriander_ground", 0.25]],
    sauce: [["canned_tomatoes", 100]], dressing: [["olive_oil", 1], ["lemon", 0.25]],
    finish: [["cilantro", 3]], garnish: ["dried_apricots", 15],
    fits: ["roast", "simmer", "bowl", "salad", "soup", "rice", "handheld"],
  },
  {
    id: "coconut_curry", cuisine: "south_asian", en: "Coconut Curry", es: "al curri con coco",
    descEn: "mellow coconut curry", descEs: "suave al curri con coco",
    aromatics: [["onion", 0.25], ["garlic", 1], ["ginger", 5]], spices: [["curry_powder", 1], ["turmeric", 0.25]],
    sauce: [["coconut_milk", 100], ["canned_tomatoes", 50]], dressing: [["coconut_yogurt", 30], ["lime", 0.25]],
    finish: [["cilantro", 3]], garnish: ["cashews", 10],
    fits: ["roast", "simmer", "bowl", "soup", "rice"],
  },
  {
    id: "garam_tomato", cuisine: "south_asian", en: "Garam Masala", es: "al garam masala",
    descEn: "fragrant, tomato-rich Indian-style", descEs: "aromático, de inspiración india",
    aromatics: [["onion", 0.25], ["garlic", 1], ["ginger", 5]], spices: [["garam_masala", 0.75], ["cumin", 0.25], ["turmeric", 0.25]],
    sauce: [["canned_tomatoes", 120]], dressing: [["soy_yogurt", 30], ["lemon", 0.25]],
    finish: [["cilantro", 3]], garnish: ["pumpkin_seeds", 8],
    fits: ["roast", "simmer", "bowl", "soup", "rice", "handheld"],
  },
  {
    id: "ginger_soy", cuisine: "east_asian", en: "Ginger-Soy", es: "con jengibre y soja",
    descEn: "savory ginger-soy", descEs: "sabroso con jengibre y soja",
    aromatics: [["garlic", 1], ["ginger", 5], ["spring_onion", 1]], spices: [],
    sauce: [["soy_sauce", 1], ["rice_vinegar", 0.5], ["maple_syrup", 0.5]], dressing: [["soy_sauce", 0.5], ["rice_vinegar", 0.5], ["sesame_oil", 0.5]],
    finish: [["cilantro", 3]], garnish: ["sesame_seeds", 0.5],
    fits: ["stirfry", "bowl", "salad", "soup", "roast", "rice"],
  },
  {
    id: "miso_sesame", cuisine: "japanese", en: "Miso-Sesame", es: "con miso y sésamo",
    descEn: "deeply savory miso", descEs: "intenso con miso",
    aromatics: [["garlic", 1], ["ginger", 4]], spices: [],
    sauce: [["miso", 0.5], ["rice_vinegar", 0.5], ["maple_syrup", 0.25]], dressing: [["miso", 0.5], ["rice_vinegar", 0.5], ["sesame_oil", 0.5]],
    finish: [["spring_onion", 0.5]], garnish: ["sesame_seeds", 0.5],
    fits: ["stirfry", "bowl", "salad", "soup", "roast"],
  },
  {
    id: "gochujang", cuisine: "korean", en: "Gochujang", es: "con gochujang",
    descEn: "sweet-spicy Korean-style", descEs: "dulce y picante, de inspiración coreana",
    aromatics: [["garlic", 1], ["spring_onion", 1]], spices: [],
    sauce: [["gochujang", 0.5], ["soy_sauce", 0.5], ["rice_vinegar", 0.5], ["maple_syrup", 0.25]], dressing: [["gochujang", 0.25], ["rice_vinegar", 0.5], ["sesame_oil", 0.5]],
    finish: [], garnish: ["sesame_seeds", 0.5],
    fits: ["stirfry", "bowl", "roast", "handheld", "rice"], spicy: true,
  },
  {
    id: "peanut_lime", cuisine: "southeast_asian", en: "Peanut-Lime", es: "con cacahuete y lima",
    descEn: "creamy peanut-lime", descEs: "cremoso con cacahuete y lima",
    aromatics: [["garlic", 1], ["ginger", 4]], spices: [],
    sauce: [["peanut_butter", 1], ["soy_sauce", 0.5], ["lime", 0.25], ["maple_syrup", 0.25]], dressing: [["peanut_butter", 1], ["soy_sauce", 0.5], ["lime", 0.25]],
    finish: [["cilantro", 3]], garnish: ["peanuts", 10],
    fits: ["stirfry", "bowl", "salad", "soup"],
  },
  {
    id: "thai_lime", cuisine: "southeast_asian", en: "Lime-Chili", es: "con lima y guindilla",
    descEn: "zesty lime-and-chili", descEs: "vivo con lima y guindilla",
    aromatics: [["garlic", 1], ["ginger", 4], ["spring_onion", 1]], spices: [["chili_flakes", 0.1]],
    sauce: [["soy_sauce", 0.75], ["lime", 0.25], ["maple_syrup", 0.25]], dressing: [["lime", 0.25], ["soy_sauce", 0.5], ["maple_syrup", 0.25]],
    finish: [["cilantro", 2], ["mint", 2]], garnish: ["peanuts", 10],
    fits: ["stirfry", "salad", "soup", "bowl"], spicy: true,
  },
  {
    id: "chipotle_lime", cuisine: "mexican", en: "Chipotle-Lime", es: "con chipotle y lima",
    descEn: "smoky chipotle", descEs: "ahumado con chipotle",
    aromatics: [["onion", 0.25], ["garlic", 1]], spices: [["chipotle", 0.25], ["cumin", 0.5], ["oregano", 0.25]],
    sauce: [["canned_tomatoes", 100]], dressing: [["lime", 0.25], ["olive_oil", 1]],
    finish: [["cilantro", 3]], garnish: ["pumpkin_seeds", 10],
    fits: ["handheld", "simmer", "bowl", "roast", "rice", "salad", "soup"], spicy: true,
  },
  {
    id: "tomato_basil", cuisine: "italian", en: "Tomato-Basil", es: "con tomate y albahaca",
    descEn: "classic tomato-basil", descEs: "clásico con tomate y albahaca",
    aromatics: [["onion", 0.25], ["garlic", 1]], spices: [["oregano", 0.25]],
    sauce: [["passata", 120]], dressing: [["olive_oil", 1], ["tomato_paste", 0.5], ["lemon", 0.25]],
    finish: [["basil", 4]], garnish: ["cherry_tomatoes", 60],
    fits: ["pasta", "simmer", "roast", "handheld", "soup", "rice"],
  },
  {
    id: "pesto", cuisine: "italian", en: "Basil Pesto", es: "al pesto de albahaca",
    descEn: "nut-free basil pesto", descEs: "con pesto de albahaca sin frutos secos",
    aromatics: [["garlic", 0.5]], spices: [],
    sauce: [["basil", 10], ["sunflower_seeds", 10], ["olive_oil", 1], ["nutritional_yeast", 0.5], ["lemon", 0.25]],
    dressing: [["basil", 10], ["sunflower_seeds", 10], ["olive_oil", 1], ["nutritional_yeast", 0.5], ["lemon", 0.25]],
    finish: [], garnish: ["cherry_tomatoes", 60],
    fits: ["pasta", "bowl", "roast", "salad", "handheld"],
  },
  {
    id: "lemon_tahini", cuisine: "middle_eastern", en: "Lemon-Tahini", es: "con tahini y limón",
    descEn: "nutty lemon-tahini", descEs: "con tahini y limón",
    aromatics: [["garlic", 0.5]], spices: [["cumin", 0.25]],
    sauce: [["tahini", 1], ["lemon", 0.25], ["veg_stock", 80]], dressing: [["tahini", 1], ["lemon", 0.25]],
    finish: [["parsley", 3]], garnish: ["pumpkin_seeds", 8],
    fits: ["roast", "bowl", "salad", "handheld"],
  },
  {
    id: "zaatar", cuisine: "levantine", en: "Za'atar", es: "con za'atar",
    descEn: "herby za'atar", descEs: "aromático con za'atar",
    aromatics: [["red_onion", 0.25], ["garlic", 0.5]], spices: [["zaatar", 0.5]],
    sauce: [["canned_tomatoes", 100]], dressing: [["olive_oil", 1], ["lemon", 0.25]],
    finish: [["mint", 3]], garnish: ["olives", 15],
    fits: ["roast", "bowl", "salad", "handheld"],
  },
  {
    id: "harissa", cuisine: "north_african", en: "Harissa", es: "con harissa",
    descEn: "gently fiery harissa", descEs: "con un toque picante de harissa",
    aromatics: [["garlic", 1]], spices: [["harissa", 0.5], ["cumin", 0.25]],
    sauce: [["canned_tomatoes", 100]], dressing: [["olive_oil", 1], ["lemon", 0.25], ["harissa", 0.25]],
    finish: [["mint", 3]], garnish: ["almonds", 10],
    fits: ["roast", "simmer", "bowl", "handheld", "soup", "rice"], spicy: true,
  },
  {
    id: "romesco", cuisine: "spanish", en: "Romesco", es: "con romesco",
    descEn: "Catalan-style romesco", descEs: "con salsa romesco",
    aromatics: [["garlic", 1]], spices: [["smoked_paprika", 0.25]],
    sauce: [["roasted_peppers", 40], ["almonds", 10], ["sherry_vinegar", 0.5], ["olive_oil", 1]],
    dressing: [["roasted_peppers", 40], ["almonds", 10], ["sherry_vinegar", 0.5], ["olive_oil", 1]],
    finish: [["parsley", 2]],
    fits: ["roast", "bowl", "handheld", "pasta"],
  },
  {
    id: "bbq_maple", cuisine: "american", en: "Maple BBQ", es: "con salsa barbacoa de arce",
    descEn: "sticky maple-barbecue", descEs: "con salsa barbacoa casera de arce",
    aromatics: [["onion", 0.25], ["garlic", 1]], spices: [["smoked_paprika", 0.5]],
    sauce: [["tomato_paste", 0.5], ["maple_syrup", 0.5], ["cider_vinegar", 0.5]], dressing: [["tomato_paste", 0.5], ["maple_syrup", 0.5], ["cider_vinegar", 0.5]],
    finish: [["chives", 2]],
    fits: ["roast", "handheld", "bowl", "simmer"],
  },
  {
    id: "cajun", cuisine: "american", en: "Cajun", es: "a la cajún",
    descEn: "Cajun-spiced", descEs: "con especias cajún",
    aromatics: [["onion", 0.25], ["garlic", 1]], spices: [["cajun", 0.75]],
    sauce: [["canned_tomatoes", 80], ["veg_stock", 80]], dressing: [["lemon", 0.25], ["olive_oil", 1]],
    finish: [["parsley", 3]],
    fits: ["roast", "simmer", "rice", "handheld", "bowl"], spicy: true,
  },
  {
    id: "berbere", cuisine: "ethiopian", en: "Berbere", es: "con berbere",
    descEn: "warm, peppery berbere", descEs: "cálido y especiado con berbere",
    aromatics: [["onion", 0.25], ["garlic", 1], ["ginger", 4]], spices: [["berbere", 1]],
    sauce: [["tomato_paste", 1], ["veg_stock", 150]], dressing: [["lemon", 0.25], ["olive_oil", 1]],
    finish: [["cilantro", 2]],
    fits: ["simmer", "soup", "roast", "bowl"], spicy: true,
  },
  {
    id: "lemon_dill", cuisine: "nordic", en: "Lemon-Dill", es: "con limón y eneldo",
    descEn: "fresh lemon-dill", descEs: "fresco con limón y eneldo",
    aromatics: [["garlic", 0.5]], spices: [],
    sauce: [["veg_stock", 120], ["lemon", 0.25]], dressing: [["olive_oil", 1], ["lemon", 0.25], ["dijon", 0.5]],
    finish: [["dill", 3]],
    fits: ["salad", "bowl", "roast", "soup"],
  },
  {
    id: "garlic_rosemary", cuisine: "french", en: "Garlic-Rosemary", es: "al ajo y romero",
    descEn: "rustic garlic-rosemary", descEs: "rústico al ajo y romero",
    aromatics: [["garlic", 1.5], ["rosemary", 0.5]], spices: [["thyme", 0.25]],
    sauce: [["veg_stock", 120]], dressing: [["olive_oil", 1], ["lemon", 0.25]],
    finish: [["parsley", 3]],
    fits: ["roast", "simmer", "soup", "pasta", "rice"],
  },
  {
    id: "peanut_stew", cuisine: "west_african", en: "Peanut-Tomato", es: "con cacahuete y tomate",
    descEn: "rich West African-style peanut-tomato", descEs: "untuoso con cacahuete y tomate, de inspiración africana",
    aromatics: [["onion", 0.25], ["garlic", 1], ["ginger", 4]], spices: [["cumin", 0.25], ["chili_flakes", 0.1]],
    sauce: [["peanut_butter", 1], ["canned_tomatoes", 100], ["veg_stock", 100]], dressing: [["lime", 0.25]],
    finish: [["cilantro", 3]], garnish: ["peanuts", 10],
    fits: ["simmer", "soup"],
  },
];

export interface SweetFlavor {
  id: string;
  en: string;
  es: string;
  fruit?: Line;
  extras: Line[]; // spices, sweeteners, cocoa…
  topping?: Line; // optional
  season?: "spring" | "summer" | "autumn" | "winter";
}

export const SWEET_FLAVORS: SweetFlavor[] = [
  { id: "cinnamon_apple", en: "Apple-Cinnamon", es: "de manzana y canela", fruit: ["apple", 0.5], extras: [["cinnamon", 0.5], ["maple_syrup", 0.5]], topping: ["walnuts", 10], season: "autumn" },
  { id: "vanilla_berry", en: "Vanilla-Berry", es: "de frutos rojos y vainilla", fruit: ["mixed_berries", 70], extras: [["vanilla", 0.25], ["maple_syrup", 0.5]], topping: ["almonds", 10] },
  { id: "cocoa_banana", en: "Cocoa-Banana", es: "de cacao y plátano", fruit: ["banana", 0.5], extras: [["cocoa", 1]], topping: ["hazelnuts", 10] },
  { id: "peanut_banana", en: "Peanut Butter-Banana", es: "de plátano y crema de cacahuete", fruit: ["banana", 0.5], extras: [["peanut_butter", 1], ["cinnamon", 0.25]], topping: ["sunflower_seeds", 8] },
  { id: "tropical", en: "Mango-Coconut", es: "de mango y coco", fruit: ["mango", 70], extras: [["coconut_flakes", 8], ["lime", 0.25]], topping: ["cashews", 10] },
  { id: "carrot_cake", en: "Carrot Cake", es: "de tarta de zanahoria", fruit: ["carrot", 40], extras: [["cinnamon", 0.5], ["nutmeg", 1], ["raisins", 10], ["maple_syrup", 0.5]], topping: ["walnuts", 10] },
  { id: "pumpkin_spice", en: "Pumpkin-Spice", es: "de calabaza especiada", fruit: ["pumpkin_puree", 50], extras: [["cinnamon", 0.5], ["nutmeg", 1], ["maple_syrup", 0.5]], topping: ["pumpkin_seeds", 8], season: "autumn" },
  { id: "lemon_blueberry", en: "Lemon-Blueberry", es: "de arándanos y limón", fruit: ["blueberries", 60], extras: [["lemon", 0.25], ["vanilla", 0.25], ["maple_syrup", 0.5]], topping: ["almonds", 10], season: "summer" },
  { id: "orange_date", en: "Orange-Date", es: "de naranja y dátiles", fruit: ["orange", 0.5], extras: [["dates", 15], ["cinnamon", 0.25]], topping: ["almonds", 10], season: "winter" },
  { id: "choc_hazelnut", en: "Chocolate-Hazelnut", es: "de chocolate y avellanas", extras: [["cocoa", 1], ["hazelnuts", 12], ["maple_syrup", 0.5]], topping: ["coconut_flakes", 5] },
  { id: "strawberry_vanilla", en: "Strawberry-Vanilla", es: "de fresas y vainilla", fruit: ["strawberries", 70], extras: [["vanilla", 0.25], ["maple_syrup", 0.25]], topping: ["almonds", 10], season: "spring" },
  { id: "peach_ginger", en: "Peach-Ginger", es: "de melocotón y jengibre", fruit: ["peach", 0.5], extras: [["ginger", 2], ["maple_syrup", 0.25]], topping: ["almonds", 10], season: "summer" },
  { id: "pear_cinnamon", en: "Pear-Cinnamon", es: "de pera y canela", fruit: ["pear", 0.5], extras: [["cinnamon", 0.5], ["maple_syrup", 0.25]], topping: ["walnuts", 10], season: "autumn" },
  { id: "maple_walnut", en: "Maple-Walnut", es: "de arce y nueces", fruit: ["banana", 0.5], extras: [["maple_syrup", 1], ["walnuts", 12], ["cinnamon", 0.25]], topping: ["flaxseed", 0.5] },
  { id: "apricot_almond", en: "Apricot-Almond", es: "de orejones y almendra", extras: [["dried_apricots", 20], ["almond_butter", 0.5], ["vanilla", 0.25]], topping: ["sunflower_seeds", 8] },
];
