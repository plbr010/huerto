import { ing, type Ingredient } from "./ingredients";

/** Bilingual text. */
export type L10n = { en: string; es: string };

export function agree(text: string, i: Ingredient): string {
  const suffix = (i.esGender === "m" ? "o" : "a") + (i.esPlural ? "s" : "");
  return text.replaceAll("{o}", suffix);
}

export function esArticle(i: Ingredient): string {
  if (i.esPlural) return i.esGender === "m" ? "los" : "las";
  return i.esGender === "m" ? "el" : "la";
}

/** Lowercase display name used inside sentences. */
export function enName(id: string): string {
  return ing(id).en;
}
export function esName(id: string): string {
  return ing(id).es;
}
/** "el boniato", "las alubias negras cocidas" */
export function esThe(id: string): string {
  const i = ing(id);
  return `${esArticle(i)} ${i.es}`;
}

export function enList(items: string[]): string {
  if (items.length === 0) return "";
  if (items.length === 1) return items[0];
  if (items.length === 2) return `${items[0]} and ${items[1]}`;
  return `${items.slice(0, -1).join(", ")}, and ${items[items.length - 1]}`;
}

/** Spanish list with "y" → "e" before words starting with an /i/ sound. */
export function esList(items: string[]): string {
  if (items.length === 0) return "";
  if (items.length === 1) return items[0];
  const last = items[items.length - 1];
  const conj = /^(i|hi)(?!e)/i.test(last.replace(/^(el|la|los|las)\s+/, "")) && !/^(el|la|los|las)\s/.test(last) ? "e" : "y";
  return `${items.slice(0, -1).join(", ")} ${conj} ${last}`;
}

export const enThe = (ids: string[]) => "the " + enList(ids.map(enName));
export const esTheList = (ids: string[]) => esList(ids.map(esThe));

/** Flavor descriptions are written for masculine nouns ("un guiso ahumado"); this gives the feminine form ("una sopa ahumada"). */
const FEM: Record<string, string> = { ahumado: "ahumada", fresco: "fresca", "mediterráneo": "mediterránea", especiado: "especiada", "aromático": "aromática", sabroso: "sabrosa", intenso: "intensa", cremoso: "cremosa", vivo: "viva", "clásico": "clásica", "cálido": "cálida", "rústico": "rústica", untuoso: "untuosa" };
/** "de sabor ahumado" / "con salsa romesco": a flavor phrase that can follow any noun. */
export function saborEs(descEs: string): string {
  return descEs.startsWith("con ") ? descEs : `de sabor ${descEs}`;
}
export function femEs(s: string): string {
  return s.replace(/[a-záéíóúñ]+/g, (w) => FEM[w] ?? w);
}

export function capFirst(s: string): string {
  return s.charAt(0).toUpperCase() + s.slice(1);
}

export function titleCaseEn(s: string): string {
  const small = new Set(["and", "with", "of", "in", "on", "a", "the", "&", "or", "to"]);
  return s
    .split(" ")
    .map((w, idx) => (idx > 0 && small.has(w.toLowerCase()) ? w.toLowerCase() : w.charAt(0).toUpperCase() + w.slice(1)))
    .join(" ");
}

/**
 * Shorter names used inside step sentences ("the chickpeas", "el caldo").
 * es format "<nombre>|<g><n>" like the master list.
 */
