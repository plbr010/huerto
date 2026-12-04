import type { MealSlot } from "../schema";
import { Ctx, E, S, EC, SC, EL, SL, type Selection } from "./builder";
import type { ProteinOp, VegOp } from "./components";
import type { Family, Line } from "./flavors";
import { capFirst, enList, esList, shortEn, shortEsThe, titleCaseEn, type L10n } from "./lang";

export interface Archetype {
  id: string;
  family: Family | "sweet" | "morning" | "snack";
  technique: string;
  meals: MealSlot[];
  target: number;
  servings: number;
  difficulty: "easy" | "medium" | "hard";
  protein?: { ops: ProteinOp[]; pool?: string[]; none?: boolean };
  veg: { slots: { ops: VegOp[]; pool?: string[] }[] };
  grain?: { pool: string[]; optional?: boolean };
  flavor?: { family: Family; pool?: string[] } | { sweet: true; pool?: string[] };
  variants?: string[];
  /** Distinctness key. Default: protein + vegetable set + grain + variant. */
  key?: (s: Selection) => string;
  build(c: Ctx): void;
  title(c: Ctx): L10n;
  desc(c: Ctx): L10n;
}

export { E, S, EC, SC, EL, SL, capFirst, enList, esList, shortEn, shortEsThe, titleCaseEn };

export const T = (en: string, es: string): L10n => ({ en: polishTitleEn(titleCaseEn(en)), es: capFirst(polishTitleEs(es)) });

/**
 * English titles use singular nouns as modifiers ("Black Bean Burgers") but plural
 * after "with" ("Bowl with Black Beans & Broccoli").
 */
const EN_PLURAL_AFTER_WITH: [RegExp, string][] = [
  [/\bBean\b/g, "Beans"],
  [/\bChickpea\b/g, "Chickpeas"],
  [/\b(Chick|Split )?Pea\b/g, "$1Peas"],
  [/\bLentil\b/g, "Lentils"],
  [/\bSprout\b/g, "Sprouts"],
  [/\bTomato\b/g, "Tomatoes"],
  [/\bMushroom\b/g, "Mushrooms"],
  [/\bSardine\b/g, "Sardines"],
  [/\bRadish\b/g, "Radishes"],
  [/\bBeet\b/g, "Beets"],
  [/\bRoasted Pepper\b/g, "Roasted Peppers"],
  [/\bArtichoke\b/g, "Artichokes"],
];
export function polishTitleEn(t: string): string {
  if (/Tomato.*Tomato/.test(t)) t = t.replace("Peanut-Tomato", "Peanut").replace("Tomato-Basil", "Basil");
  // "Coconut Curry Hake & Carrot Curry" → "Coconut Hake & Carrot Curry"
  t = t.replace(/^(.*?)\bCurry (.+ Curry)$/, "$1$2");
  const i = t.indexOf(" with ");
  if (i < 0) return t;
  let tail = t.slice(i);
  for (const [re, rep] of EN_PLURAL_AFTER_WITH) tail = tail.replace(re, rep);
  return t.slice(0, i) + tail;
}

/**
 * Spanish titles must not chain "con … con …". When the dish already has a "con",
 * the seasoning switches to its "al/a la/en salsa" form.
 */
const ES_FLAVOR_ALT: Record<string, string> = {
  "con pimentón de la Vera": "al pimentón de la Vera",
  "con especias marroquíes": "a la marroquí",
  "al curri con coco": "al curri de coco",
  "con jengibre y soja": "al jengibre y soja",
  "con miso y sésamo": "al miso y sésamo",
  "con gochujang": "al gochujang",
  "con cacahuete y lima": "en salsa de cacahuete y lima",
  "con lima y guindilla": "a la lima picante",
  "con chipotle y lima": "al chipotle y lima",
  "con tomate y albahaca": "al tomate y albahaca",
  "con tahini y limón": "al tahini y limón",
  "con za'atar": "al za'atar",
  "con harissa": "a la harissa",
  "con romesco": "al romesco",
  "con salsa barbacoa de arce": "en salsa barbacoa de arce",
  "con berbere": "al berbere",
  "con limón y eneldo": "al limón y eneldo",
  "con cacahuete y tomate": "en salsa de cacahuete y tomate",
};
const conCount = (s: string) => (s.match(/\bcon\b/g) ?? []).length;
export function polishTitleEs(t: string): string {
  if (/tomate.*tomate/.test(t)) t = t.replace("cacahuete y tomate", "cacahuete").replace("tomate y albahaca", "albahaca");
  // "Ñoquis crujientes … con tofu crujiente" → drop the repeated adjective.
  if (/crujientes? .*crujiente/.test(t)) t = t.replace(/(tofu|garbanzos) crujientes?/, "$1");
  if (conCount(t) >= 2) {
    for (const [from, to] of Object.entries(ES_FLAVOR_ALT)) {
      const at = t.lastIndexOf(from);
      if (at > 0) {
        t = t.slice(0, at) + to + t.slice(at + from.length);
        break;
      }
    }
  }
  return t;
}

