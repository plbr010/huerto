/**
 * Display formatting. Units are a separate preference from language: a Spanish speaker in
 * the US can see cups, an English speaker in Spain sees grams.
 */
import { COUNT_NOUNS, INGREDIENT_MAP } from "../../content/source/ingredients";

export type Lang = "en" | "es";
export type Units = "metric" | "us";

const FRACTIONS: [number, string][] = [
  [0.125, "⅛"],
  [0.25, "¼"],
  [1 / 3, "⅓"],
  [0.5, "½"],
  [2 / 3, "⅔"],
  [0.75, "¾"],
];

export function fraction(n: number): string {
  const whole = Math.floor(n + 1e-9);
  const rest = n - whole;
  if (rest < 0.06) return String(whole);
  if (rest > 0.94) return String(whole + 1);
  let best = FRACTIONS[0];
  for (const f of FRACTIONS) if (Math.abs(f[0] - rest) < Math.abs(best[0] - rest)) best = f;
  return whole ? `${whole}${best[1]}` : best[1];
}

const LABEL: Record<Lang, Record<string, [string, string]>> = {
  en: { tsp: ["tsp", "tsp"], tbsp: ["tbsp", "tbsp"], pinch: ["pinch", "pinches"], cup: ["cup", "cups"], unit: ["", ""] },
  es: { tsp: ["cdta.", "cdtas."], tbsp: ["cda.", "cdas."], pinch: ["pizca", "pizcas"], cup: ["taza", "tazas"], unit: ["", ""] },
};

export function ingredientName(id: string, lang: Lang): string {
  const i = INGREDIENT_MAP[id];
  if (!i) return id;
  return lang === "en" ? i.en : i.es;
}

/** "200 g", "7 oz", "1½ cups", "2 cloves", "1 pinch" — quantity and unit, without the name. */
export function formatQty(qty: number | null, unit: string, units: Units, lang: Lang): string {
  if (qty === null) return lang === "en" ? "to taste" : "al gusto";
  if (unit === "g") {
    if (units === "metric") return `${qty >= 100 ? Math.round(qty / 5) * 5 : Math.round(qty)} g`;
    const oz = qty / 28.35;
    if (oz >= 16) return `${fraction(Math.round((oz / 16) * 4) / 4)} lb`;
    return `${oz < 1 ? fraction(Math.round(oz * 4) / 4 || 0.25) : oz < 10 ? fraction(Math.round(oz * 2) / 2) : Math.round(oz)} oz`;
  }
  if (unit === "ml") {
    if (units === "metric") return `${qty >= 100 ? Math.round(qty / 10) * 10 : Math.round(qty)} ml`;
    if (qty >= 60) {
      const c = Math.round((qty / 240) * 4) / 4;
      return `${fraction(c)} ${LABEL[lang].cup[c > 1 ? 1 : 0]}`;
    }
    const tb = Math.round((qty / 15) * 2) / 2;
    return `${fraction(tb || 0.5)} ${LABEL[lang].tbsp[tb > 1 ? 1 : 0]}`;
  }
  if (unit === "tsp" || unit === "tbsp" || unit === "pinch") return `${fraction(qty)} ${LABEL[lang][unit][qty > 1 ? 1 : 0]}`;
  return fraction(qty); // unit / clove: the noun carries it
}

/** Full ingredient line: "2 cloves garlic", "2 dientes de ajo", "200 g chickpeas". */
export function ingredientLine(id: string, qty: number | null, unit: string, units: Units, lang: Lang): string {
  const name = ingredientName(id, lang);
  const cn = COUNT_NOUNS[id];
  if ((unit === "unit" || unit === "clove") && qty !== null) {
    const q = fraction(qty);
    if (cn) {
      const noun = cn[lang][qty > 1 ? 1 : 0];
      return `${q} ${noun}`;
    }
    if (unit === "clove") return lang === "en" ? `${q} ${qty > 1 ? "cloves" : "clove"} ${name}` : `${q} ${qty > 1 ? "dientes" : "diente"} de ${name}`;
    return `${q} × ${name}`;
  }
  if (qty === null) return `${name} (${formatQty(null, unit, units, lang)})`;
  const q = formatQty(qty, unit, units, lang);
  return lang === "en" ? `${q} ${name}` : `${q} de ${name}`;
}

/** Replace [[cm:2]] and [[oven:200]] tokens in recipe text. */
export function renderText(text: string, units: Units): string {
  return text
    .replace(/\[\[cm:([\d.]+)\]\]/g, (_, n) => (units === "metric" ? `${n} cm` : `${fraction(Math.max(0.25, Math.round((Number(n) / 2.54) * 4) / 4))} in`))
    .replace(/\[\[oven:(\d+)\]\]/g, (_, c) => (units === "metric" ? `${c} °C` : `${Math.round((Number(c) * 9) / 5 + 32) >= 0 ? Math.round(((Number(c) * 9) / 5 + 32) / 25) * 25 : 0} °F`));
}

export function scaleQty(qty: number | null, scalable: boolean, from: number, to: number): number | null {
  if (qty === null) return null;
  return scalable ? qty * (to / from) : qty;
}

export function minutes(n: number, lang: Lang) {
  if (n < 60) return `${n} min`;
  const h = Math.floor(n / 60);
  const m = n % 60;
  return lang === "en" ? `${h} h${m ? ` ${m} min` : ""}` : `${h} h${m ? ` ${m} min` : ""}`;
}
