/** Heuristic: does a step's text actually name an ingredient it claims to use? */
import { COUNT_NOUNS, ing } from "../source/ingredients";
import { shortEn, shortEs } from "../source/lang";

const STOP = new Set(["the", "a", "of", "and", "or", "with", "in", "de", "del", "la", "el", "los", "las", "y", "en", "con", "fresh", "fresco", "fresca", "dried", "seco", "seca", "canned", "cooked", "cocido", "cocidos", "cocida", "cocidas", "plain", "natural", "sin", "free", "whole", "integral", "light"]);
const stem = (w: string) => w.toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/['’]/g, "").replace(/(es|s)$/, "");

/** Words that legitimately stand for an ingredient in method text ("season", "salpimienta", "the pasta"). */
const ALIASES: Record<string, { en: string[]; es: string[] }> = {
  salt: { en: ["salted", "season", "seasoned"], es: ["sala", "salpimienta", "salpimientalo", "salpimientala", "salpimientalos", "salpimientalas", "sazona"] },
  black_pepper: { en: ["season", "seasoned"], es: ["salpimienta", "salpimientalo", "salpimientala", "salpimientalos", "salpimientalas", "sazona"] },
  spaghetti: { en: ["pasta"], es: ["pasta"] },
  gf_pasta: { en: ["pasta"], es: ["pasta"] },
  orzo: { en: ["pasta"], es: ["pasta"] },
  bread: { en: ["toast"], es: ["tostada", "tostadas"] },
  gf_bread: { en: ["toast", "bread"], es: ["tostada", "tostadas", "pan"] },
  flaxseed: { en: ["flax"], es: ["linaza"] },
  olive_oil: { en: ["oil"], es: ["aceite"] },
  sesame_oil: { en: ["oil"], es: ["aceite"] },
};

export function nameTokens(id: string, lang: "en" | "es"): string[] {
  const i = ing(id);
  const cn = COUNT_NOUNS[id];
  const names = lang === "en" ? [shortEn(id), i.en, ...(cn ? cn.en : [])] : [shortEs(id), i.es, ...(cn ? cn.es : [])];
  const t = new Set<string>();
  for (const n of names) for (const w of n.split(/[\s,()/-]+/)) if (w.length > 2 && !STOP.has(w.toLowerCase())) t.add(stem(w));
  for (const a of ALIASES[id]?.[lang] ?? []) t.add(stem(a));
  return [...t];
}

export function mentions(text: string, id: string, lang: "en" | "es"): boolean {
  const words = new Set(text.replace(/['’]/g, "").split(/[^\p{L}]+/u).filter(Boolean).map(stem));
  return nameTokens(id, lang).some((t) => words.has(t));
}