const SHORT: Record<string, [string, string]> = {
  chickpeas: ["chickpeas", "garbanzos|mp"],
  black_beans: ["black beans", "alubias negras|fp"],
  white_beans: ["white beans", "alubias blancas|fp"],
  kidney_beans: ["red beans", "alubias rojas|fp"],
  pinto_beans: ["pinto beans", "alubias pintas|fp"],
  butter_beans: ["butter beans", "judiones|mp"],
  brown_lentils: ["lentils", "lentejas|fp"],
  green_lentils_dry: ["lentils", "lentejas|fp"],
  red_lentils: ["red lentils", "lentejas rojas|fp"],
  yellow_split_peas: ["split peas", "guisantes partidos|mp"],
  tofu_firm: ["tofu", "tofu|ms"],
  tofu_silken: ["silken tofu", "tofu sedoso|ms"],
  tofu_smoked: ["smoked tofu", "tofu ahumado|ms"],
  edamame: ["edamame", "edamame|ms"],
  greek_yogurt: ["yogurt", "yogur|ms"],
  feta: ["feta", "feta|ms"],
  hard_cheese: ["cheese", "queso|ms"],
  cheddar: ["cheddar", "cheddar|ms"],
  manchego: ["manchego", "manchego|ms"],
  salmon: ["salmon", "salmón|ms"],
  hake: ["hake", "merluza|fs"],
  cod: ["cod", "bacalao|ms"],
  tuna_canned: ["tuna", "atún|ms"],
  sardines_canned: ["sardines", "sardinas|fp"],
  prawns: ["shrimp", "langostinos|mp"],
  chicken_thigh: ["chicken", "pollo|ms"],
  ginger: ["ginger", "jengibre|ms"],
  spinach: ["spinach", "espinacas|fp"],
  mushrooms: ["mushrooms", "champiñones|mp"],
  peas: ["peas", "guisantes|mp"],
  corn: ["corn", "maíz|ms"],
  asparagus: ["asparagus", "espárragos|mp"],
  artichoke: ["artichokes", "alcachofas|fp"],
  beetroot: ["beets", "remolacha|fs"],
  romaine: ["lettuce", "lechuga|fs"],
  avocado: ["avocado", "aguacate|ms"],
  fennel: ["fennel", "hinojo|ms"],
  butternut_squash: ["squash", "calabaza|fs"],
  roasted_peppers: ["roasted peppers", "pimientos asados|mp"],
  tomato: ["tomatoes", "tomates|mp"],
  banana: ["banana", "plátano|ms"],
  mixed_berries: ["berries", "frutos rojos|mp"],
  mango: ["mango", "mango|ms"],
  dates: ["dates", "dátiles|mp"],
  dried_apricots: ["apricots", "orejones|mp"],
  brown_rice: ["rice", "arroz|ms"],
  white_rice: ["rice", "arroz|ms"],
  short_rice: ["rice", "arroz|ms"],
  pasta: ["pasta", "pasta|fs"],
  gf_pasta: ["pasta", "pasta|fs"],
  orzo: ["orzo", "orzo|ms"],
  rice_noodles: ["noodles", "fideos|mp"],
  soba: ["noodles", "fideos|mp"],
  gnocchi: ["gnocchi", "ñoquis|mp"],
  oats: ["oats", "avena|fs"],
  gf_oats: ["oats", "avena|fs"],
  corn_tortillas: ["tortillas", "tortillas|fp"],
  flour_tortillas: ["tortillas", "tortillas|fp"],
  pita: ["pitas", "panes de pita|mp"],
  bread: ["bread", "pan|ms"],
  burger_buns: ["buns", "panecillos|mp"],
  flour: ["flour", "harina|fs"],
  whole_wheat_flour: ["flour", "harina|fs"],
  chickpea_flour: ["chickpea flour", "harina de garbanzo|fs"],
  peanut_butter: ["peanut butter", "crema de cacahuete|fs"],
  almond_butter: ["almond butter", "crema de almendra|fs"],
  sunflower_butter: ["seed butter", "crema de pipas|fs"],
  oat_drink: ["oat milk", "bebida de avena|fs"],
  soy_drink: ["soy milk", "bebida de soja|fs"],
  rice_drink: ["rice milk", "bebida de arroz|fs"],
  soy_yogurt: ["yogurt", "yogur|ms"],
  coconut_yogurt: ["yogurt", "yogur|ms"],
  coconut_milk: ["coconut milk", "leche de coco|fs"],
  olive_oil: ["olive oil", "aceite|ms"],
  sesame_oil: ["sesame oil", "aceite de sésamo|ms"],
  veg_stock: ["broth", "caldo|ms"],
  passata: ["tomato purée", "tomate triturado|ms"],
  canned_tomatoes: ["tomatoes", "tomate troceado|ms"],
  tomato_paste: ["tomato paste", "concentrado de tomate|ms"],
  soy_sauce: ["soy sauce", "salsa de soja|fs"],
  maple_syrup: ["maple syrup", "sirope de arce|ms"],
  rice_vinegar: ["vinegar", "vinagre|ms"],
  cider_vinegar: ["vinegar", "vinagre|ms"],
  sherry_vinegar: ["vinegar", "vinagre|ms"],
  nutritional_yeast: ["nutritional yeast", "levadura nutricional|fs"],
  dark_chocolate: ["chocolate", "chocolate|ms"],
  harissa: ["harissa", "harissa|fs"],
  cumin: ["cumin", "comino|ms"],
  smoked_paprika: ["paprika", "pimentón|ms"],
  sweet_paprika: ["paprika", "pimentón|ms"],
  turmeric: ["turmeric", "cúrcuma|fs"],
  curry_powder: ["curry powder", "curri|ms"],
  cinnamon: ["cinnamon", "canela|fs"],
  coriander_ground: ["ground coriander", "cilantro molido|ms"],
  chili_flakes: ["chili flakes", "guindilla|fs"],
  oregano: ["oregano", "orégano|ms"],
  thyme: ["thyme", "tomillo|ms"],
  rosemary: ["rosemary", "romero|ms"],
  parsley: ["parsley", "perejil|ms"],
  cilantro: ["cilantro", "cilantro|ms"],
  basil: ["basil", "albahaca|fs"],
  mint: ["mint", "hierbabuena|fs"],
  dill: ["dill", "eneldo|ms"],
  chives: ["chives", "cebollino|ms"],
  bay_leaf: ["bay leaves", "laurel|ms"],
  sunflower_seeds: ["sunflower seeds", "pipas de girasol|fp"],
  peanuts: ["peanuts", "cacahuetes|mp"],
  hummus: ["hummus", "hummus|ms"],
  salsa: ["salsa", "salsa|fs"],
};

function parseEs(spec: string): { name: string; g: "m" | "f"; pl: boolean } {
  const [name, gn] = spec.split("|");
  return { name, g: gn[0] as "m" | "f", pl: gn[1] === "p" };
}

export function shortEn(id: string): string {
  return SHORT[id]?.[0] ?? ing(id).en;
}
export function shortEs(id: string): string {
  return SHORT[id] ? parseEs(SHORT[id][1]).name : ing(id).es;
}
/** "los garbanzos" using the short name's own gender/number. */
export function shortEsThe(id: string): string {
  if (!SHORT[id]) return esThe(id);
  const p = parseEs(SHORT[id][1]);
  const art = p.pl ? (p.g === "m" ? "los" : "las") : p.g === "m" ? "el" : "la";
  return `${art} ${p.name}`;
}
/** Is the short Spanish name plural? (for verb agreement) */
export function shortEsPlural(id: string): boolean {
  return SHORT[id] ? parseEs(SHORT[id][1]).pl : ing(id).esPlural;
}
/** "the chickpeas, broccoli, and garlic" */
export const theEn = (ids: string[]) => "the " + enList(dedupe(ids).map(shortEn));
/** "los garbanzos, el brócoli y el ajo" */
export const theEs = (ids: string[]) => esList(dedupe(ids).map(shortEsThe));
function dedupe(ids: string[]) {
  return [...new Set(ids)];
}