/** Splits flavor aromatics into what goes in the pan vs. dressing vs. finish. */
export function splitAromatics(lines: Line[]) {
  const pan = lines.filter(([id]) => ["onion", "red_onion", "garlic", "rosemary", "leek"].includes(id));
  const ginger = lines.filter(([id]) => id === "ginger");
  const top = lines.filter(([id]) => id === "spring_onion");
  return { pan, ginger, top };
}

/** "the oil, the cumin and salt and pepper" style lists that skip empties. */
export function parts(en: (string | false | undefined)[], es: (string | false | undefined)[]): L10n {
  return { en: enList(en.filter(Boolean) as string[]), es: esList((es.filter(Boolean) as string[]).flatMap((x) => (x === "sal y pimienta" ? ["sal", "pimienta"] : [x]))) };
}

/** Heat oil, soften aromatics. */
export function stepAromatics(c: Ctx, ids: string[], oil: string, pan: L10n = { en: "a large pan", es: "una sartén grande" }) {
  if (!ids.length) {
    c.step(`Heat a drizzle of the oil in ${pan.en} over medium heat.`, `Calienta un chorro de aceite en ${pan.es} a fuego medio.`, [oil]);
    return;
  }
  if (!ids.some((id) => ["onion", "red_onion", "leek", "spring_onion"].includes(id))) {
    c.step(
      `Heat a drizzle of the oil in ${pan.en} over medium-low heat. Add ${E(ids)} and cook for 1 minute, stirring, until fragrant but not browned.`,
      `Calienta un chorro de aceite en ${pan.es} a fuego medio-bajo. Añade ${S(ids)} y rehoga 1 minuto, removiendo, hasta que huela bien sin que llegue a dorarse.`,
      [oil, ...ids],
      1,
    );
    return;
  }
  c.step(
    `Heat a drizzle of the oil in ${pan.en} over medium heat. Add ${E(ids)} with a pinch of salt and cook, stirring often, until soft and fragrant, about 5 minutes.`,
    `Calienta un chorro de aceite en ${pan.es} a fuego medio. Añade ${S(ids)} con una pizca de sal y sofríe, removiendo a menudo, hasta que todo se ablande, unos 5 minutos.`,
    [oil, ...ids, "salt"],
    5,
  );
}

export function stepSpices(c: Ctx, ids: string[]) {
  if (!ids.length) return;
  c.step(`Stir in ${E(ids)} and cook for 1 minute, until fragrant.`, `Incorpora ${S(ids)} y rehoga 1 minuto, hasta que desprenda aroma.`, ids);
}

const BLEND = new Set(["basil", "roasted_peppers", "almonds"]);
const CREAMY = new Set(["tahini", "peanut_butter", "miso", "coconut_yogurt", "soy_yogurt", "greek_yogurt", "sunflower_butter", "gochujang", "tomato_paste"]);

/** Dressing or sauce made cold. Returns ids used. */
export function stepDressing(c: Ctx, ids: string[], extra: string[] = []) {
  const all = [...ids, ...extra];
  if (!all.length) return;
  if (all.some((i) => BLEND.has(i))) {
    c.step(
      `Blend ${E(all)} with 2–3 tbsp water and a pinch of salt until smooth.`,
      `Tritura ${S(all)} con 2–3 cucharadas de agua y una pizca de sal hasta obtener una salsa fina.`,
      [...all, "salt"],
    );
  } else if (all.some((i) => CREAMY.has(i))) {
    c.step(
      `In a small bowl, whisk ${E(all)} with 2–3 tbsp water until smooth and pourable.`,
      `En un cuenco pequeño, bate ${S(all)} con 2–3 cucharadas de agua hasta que quede una salsa lisa y fluida.`,
      all,
    );
  } else {
    c.step(
      `In a small bowl, whisk ${E(all)} with a pinch of salt.`,
      `En un cuenco pequeño, bate ${S(all)} con una pizca de sal.`,
      [...all, "salt"],
    );
  }
}

/** Final step: finishing herbs and optional garnish. */
export function stepFinish(c: Ctx, lead: L10n, fin: string[], garnish?: string, tail?: L10n) {
  const finEn = fin.length ? ` Scatter over ${E(fin)}` : "";
  const finEs = fin.length ? ` Reparte por encima ${S(fin)}` : "";
  const many = fin.length > 1;
  const gEn = garnish ? (many ? `. If you like, add ${E([garnish])} too` : `${fin.length ? " and" : " Scatter over"} ${E([garnish])} if you like`) : "";
  const gEs = garnish ? (many ? `. Si quieres, añade también ${S([garnish])}` : `${fin.length ? " y" : " Reparte por encima"} ${S([garnish])} si quieres`) : "";
  const end = fin.length || garnish ? "." : "";
  c.step(
    `${lead.en}${finEn}${gEn}${end}${tail ? " " + tail.en : ""}`.trim(),
    `${lead.es}${finEs}${gEs}${end}${tail ? " " + tail.es : ""}`.trim(),
    [...fin, ...(garnish ? [garnish] : [])],
  );
}

/** Indefinite article for English descriptions. */
export const a = (w: string) => (/^[aeiou]/i.test(w) ? `an ${w}` : `a ${w}`);
export const A = (w: string) => capFirst(a(w));
