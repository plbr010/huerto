/**
 * Original flat-lay illustrations for recipes, drawn in code from each recipe's real data:
 * the vessel comes from the archetype (bowl, skillet, tray, plate, glass) and every visible
 * piece of food comes from the recipe's own ingredient list (shape and colour per ingredient).
 * The base colour (sauce, broth, grain) is derived from the ingredients too.
 * Deterministic: the same recipe always produces the same SVG.
 */
import type { Recipe } from "../schema";

// ─── Deterministic randomness ──────────────────────────────────────────────
function seeded(str: string) {
  let h = 2166136261;
  for (let i = 0; i < str.length; i++) h = Math.imul(h ^ str.charCodeAt(i), 16777619);
  let s = h >>> 0;
  return () => {
    s = (s + 0x6d2b79f5) | 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
type Rng = () => number;
const f1 = (n: number) => Math.round(n * 10) / 10;

// ─── Colour helpers ────────────────────────────────────────────────────────
function mix(a: string, b: string, t: number) {
  const pa = [1, 3, 5].map((i) => parseInt(a.slice(i, i + 2), 16));
  const pb = [1, 3, 5].map((i) => parseInt(b.slice(i, i + 2), 16));
  return "#" + pa.map((v, i) => Math.round(v + (pb[i] - v) * t).toString(16).padStart(2, "0")).join("");
}
const dark = (c: string, t = 0.25) => mix(c, "#1d1a16", t);
const light = (c: string, t = 0.35) => mix(c, "#ffffff", t);

// ─── Ingredient visuals ────────────────────────────────────────────────────
type Kind =
  | "cube" | "bean" | "pea" | "lentil" | "tempeh" | "chunk" | "crumble" | "shred" | "ring" | "coin" | "ring2"
  | "floret" | "strip" | "wedge" | "half" | "leaf" | "mushroom" | "stick" | "kernel" | "spear" | "artichoke"
  | "sprout" | "olive" | "slice" | "berry" | "strawberry" | "almond" | "walnut" | "seed" | "flake" | "herb"
  | "avocado" | "penne" | "gnocchi" | "orzo" | "shaving";
interface Vis { k: Kind; c: string; c2?: string; s: number; n?: number }

const VIS: Record<string, Vis> = {
  chickpeas: { k: "pea", c: "#e2bd72", s: 8 },
  black_beans: { k: "bean", c: "#2d2b35", s: 7 },
  white_beans: { k: "bean", c: "#f1e8d2", s: 8 },
  kidney_beans: { k: "bean", c: "#8b2c2f", s: 8.5 },
  pinto_beans: { k: "bean", c: "#c59673", c2: "#8a5a40", s: 8 },
  butter_beans: { k: "bean", c: "#efe2c2", s: 11 },
  brown_lentils: { k: "lentil", c: "#8a6a45", s: 3.6, n: 34 },
  red_lentils: { k: "lentil", c: "#e48a45", s: 3.4, n: 34 },
  yellow_split_peas: { k: "lentil", c: "#e7c24c", s: 4, n: 30 },
  edamame: { k: "bean", c: "#86b95b", s: 8 },
  tofu_firm: { k: "cube", c: "#f4ebd2", c2: "#e0b66d", s: 19 },
  tofu_smoked: { k: "cube", c: "#c99a5c", c2: "#8f6235", s: 18 },
  tempeh: { k: "tempeh", c: "#cfae74", s: 20 },
  seitan: { k: "chunk", c: "#9a6b45", s: 17 },
  feta: { k: "crumble", c: "#fbfaf2", s: 8 },
  mozzarella: { k: "crumble", c: "#fff6e0", s: 11 },
  hard_cheese: { k: "shred", c: "#f2db92", s: 9, n: 14 },
  onion: { k: "kernel", c: "#efe4d2", s: 5, n: 10 },
  red_onion: { k: "shred", c: "#9c4a7c", s: 9, n: 8 },
  leek: { k: "ring", c: "#d2e4a8", s: 10, n: 6 },
  spring_onion: { k: "ring", c: "#6aaa4f", s: 3.5, n: 14 },
  sweet_potato: { k: "cube", c: "#ea8a3f", s: 16 },
  potato: { k: "cube", c: "#ecd497", c2: "#c99a52", s: 16 },
  butternut_squash: { k: "cube", c: "#f0a23e", s: 16 },
  carrot: { k: "coin", c: "#ee7f2d", s: 9 },
  broccoli: { k: "floret", c: "#3f7d3a", s: 15 },
  cauliflower: { k: "floret", c: "#f1ead2", s: 15 },
  zucchini: { k: "ring2", c: "#5b8d39", c2: "#e8efbf", s: 12 },
  eggplant: { k: "ring2", c: "#4a2a50", c2: "#efe2bf", s: 13 },
  red_pepper: { k: "strip", c: "#d8392a", s: 16 },
  green_pepper: { k: "strip", c: "#5d9b36", s: 16 },
  roasted_peppers: { k: "strip", c: "#b5321f", s: 18 },
  tomato: { k: "wedge", c: "#da422e", s: 13 },
  cherry_tomatoes: { k: "half", c: "#e2462f", s: 9 },
  spinach: { k: "leaf", c: "#3e7d36", s: 15 },
  kale: { k: "leaf", c: "#2f6b3c", c2: "#4f8f55", s: 16 },
  chard: { k: "leaf", c: "#4c8a3c", c2: "#c2364a", s: 16 },
  arugula: { k: "leaf", c: "#5c9a3d", s: 11, n: 12 },
  romaine: { k: "leaf", c: "#8cc063", c2: "#d9ecb6", s: 17 },
  bok_choy: { k: "leaf", c: "#78b05a", c2: "#e9f2d9", s: 16 },
  cabbage: { k: "shred", c: "#c7dd9d", s: 12, n: 16 },
  red_cabbage: { k: "shred", c: "#7b3a7d", s: 12, n: 16 },
  mushrooms: { k: "mushroom", c: "#caa983", s: 12 },
  green_beans: { k: "stick", c: "#4e9a39", s: 18 },
  peas: { k: "pea", c: "#7cbf4a", s: 4.6, n: 22 },
  corn: { k: "kernel", c: "#f3c94a", s: 4.5, n: 22 },
  asparagus: { k: "spear", c: "#6aa84f", s: 22 },
  artichoke: { k: "artichoke", c: "#a9b96b", s: 13 },
  brussels_sprouts: { k: "sprout", c: "#79a94a", s: 11 },
  cucumber: { k: "ring2", c: "#3f7d3a", c2: "#dcebbb", s: 12 },
  radish: { k: "ring2", c: "#d8467a", c2: "#fdf3f5", s: 8.5 },
  fennel: { k: "shaving", c: "#e2ecca", s: 14 },
  avocado: { k: "avocado", c: "#b9d36d", c2: "#3e6b2e", s: 16 },
  olives: { k: "olive", c: "#3b3a2a", s: 6 },
  banana: { k: "coin", c: "#f4e4a6", s: 9 },
  apple: { k: "slice", c: "#f1e6bf", c2: "#c43a32", s: 13 },
  peach: { k: "slice", c: "#f7b469", c2: "#e0703b", s: 13 },
  mixed_berries: { k: "berry", c: "#4a3a8c", c2: "#b32747", s: 5.5, n: 16 },
  strawberries: { k: "strawberry", c: "#e0393e", s: 9 },
  dates: { k: "bean", c: "#6b3b1f", s: 7 },
  dried_apricots: { k: "coin", c: "#ef9f3a", s: 7 },
  almonds: { k: "almond", c: "#b9814a", s: 6, n: 10 },
  walnuts: { k: "walnut", c: "#a5753f", s: 7, n: 8 },
  hazelnuts: { k: "pea", c: "#9b6a3a", s: 4.6, n: 12 },
  cashews: { k: "almond", c: "#efd9ad", s: 6, n: 10 },
  peanuts: { k: "pea", c: "#d6a766", s: 3.6, n: 16 },
  sunflower_seeds: { k: "seed", c: "#a9a690", s: 2.2, n: 30 },
  pumpkin_seeds: { k: "seed", c: "#5f8a45", s: 2.8, n: 24 },
  sesame_seeds: { k: "seed", c: "#f4ecd6", s: 1.4, n: 50 },
  chia: { k: "seed", c: "#3a3a3a", s: 1.1, n: 40 },
  flaxseed: { k: "seed", c: "#7a5232", s: 1.4, n: 36 },
  coconut_flakes: { k: "flake", c: "#fbf8ef", s: 5, n: 12 },
  pine_nuts: { k: "seed", c: "#f1dfae", s: 2.6, n: 18 },
  parsley: { k: "herb", c: "#3f8f3c", s: 3.6, n: 16 },
  cilantro: { k: "herb", c: "#4c9a3e", s: 3.6, n: 16 },
  mint: { k: "herb", c: "#3c9a5a", s: 4.2, n: 12 },
  dill: { k: "herb", c: "#5f9a3a", s: 3, n: 16 },
  chives: { k: "ring", c: "#3f8f3c", s: 2.2, n: 22 },
  basil: { k: "herb", c: "#2f8a3a", s: 6.5, n: 8 },
  pasta: { k: "penne", c: "#f0d27a", s: 14, n: 16 },
  orzo: { k: "orzo", c: "#f0d27a", s: 4.5, n: 40 },
  gnocchi: { k: "gnocchi", c: "#f1d9a0", s: 11, n: 14 },
};

const GRAIN_BASE: Record<string, string> = {
  white_rice: "#f8f4ea", short_rice: "#f6efdc", brown_rice: "#dcc69d", quinoa: "#ead9aa", millet: "#f0dc8c",
  couscous: "#edd492", bulgur: "#c9a466", polenta: "#f2cf5b", oats: "#e8d6ad",
};
const NOODLES: Record<string, string> = { spaghetti: "#f0d27a", rice_noodles: "#f5f1e6", soba: "#8b7458" };

// ─── Base (sauce / broth / dressing) colour from the actual ingredients ────
function baseColor(r: Recipe): { c: string; kind: "sauce" | "broth" | "cream" | "dressing" | "none" } {
  const has = (id: string) => r.ingredients.some((i) => i.id === id);
  const q = (id: string) => r.ingredients.find((i) => i.id === id)?.qty ?? 0;
  if (has("passata") || has("canned_tomatoes")) {
    if (has("coconut_milk")) return { c: "#d9672f", kind: "sauce" };
    if (has("peanut_butter")) return { c: "#b9572f", kind: "sauce" };
    return { c: has("berbere") ? "#a9402a" : "#c8412b", kind: "sauce" };
  }
  if (has("coconut_milk")) return { c: has("turmeric") || has("curry_powder") ? "#e9ad3c" : "#efe1c2", kind: "sauce" };
  if (has("pumpkin_puree")) return { c: "#e98a2e", kind: "cream" };
  if (has("gochujang") || has("harissa")) return { c: "#b8352b", kind: "dressing" };
  if (has("tomato_paste") && has("maple_syrup")) return { c: "#7c3021", kind: "dressing" };
  if (has("peanut_butter")) return { c: "#c98d4c", kind: "dressing" };
  if (has("tahini")) return { c: "#ead9b3", kind: "dressing" };
  if (has("miso")) return { c: "#d4ae72", kind: "dressing" };
  if (q("basil") >= 10 && has("sunflower_seeds")) return { c: "#5f9437", kind: "dressing" };
  if (has("soy_sauce")) return { c: "#6b3d22", kind: "dressing" };
  if (has("soy_yogurt") || has("coconut_yogurt")) return { c: "#f6f1e6", kind: "dressing" };
  if (has("veg_stock")) return { c: "#e6c37f", kind: "broth" };
  return { c: "#e9d9a6", kind: "none" };
}

// ─── Piece drawing (centred at x,y) ────────────────────────────────────────
function piece(v: Vis, x: number, y: number, rot: number, rng: Rng, scale = 1): string {
  const s = v.s * scale * (0.85 + rng() * 0.3);
  const t = `translate(${f1(x)} ${f1(y)}) rotate(${Math.round(rot)})`;
  const st = dark(v.c, 0.28);
  switch (v.k) {
    case "cube": {
      const top = v.c2 ?? light(v.c, 0.2);
      return `<g transform="${t}"><rect x="${f1(-s / 2)}" y="${f1(-s / 2)}" width="${f1(s)}" height="${f1(s)}" rx="${f1(s * 0.18)}" fill="${v.c}" stroke="${st}" stroke-width="1"/><path d="M${f1(-s / 2 + 2)} ${f1(s / 2 - 3)} L${f1(s / 2 - 3)} ${f1(s / 2 - 3)} L${f1(s / 2 - 3)} ${f1(-s / 2 + 2)}" stroke="${top}" stroke-width="${f1(s * 0.18)}" fill="none" stroke-linecap="round" opacity=".75"/></g>`;
    }
    case "bean":
      return `<g transform="${t}"><ellipse rx="${f1(s)}" ry="${f1(s * 0.62)}" fill="${v.c}" stroke="${st}" stroke-width=".8"/><ellipse cx="${f1(-s * 0.3)}" cy="${f1(-s * 0.2)}" rx="${f1(s * 0.35)}" ry="${f1(s * 0.15)}" fill="#fff" opacity=".35"/>${v.c2 ? `<circle cx="${f1(s * 0.3)}" cy="${f1(s * 0.1)}" r="${f1(s * 0.16)}" fill="${v.c2}"/>` : ""}</g>`;
    case "pea":
      return `<g transform="${t}"><circle r="${f1(s)}" fill="${v.c}" stroke="${st}" stroke-width=".8"/><circle cx="${f1(-s * 0.3)}" cy="${f1(-s * 0.3)}" r="${f1(s * 0.3)}" fill="#fff" opacity=".35"/></g>`;
    case "lentil":
      return `<ellipse transform="${t}" rx="${f1(s)}" ry="${f1(s * 0.75)}" fill="${v.c}" stroke="${st}" stroke-width=".5"/>`;
    case "tempeh": {
      let d = "";
      for (let i = 0; i < 6; i++) d += `<circle cx="${f1((rng() - 0.5) * s * 0.9)}" cy="${f1((rng() - 0.5) * s * 0.5)}" r="1.4" fill="${dark(v.c, 0.2)}"/>`;
      return `<g transform="${t}"><rect x="${f1(-s / 2)}" y="${f1(-s * 0.3)}" width="${f1(s)}" height="${f1(s * 0.6)}" rx="3" fill="${v.c}" stroke="${st}"/>${d}</g>`;
    }
    case "chunk":
      return `<path transform="${t}" d="M${f1(-s / 2)} 0 Q${f1(-s / 3)} ${f1(-s / 2)} ${f1(s / 4)} ${f1(-s / 2.4)} Q${f1(s / 1.8)} ${f1(-s / 6)} ${f1(s / 2.2)} ${f1(s / 3)} Q0 ${f1(s / 1.9)} ${f1(-s / 2)} 0Z" fill="${v.c}" stroke="${st}"/>`;
    case "crumble":
      return `<path transform="${t}" d="M${f1(-s / 2)} ${f1(-s / 3)} L${f1(s / 3)} ${f1(-s / 2)} L${f1(s / 2)} ${f1(s / 4)} L${f1(-s / 5)} ${f1(s / 2)}Z" fill="${v.c}" stroke="#d9d4c3" stroke-width=".8"/>`;
    case "shred":
      return `<path transform="${t}" d="M${f1(-s / 2)} 0 Q0 ${f1(-s / 4)} ${f1(s / 2)} 0" stroke="${v.c}" stroke-width="${f1(Math.max(2, s / 5))}" fill="none" stroke-linecap="round"/>`;
    case "ring":
      return `<g transform="${t}"><circle r="${f1(s)}" fill="none" stroke="${v.c}" stroke-width="${f1(Math.max(1.4, s / 4))}"/>${s > 6 ? `<circle r="${f1(s * 0.6)}" fill="none" stroke="${light(v.c, 0.2)}" stroke-width="${f1(s / 6)}"/>` : ""}</g>`;
    case "coin":
      return `<g transform="${t}"><circle r="${f1(s)}" fill="${v.c}" stroke="${st}" stroke-width=".8"/><circle r="${f1(s * 0.55)}" fill="none" stroke="${light(v.c, 0.3)}" stroke-width="1.2"/></g>`;
    case "ring2":
      return `<g transform="${t}"><circle r="${f1(s)}" fill="${v.c}"/><circle r="${f1(s * 0.8)}" fill="${v.c2}"/>${[0, 1, 2, 3, 4].map((i) => `<circle cx="${f1(Math.cos(i * 1.256) * s * 0.35)}" cy="${f1(Math.sin(i * 1.256) * s * 0.35)}" r="${f1(s * 0.07)}" fill="${dark(v.c2!, 0.25)}"/>`).join("")}</g>`;
    case "floret": {
      let d = `<path d="M0 ${f1(s * 0.2)} L${f1(-s * 0.12)} ${f1(s * 0.7)} L${f1(s * 0.12)} ${f1(s * 0.7)}Z" fill="${v.k === "floret" && v.c === "#f1ead2" ? "#e3dcc2" : "#8fb86a"}"/>`;
      for (let i = 0; i < 5; i++) {
        const a = (i / 5) * Math.PI * 2;
        d += `<circle cx="${f1(Math.cos(a) * s * 0.28)}" cy="${f1(Math.sin(a) * s * 0.22 - s * 0.1)}" r="${f1(s * 0.3)}" fill="${i % 2 ? v.c : light(v.c, 0.12)}" stroke="${st}" stroke-width=".6"/>`;
      }
      return `<g transform="${t}">${d}</g>`;
    }
    case "strip":
      return `<path transform="${t}" d="M${f1(-s / 2)} 0 Q0 ${f1(-s * 0.35)} ${f1(s / 2)} 0" stroke="${v.c}" stroke-width="${f1(s * 0.32)}" fill="none" stroke-linecap="round"/>`;
    case "wedge":
      return `<g transform="${t}"><path d="M0 0 L${f1(s)} 0 A${f1(s)} ${f1(s)} 0 0 1 ${f1(s * Math.cos(1.2))} ${f1(s * Math.sin(1.2))}Z" fill="${v.c}" stroke="${st}"/><path d="M${f1(s * 0.3)} ${f1(s * 0.1)} L${f1(s * 0.7)} ${f1(s * 0.3)}" stroke="#f6c9a8" stroke-width="2"/></g>`;
    case "half":
      return `<g transform="${t}"><circle r="${f1(s)}" fill="${v.c}" stroke="${st}" stroke-width=".8"/><circle r="${f1(s * 0.62)}" fill="${light(v.c, 0.25)}"/>${[0, 1, 2].map((i) => `<ellipse cx="${f1(Math.cos(i * 2.1) * s * 0.33)}" cy="${f1(Math.sin(i * 2.1) * s * 0.33)}" rx="${f1(s * 0.15)}" ry="${f1(s * 0.1)}" fill="#f8e3a0"/>`).join("")}</g>`;
    case "leaf":
      return `<g transform="${t}"><path d="M${f1(-s)} 0 Q${f1(-s * 0.2)} ${f1(-s * 0.62)} ${f1(s)} 0 Q${f1(-s * 0.2)} ${f1(s * 0.62)} ${f1(-s)} 0Z" fill="${v.c}" stroke="${st}" stroke-width=".8"/><path d="M${f1(-s)} 0 L${f1(s * 0.8)} 0" stroke="${v.c2 ?? light(v.c, 0.3)}" stroke-width="${f1(v.c2 ? 2 : 1.2)}"/></g>`;
    case "mushroom":
      return `<g transform="${t}"><path d="M${f1(-s)} ${f1(s * 0.1)} Q${f1(-s)} ${f1(-s * 0.8)} 0 ${f1(-s * 0.8)} Q${f1(s)} ${f1(-s * 0.8)} ${f1(s)} ${f1(s * 0.1)}Z" fill="${v.c}" stroke="${st}"/><rect x="${f1(-s * 0.28)}" y="${f1(s * 0.05)}" width="${f1(s * 0.56)}" height="${f1(s * 0.7)}" rx="2" fill="${light(v.c, 0.4)}" stroke="${st}" stroke-width=".8"/></g>`;
    case "stick":
      return `<path transform="${t}" d="M${f1(-s / 2)} 0 L${f1(s / 2)} 0" stroke="${v.c}" stroke-width="${f1(s * 0.2)}" stroke-linecap="round"/>`;
    case "kernel":
      return `<rect transform="${t}" x="${f1(-s / 2)}" y="${f1(-s / 2)}" width="${f1(s)}" height="${f1(s)}" rx="${f1(s * 0.35)}" fill="${v.c}" stroke="${st}" stroke-width=".5"/>`;
    case "spear":
      return `<g transform="${t}"><path d="M${f1(-s / 2)} 0 L${f1(s / 2 - 4)} 0" stroke="${v.c}" stroke-width="5" stroke-linecap="round"/><ellipse cx="${f1(s / 2 - 2)}" rx="5" ry="3.6" fill="${dark(v.c, 0.15)}"/></g>`;
    case "artichoke":
      return `<g transform="${t}"><path d="M0 ${f1(-s)} Q${f1(s)} ${f1(-s * 0.2)} 0 ${f1(s)} Q${f1(-s)} ${f1(-s * 0.2)} 0 ${f1(-s)}Z" fill="${v.c}" stroke="${st}"/><path d="M0 ${f1(-s * 0.6)} L0 ${f1(s * 0.8)} M${f1(-s * 0.4)} ${f1(-s * 0.1)} Q0 ${f1(s * 0.2)} ${f1(s * 0.4)} ${f1(-s * 0.1)}" stroke="${light(v.c, 0.35)}" stroke-width="1.4" fill="none"/></g>`;
    case "sprout":
      return `<g transform="${t}"><circle r="${f1(s)}" fill="${v.c}" stroke="${st}"/><path d="M${f1(-s * 0.7)} 0 Q0 ${f1(-s * 0.6)} ${f1(s * 0.7)} 0 M${f1(-s * 0.5)} ${f1(s * 0.3)} Q0 ${f1(-s * 0.1)} ${f1(s * 0.5)} ${f1(s * 0.3)}" stroke="${light(v.c, 0.45)}" stroke-width="1.4" fill="none"/></g>`;
    case "olive":
      return `<g transform="${t}"><ellipse rx="${f1(s)}" ry="${f1(s * 0.75)}" fill="${v.c}"/><ellipse rx="${f1(s * 0.35)}" ry="${f1(s * 0.25)}" fill="${light(v.c, 0.2)}"/></g>`;
    case "slice":
      return `<path transform="${t}" d="M${f1(-s)} 0 A${f1(s)} ${f1(s * 0.6)} 0 0 1 ${f1(s)} 0 Q0 ${f1(-s * 0.2)} ${f1(-s)} 0Z" fill="${v.c}" stroke="${v.c2}" stroke-width="2.2"/>`;
    case "berry": {
      const col = rng() < 0.5 ? v.c : v.c2!;
      return `<g transform="${t}"><circle r="${f1(s)}" fill="${col}"/><circle cx="${f1(-s * 0.3)}" cy="${f1(-s * 0.3)}" r="${f1(s * 0.28)}" fill="#fff" opacity=".35"/></g>`;
    }
    case "strawberry":
      return `<g transform="${t}"><path d="M0 ${f1(s)} Q${f1(-s)} ${f1(s * 0.1)} ${f1(-s * 0.7)} ${f1(-s * 0.6)} L${f1(s * 0.7)} ${f1(-s * 0.6)} Q${f1(s)} ${f1(s * 0.1)} 0 ${f1(s)}Z" fill="${v.c}"/><path d="M${f1(-s * 0.7)} ${f1(-s * 0.6)} L${f1(s * 0.7)} ${f1(-s * 0.6)}" stroke="#4f9a3a" stroke-width="3" stroke-linecap="round"/><circle cx="${f1(-s * 0.2)}" cy="0" r="1" fill="#f6e3a3"/><circle cx="${f1(s * 0.25)}" cy="${f1(s * 0.2)}" r="1" fill="#f6e3a3"/></g>`;
    case "almond":
      return `<path transform="${t}" d="M${f1(-s)} 0 Q0 ${f1(-s * 0.9)} ${f1(s)} 0 Q0 ${f1(s * 0.6)} ${f1(-s)} 0Z" fill="${v.c}" stroke="${st}" stroke-width=".7"/>`;
    case "walnut":
      return `<g transform="${t}"><ellipse rx="${f1(s)}" ry="${f1(s * 0.75)}" fill="${v.c}" stroke="${st}" stroke-width=".7"/><path d="M${f1(-s * 0.6)} 0 Q${f1(-s * 0.3)} ${f1(-s * 0.4)} 0 0 T${f1(s * 0.6)} 0" stroke="${dark(v.c, 0.3)}" fill="none" stroke-width="1"/></g>`;
    case "seed":
      return `<ellipse transform="${t}" rx="${f1(s)}" ry="${f1(s * 0.55)}" fill="${v.c}"/>`;
    case "flake":
      return `<path transform="${t}" d="M${f1(-s)} 0 Q0 ${f1(-s * 0.4)} ${f1(s)} 0 Q0 ${f1(s * 0.15)} ${f1(-s)} 0Z" fill="${v.c}" stroke="#e6dfcc" stroke-width=".6"/>`;
    case "herb":
      return `<path transform="${t}" d="M${f1(-s)} 0 Q0 ${f1(-s * 0.7)} ${f1(s)} 0 Q0 ${f1(s * 0.7)} ${f1(-s)} 0Z" fill="${v.c}"/>`;
    case "avocado":
      return `<path transform="${t}" d="M${f1(-s)} 0 Q0 ${f1(-s * 0.9)} ${f1(s)} 0 Q0 ${f1(-s * 0.3)} ${f1(-s)} 0Z" fill="${v.c}" stroke="${v.c2}" stroke-width="2"/>`;
    case "penne":
      return `<g transform="${t}"><path d="M${f1(-s / 2)} ${f1(-s * 0.18)} L${f1(s / 2 - 3)} ${f1(-s * 0.18)} L${f1(s / 2)} ${f1(s * 0.18)} L${f1(-s / 2 + 3)} ${f1(s * 0.18)}Z" fill="${v.c}" stroke="${dark(v.c, 0.2)}" stroke-width=".8"/><path d="M${f1(-s / 4)} ${f1(-s * 0.18)} L${f1(-s / 4 + 2)} ${f1(s * 0.18)} M${f1(s / 8)} ${f1(-s * 0.18)} L${f1(s / 8 + 2)} ${f1(s * 0.18)}" stroke="${dark(v.c, 0.15)}" stroke-width=".7"/></g>`;
    case "gnocchi":
      return `<g transform="${t}"><ellipse rx="${f1(s)}" ry="${f1(s * 0.65)}" fill="${v.c}" stroke="${dark(v.c, 0.3)}" stroke-width=".8"/><path d="M${f1(-s * 0.5)} ${f1(-s * 0.4)} L${f1(-s * 0.5)} ${f1(s * 0.4)} M0 ${f1(-s * 0.5)} L0 ${f1(s * 0.5)} M${f1(s * 0.5)} ${f1(-s * 0.4)} L${f1(s * 0.5)} ${f1(s * 0.4)}" stroke="${dark(v.c, 0.2)}" stroke-width=".9"/><ellipse cx="${f1(s * 0.3)}" cy="${f1(-s * 0.2)}" rx="${f1(s * 0.4)}" ry="${f1(s * 0.2)}" fill="#c98a3a" opacity=".35"/></g>`;
    case "orzo":
      return `<ellipse transform="${t}" rx="${f1(s)}" ry="${f1(s * 0.45)}" fill="${v.c}" stroke="${dark(v.c, 0.2)}" stroke-width=".5"/>`;
    case "shaving":
      return `<path transform="${t}" d="M${f1(-s)} ${f1(s * 0.2)} Q0 ${f1(-s * 0.9)} ${f1(s)} ${f1(s * 0.2)}" stroke="${v.c}" stroke-width="${f1(s * 0.28)}" fill="none" stroke-linecap="round"/>`;
  }
}

// ─── Areas and scattering ──────────────────────────────────────────────────
type Area =
  | { t: "circle"; cx: number; cy: number; r: number }
  | { t: "ellipse"; cx: number; cy: number; rx: number; ry: number }
  | { t: "rect"; x: number; y: number; w: number; h: number }
  | { t: "sector"; cx: number; cy: number; r: number; a0: number; a1: number };

function inside(a: Area, x: number, y: number, pad: number): boolean {
  switch (a.t) {
    case "circle":
      return Math.hypot(x - a.cx, y - a.cy) <= a.r - pad;
    case "ellipse":
      return ((x - a.cx) / (a.rx - pad)) ** 2 + ((y - a.cy) / (a.ry - pad)) ** 2 <= 1;
    case "rect":
      return x >= a.x + pad && x <= a.x + a.w - pad && y >= a.y + pad && y <= a.y + a.h - pad;
    case "sector": {
      const d = Math.hypot(x - a.cx, y - a.cy);
      let ang = Math.atan2(y - a.cy, x - a.cx);
      while (ang < a.a0) ang += Math.PI * 2;
      return d <= a.r - pad && d >= pad * 0.6 && ang <= a.a1;
    }
  }
}
function bbox(a: Area) {
  switch (a.t) {
    case "circle": return [a.cx - a.r, a.cy - a.r, a.r * 2, a.r * 2];
    case "sector": return [a.cx - a.r, a.cy - a.r, a.r * 2, a.r * 2];
    case "ellipse": return [a.cx - a.rx, a.cy - a.ry, a.rx * 2, a.ry * 2];
    case "rect": return [a.x, a.y, a.w, a.h];
  }
}

class Scatter {
  placed: { x: number; y: number; r: number }[] = [];
  constructor(private rng: Rng) {}
  fill(a: Area, v: Vis, count: number, scale0 = 1, overlap = 0.5): string {
    // Pieces are drawn generously so the dish reads as full and appetising.
    const scale = scale0 * 1.5;
    count = Math.round(count * 1.35);
    const [bx, by, bw, bh] = bbox(a);
    let out = "";
    let made = 0;
    const rad = v.s * scale * (v.k === "spear" || v.k === "stick" || v.k === "strip" ? 0.5 : 0.85);
    for (let tries = 0; tries < count * 60 && made < count; tries++) {
      const x = bx + this.rng() * bw, y = by + this.rng() * bh;
      if (!inside(a, x, y, rad * 0.8)) continue;
      const limit = tries > count * 30 ? overlap * 0.6 : overlap;
      if (this.placed.some((p) => Math.hypot(p.x - x, p.y - y) < (p.r + rad) * limit)) continue;
      this.placed.push({ x, y, r: rad });
      out += piece(v, x, y, this.rng() * 360, this.rng, scale);
      made++;
    }
    return out;
  }
}

function textureDots(a: Area, color: string, n: number, rng: Rng, rx = 2.6, ry = 1.4): string {
  const [bx, by, bw, bh] = bbox(a);
  let out = "";
  for (let i = 0, made = 0; i < n * 8 && made < n; i++) {
    const x = bx + rng() * bw, y = by + rng() * bh;
    if (!inside(a, x, y, 3)) continue;
    out += `<ellipse cx="${f1(x)}" cy="${f1(y)}" rx="${rx}" ry="${ry}" transform="rotate(${Math.round(rng() * 180)} ${f1(x)} ${f1(y)})" fill="${color}"/>`;
    made++;
  }
  return out;
}

function noodles(a: Area, color: string, rng: Rng, n = 14): string {
  const [bx, by, bw, bh] = bbox(a);
  let out = "";
  for (let i = 0; i < n; i++) {
    const x0 = bx + bw * 0.15 + rng() * bw * 0.25, y0 = by + bh * 0.2 + rng() * bh * 0.6;
    const len = bw * (0.45 + rng() * 0.3);
    let d = `M${f1(x0)} ${f1(y0)}`;
    const amp = 6 + rng() * 8;
    for (let k = 1; k <= 4; k++) d += ` q${f1(len / 8)} ${f1((k % 2 ? -1 : 1) * amp)} ${f1(len / 4)} 0`;
    out += `<path d="${d}" stroke="${dark(color, 0.18)}" stroke-width="5.6" fill="none" stroke-linecap="round"/><path d="${d}" stroke="${color}" stroke-width="4" fill="none" stroke-linecap="round"/>`;
  }
  const clip = a.t === "circle" ? `<clipPath id="nc"><circle cx="${a.cx}" cy="${a.cy}" r="${a.r - 4}"/></clipPath>` : a.t === "ellipse" ? `<clipPath id="nc"><ellipse cx="${a.cx}" cy="${a.cy}" rx="${a.rx - 4}" ry="${a.ry - 4}"/></clipPath>` : `<clipPath id="nc"><rect x="${bx + 4}" y="${by + 4}" width="${bw - 8}" height="${bh - 8}" rx="12"/></clipPath>`;
  return `<defs>${clip}</defs><g clip-path="url(#nc)">${out}</g>`;
}

function drizzle(cx: number, cy: number, w: number, color: string, rng: Rng): string {
  let d = `M${f1(cx - w / 2)} ${f1(cy - 10 + rng() * 20)}`;
  for (let i = 0; i < 5; i++) d += ` Q${f1(cx - w / 2 + (i + 0.5) * (w / 5))} ${f1(cy + (i % 2 ? 30 : -30))} ${f1(cx - w / 2 + (i + 1) * (w / 5))} ${f1(cy - 8 + rng() * 16)}`;
  return `<path d="${d}" stroke="${dark(color, 0.1)}" stroke-width="5" fill="none" stroke-linecap="round" opacity=".85"/>`;
}

// ─── Vessels ───────────────────────────────────────────────────────────────
const SHADOW = `<filter id="sh" x="-20%" y="-20%" width="140%" height="150%"><feDropShadow dx="0" dy="8" stdDeviation="9" flood-color="#3a2f22" flood-opacity=".18"/></filter>`;
function bowl(cx: number, cy: number, r: number, rim: string, inner: string) {
  return `<circle cx="${cx}" cy="${cy}" r="${r}" fill="${rim}" filter="url(#sh)"/><circle cx="${cx}" cy="${cy}" r="${r - 12}" fill="${inner}"/><circle cx="${cx}" cy="${cy}" r="${r - 12}" fill="none" stroke="#000" stroke-opacity=".06" stroke-width="6"/>`;
}
function plate(cx: number, cy: number, r: number, color = "#fbf8f1") {
  return `<circle cx="${cx}" cy="${cy}" r="${r}" fill="${color}" filter="url(#sh)"/><circle cx="${cx}" cy="${cy}" r="${r * 0.78}" fill="none" stroke="#000" stroke-opacity=".05" stroke-width="3"/>`;
}
function skillet(cx: number, cy: number, r: number, inner: string) {
  return `<rect x="${cx + r - 6}" y="${cy - 9}" width="${r * 0.95}" height="18" rx="9" fill="#2b2b2e" filter="url(#sh)"/><circle cx="${cx}" cy="${cy}" r="${r}" fill="#38383c" filter="url(#sh)"/><circle cx="${cx}" cy="${cy}" r="${r - 10}" fill="${inner}"/><circle cx="${cx}" cy="${cy}" r="${r - 10}" fill="none" stroke="#000" stroke-opacity=".12" stroke-width="5"/>`;
}
function paella(cx: number, cy: number, rx: number, ry: number, inner: string) {
  return `<ellipse cx="${cx - rx - 8}" cy="${cy}" rx="16" ry="10" fill="none" stroke="#4a4a4f" stroke-width="6"/><ellipse cx="${cx + rx + 8}" cy="${cy}" rx="16" ry="10" fill="none" stroke="#4a4a4f" stroke-width="6"/><ellipse cx="${cx}" cy="${cy}" rx="${rx}" ry="${ry}" fill="#4a4a4f" filter="url(#sh)"/><ellipse cx="${cx}" cy="${cy}" rx="${rx - 9}" ry="${ry - 9}" fill="${inner}"/>`;
}
function tray(x: number, y: number, w: number, h: number, inner: string, frame = "#8a8f96") {
  return `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="16" fill="${frame}" filter="url(#sh)"/><rect x="${x + 10}" y="${y + 10}" width="${w - 20}" height="${h - 20}" rx="10" fill="${inner}"/>`;
}
function board(x: number, y: number, w: number, h: number) {
  return `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="22" fill="#c99a62" filter="url(#sh)"/><path d="M${x + 20} ${y + h * 0.3} h${w - 40} M${x + 30} ${y + h * 0.62} h${w - 70}" stroke="#b5874f" stroke-width="2" opacity=".6"/>`;
}

function lemonWedge(x: number, y: number, lime: boolean) {
  const c = lime ? "#8cc152" : "#f6d44c";
  const p = lime ? "#d9eeb0" : "#fbeea0";
  return `<g transform="translate(${x} ${y}) rotate(-20)"><path d="M-26 0 A26 26 0 0 1 26 0Z" fill="${c}"/><path d="M-21 -1 A21 21 0 0 1 21 -1Z" fill="${p}"/><path d="M0 -1 L0 -19 M0 -1 L-13 -14 M0 -1 L13 -14" stroke="${c}" stroke-width="1.6"/></g>`;
}
function herbSprig(x: number, y: number, color: string) {
  let leaves = "";
  for (let i = 0; i < 5; i++) leaves += `<path transform="translate(${i * 9} ${i % 2 ? -5 : 5}) rotate(${i % 2 ? -35 : 35})" d="M0 0 Q6 -6 14 0 Q6 6 0 0Z" fill="${color}"/>`;
  return `<g transform="translate(${x} ${y}) rotate(-25)"><path d="M-6 0 L46 0" stroke="${dark(color, 0.2)}" stroke-width="1.6"/>${leaves}</g>`;
}
function smallDish(x: number, y: number, color: string) {
  return `<circle cx="${x}" cy="${y}" r="34" fill="#fbf8f1" filter="url(#sh)"/><circle cx="${x}" cy="${y}" r="24" fill="${color}"/><ellipse cx="${x - 7}" cy="${y - 8}" rx="8" ry="4" fill="#fff" opacity=".3"/>`;
}

// ─── Composition ───────────────────────────────────────────────────────────
const BOWL_ARCH = new Set(["grain_bowl", "curry", "stew", "chili", "dal", "blended_soup", "brothy_soup", "quick_noodle_soup", "cold_soup", "risotto", "polenta_bowl", "porridge", "overnight_oats", "chia_pudding", "yogurt_bowl", "savory_porridge", "noodle_salad", "chopped_salad", "warm_salad"]);
const SKILLET_ARCH = new Set(["stir_fry", "hash", "bean_skillet", "couscous_skillet", "quick_noodles", "one_pot_orzo", "shakshuka", "frittata", "scramble", "chickpea_omelette"]);
const TRAY_ARCH = new Set(["tray_bake", "sheet_gnocchi", "baked_pasta", "stuffed_veg", "baked_oats", "granola", "crunch", "muffins"]);

const SKIP = new Set(["garlic", "ginger", "lemon", "lime", "salt", "black_pepper"]);
const STAPLE_AISLES = /^(salt|black_pepper|olive_oil|sesame_oil|veg_stock|water)$/;

interface Parts { protein: string[]; veg: string[]; greens: string[]; small: string[]; top: string[]; herbs: string[]; grain?: string; noodle?: string; pasta?: string }
const GREENS = new Set(["spinach", "kale", "chard", "arugula", "romaine", "bok_choy"]);
const PROTEINS = new Set(["chickpeas", "black_beans", "white_beans", "kidney_beans", "pinto_beans", "butter_beans", "brown_lentils", "red_lentils", "yellow_split_peas", "edamame", "tofu_firm", "tofu_smoked", "tempeh", "seitan", "feta", "mozzarella", "eggs"]);
const HERBS = new Set(["parsley", "cilantro", "mint", "dill", "chives", "basil", "spring_onion"]);
const TOPS = new Set(["sunflower_seeds", "pumpkin_seeds", "sesame_seeds", "chia", "flaxseed", "coconut_flakes", "pine_nuts", "almonds", "walnuts", "hazelnuts", "cashews", "peanuts", "hard_cheese", "olives"]);

function parts(r: Recipe): Parts {
  const p: Parts = { protein: [], veg: [], greens: [], small: [], top: [], herbs: [] };
  for (const i of r.ingredients) {
    const id = i.id;
    if (SKIP.has(id) || STAPLE_AISLES.test(id)) continue;
    if (GRAIN_BASE[id]) p.grain ??= id;
    else if (NOODLES[id]) p.noodle ??= id;
    else if (["pasta", "orzo", "gnocchi"].includes(id)) p.pasta ??= id;
    else if (PROTEINS.has(id)) p.protein.push(id);
    else if (GREENS.has(id)) p.greens.push(id);
    else if (HERBS.has(id)) p.herbs.push(id);
    else if (TOPS.has(id)) p.top.push(id);
    else if (VIS[id] && (VIS[id].n ?? 0) >= 14) p.small.push(id);
    else if (VIS[id]) p.veg.push(id);
  }
  return p;
}

const BG: Record<string, [string, string]> = {
  breakfast: ["#f6ead6", "#efdcbf"],
  snack: ["#f3e7dc", "#e9d6c4"],
  lunch: ["#e9eedf", "#dbe4cc"],
  dinner: ["#e4ebe4", "#d2ddd3"],
};

export function recipeSvg(r: Recipe): string {
  const rng = seeded(r.id);
  const sc = new Scatter(rng);
  const p = parts(r);
  const base = baseColor(r);
  const has = (id: string) => r.ingredients.some((i) => i.id === id);
  const [bg, bg2] = BG[r.mealTypes[0]] ?? BG.dinner;
  const a = r.archetype;
  let body = "";
  let side = "";
  const fillAll = (area: Area, ids: string[], count: (v: Vis) => number, scale = 1) =>
    ids.map((id) => (VIS[id] ? sc.fill(area, VIS[id], count(VIS[id]), scale) : "")).join("");
  const nBig = (v: Vis) => v.n ?? (v.s >= 15 ? 7 : 10);
  const nTop = (v: Vis) => Math.round((v.n ?? 8) * 0.8);
  const garnish = (area: Area) => fillAll(area, p.top, nTop, 0.9) + fillAll(area, p.herbs, (v) => v.n ?? 10, 0.9);

  const cx = 300, cy = 205;
  if (BOWL_ARCH.has(a)) {
    const R = 150;
    const area: Area = { t: "circle", cx, cy, r: R - 14 };
    const isSweet = ["porridge", "overnight_oats", "chia_pudding", "yogurt_bowl"].includes(a);
    const isSalad = ["chopped_salad", "warm_salad"].includes(a);
    let inner = base.kind === "none" ? "#f1e6cc" : base.c;
    if (a === "blended_soup") {
      const main = [...p.veg, ...p.protein].map((id) => VIS[id]?.c).filter(Boolean) as string[];
      inner = mix(main[0] ?? "#e9a23b", base.c, 0.3);
    }
    if (a === "cold_soup") inner = has("cucumber") && !has("tomato") ? "#9cc26a" : "#d6533a";
    if (isSweet) inner = has("cocoa") ? "#8a5a3c" : has("chia") ? "#efe6d6" : has("soy_yogurt") || has("coconut_yogurt") ? "#f7f3ea" : GRAIN_BASE.oats;
    if (a === "risotto") inner = "#f1e3b9";
    if (a === "polenta_bowl") inner = GRAIN_BASE.polenta;
    if (a === "savory_porridge") inner = "#e3cf9f";
    if (isSalad || a === "grain_bowl" || a === "noodle_salad") inner = "#f3ecdc";
    if (base.kind === "broth" || a === "brothy_soup" || a === "quick_noodle_soup") inner = mix(base.c, "#f2dca8", 0.4);
    body += bowl(cx, cy, R, isSweet ? "#e9eef2" : "#f7f2e8", inner);
    if (a === "grain_bowl") {
      const comps: { ids: string[]; grain?: string }[] = [];
      if (p.grain) comps.push({ ids: [], grain: p.grain });
      if (p.protein.length) comps.push({ ids: p.protein });
      for (const v of [...p.veg, ...p.small]) comps.push({ ids: [v] });
      if (p.greens.length) comps.push({ ids: p.greens });
      const n = comps.length;
      comps.forEach((c, i) => {
        const a0 = -Math.PI / 2 + (i / n) * Math.PI * 2, a1 = a0 + (Math.PI * 2) / n;
        const sec: Area = { t: "sector", cx, cy, r: R - 16, a0, a1 };
        if (c.grain) {
          body += `<path d="M${cx} ${cy} L${f1(cx + Math.cos(a0) * (R - 14))} ${f1(cy + Math.sin(a0) * (R - 14))} A${R - 14} ${R - 14} 0 0 1 ${f1(cx + Math.cos(a1) * (R - 14))} ${f1(cy + Math.sin(a1) * (R - 14))}Z" fill="${GRAIN_BASE[c.grain]}"/>`;
          body += textureDots(sec, dark(GRAIN_BASE[c.grain], 0.12), 90, rng);
        } else body += fillAll(sec, c.ids, (v) => Math.round((v.n ?? (v.s >= 15 ? 6 : 10)) * 0.8));
      });
      if (base.kind !== "none") body += drizzle(cx, cy, 170, base.c, rng);
      body += garnish({ t: "circle", cx, cy, r: 70 });
    } else if (a === "noodle_salad" || a === "quick_noodle_soup") {
      body += noodles(area, NOODLES[p.noodle ?? "rice_noodles"], rng, 16);
      body += fillAll(area, [...p.protein, ...p.veg, ...p.small, ...p.greens], (v) => Math.round(nBig(v) * 0.8));
      if (a === "noodle_salad" && base.kind !== "none") body += drizzle(cx, cy, 160, base.c, rng);
      body += garnish(area);
    } else if (isSweet) {
      const fruit = [...p.veg, ...p.small].filter((id) => VIS[id]);
      const arc: Area = { t: "sector", cx, cy, r: R - 18, a0: -Math.PI * 0.95, a1: -Math.PI * 0.05 };
      if (inner === GRAIN_BASE.oats) body += textureDots(area, dark(GRAIN_BASE.oats, 0.12), 120, rng, 4, 2.4);
      body += fillAll(arc, fruit, (v) => v.n ?? 8);
      body += fillAll({ t: "sector", cx, cy, r: R - 18, a0: Math.PI * 0.15, a1: Math.PI * 0.85 }, p.top, (v) => v.n ?? 10);
      if (has("peanut_butter") || has("sunflower_butter") || has("maple_syrup")) body += drizzle(cx, cy + 10, 150, has("maple_syrup") && !has("peanut_butter") ? "#b7742a" : "#c98d4c", rng);
    } else if (isSalad) {
      body += fillAll(area, p.greens, () => 12, 1.15);
      body += fillAll(area, [...p.protein, ...p.veg, ...p.small], (v) => Math.round(nBig(v) * 0.9));
      if (p.grain) body += textureDots({ t: "circle", cx, cy, r: 90 }, GRAIN_BASE[p.grain], 50, rng);
      body += garnish(area);
      if (base.kind !== "none") side += smallDish(520, 90, base.c);
    } else {
      if (a === "risotto" || a === "savory_porridge") body += textureDots(area, dark(inner, 0.1), 140, rng);
      if (a === "blended_soup" || a === "cold_soup") {
        body += `<path d="M${cx - 60} ${cy + 10} q30 -40 60 0 t60 0" stroke="${has("coconut_milk") || has("soy_yogurt") ? "#fbf6ea" : "#5f8a3a"}" stroke-width="5" fill="none" stroke-linecap="round" opacity=".8"/>`;
        body += fillAll({ t: "circle", cx, cy, r: 70 }, [...p.protein.slice(0, 1), ...p.small.slice(0, 1)], (v) => Math.round(nBig(v) * 0.6));
        body += garnish({ t: "circle", cx, cy, r: 80 });
      } else {
        body += fillAll(area, [...p.protein, ...p.veg, ...p.small], (v) => nBig(v));
        body += fillAll(area, p.greens, () => 6);
        if (p.pasta) body += fillAll(area, [p.pasta], (v) => v.n ?? 12);
        body += garnish(area);
      }
      if (p.grain && !["risotto", "polenta_bowl", "savory_porridge"].includes(a)) {
        side += `<circle cx="525" cy="95" r="58" fill="#fbf8f1" filter="url(#sh)"/><circle cx="525" cy="95" r="44" fill="${GRAIN_BASE[p.grain]}"/>${textureDots({ t: "circle", cx: 525, cy: 95, r: 44 }, dark(GRAIN_BASE[p.grain], 0.12), 70, rng)}`;
      }
      if (has("bread") || has("pita")) side += `<rect x="470" y="270" width="110" height="80" rx="18" fill="#d9a560" filter="url(#sh)" transform="rotate(12 525 310)"/><rect x="480" y="280" width="90" height="60" rx="12" fill="#efd6a2" transform="rotate(12 525 310)"/>`;
    }
  } else if (SKILLET_ARCH.has(a)) {
    const R = 140;
    const area: Area = { t: "circle", cx: cx - 20, cy, r: R - 14 };
    let inner = base.kind === "sauce" ? base.c : "#4a4a4f";
    if (a === "frittata" || a === "chickpea_omelette") inner = a === "frittata" ? "#f2cf63" : "#eec266";
    if (a === "couscous_skillet") inner = GRAIN_BASE.couscous;
    if (a === "one_pot_orzo") inner = base.kind === "sauce" ? base.c : "#f2e1b3";
    if (a === "shakshuka") inner = base.kind === "sauce" ? base.c : "#c8412b";
    if (a === "scramble") inner = "#57534f";
    body += skillet(cx - 20, cy, R, inner);
    if (a === "couscous_skillet") body += textureDots(area, dark(GRAIN_BASE.couscous, 0.14), 180, rng, 1.8, 1.3);
    if (a === "quick_noodles" || (a === "stir_fry" && p.noodle)) body += noodles(area, NOODLES[p.noodle ?? "rice_noodles"], rng, 16);
    if (a === "stir_fry" && p.grain) side += `<circle cx="540" cy="100" r="58" fill="#fbf8f1" filter="url(#sh)"/><circle cx="540" cy="100" r="44" fill="${GRAIN_BASE[p.grain]}"/>${textureDots({ t: "circle", cx: 540, cy: 100, r: 44 }, dark(GRAIN_BASE[p.grain], 0.12), 70, rng)}`;
    if (a === "scramble") {
      for (let i = 0; i < 14; i++) body += piece({ k: "chunk", c: "#f3d36a", s: 22 }, cx - 20 + (rng() - 0.5) * 190, cy + (rng() - 0.5) * 190, rng() * 360, rng);
    }
    if (a === "shakshuka") {
      for (const [ex, ey] of [[-60, -40], [40, -50], [-20, 50], [70, 40]]) {
        body += `<path d="M${cx - 20 + ex - 26} ${cy + ey} q6 -26 30 -24 q26 4 20 28 q-6 22 -30 18 q-24 -4 -20 -22z" fill="#fbf8ef"/><circle cx="${cx - 20 + ex}" cy="${cy + ey}" r="11" fill="#f2b632"/>`;
        sc.placed.push({ x: cx - 20 + ex, y: cy + ey, r: 26 });
      }
    }
    if (a === "one_pot_orzo") body += fillAll(area, ["orzo"], () => 50);
    body += fillAll(area, [...p.protein.filter((x) => x !== "eggs"), ...p.veg, ...p.small], (v) => Math.round(nBig(v) * 0.9));
    body += fillAll(area, p.greens, () => 6);
    if (a === "frittata") body += `<path d="M${cx - 20} ${cy} L${cx - 20 + R - 14} ${cy}" stroke="#c99a3a" stroke-width="2" opacity=".5"/><path d="M${cx - 20} ${cy} L${f1(cx - 20 + (R - 14) * Math.cos(1.2))} ${f1(cy + (R - 14) * Math.sin(1.2))}" stroke="#c99a3a" stroke-width="2" opacity=".5"/>`;
    if (base.kind === "dressing" && a !== "couscous_skillet") body += drizzle(cx - 20, cy, 150, base.c, rng);
    if (a === "couscous_skillet" && base.kind === "dressing") side += smallDish(540, 90, base.c);
    body += garnish(area);
    if (has("bread")) side += `<rect x="480" y="280" width="110" height="80" rx="18" fill="#d9a560" filter="url(#sh)" transform="rotate(12 535 320)"/><rect x="490" y="290" width="90" height="60" rx="12" fill="#efd6a2" transform="rotate(12 535 320)"/>`;
  } else if (TRAY_ARCH.has(a)) {
    const x = 90, y = 60, w = 430, h = 290;
    const area: Area = { t: "rect", x: x + 14, y: y + 14, w: w - 28, h: h - 28 };
    const dish = ["baked_pasta", "baked_oats"].includes(a);
    let inner = dish ? (a === "baked_oats" ? "#d9b27a" : base.kind === "sauce" ? light(base.c, 0.15) : "#e7b75a") : "#f3eee4";
    if (a === "granola" || a === "crunch") inner = "#efe7d6";
    body += dish ? tray(x, y, w, h, inner, a === "baked_oats" ? "#e9e2d6" : "#c9562e") : tray(x, y, w, h, inner);
    if (!dish) body += `<rect x="${x + 10}" y="${y + 10}" width="${w - 20}" height="${h - 20}" rx="10" fill="none" stroke="#e5ddcc" stroke-width="3" stroke-dasharray="1 9"/>`;
    if (a === "muffins") {
      body = tray(x, y, w, h, "#8a8f96", "#6f747b");
      const cols = 3, rows = 2;
      for (let i = 0; i < cols * rows; i++) {
        const mx = x + 80 + (i % cols) * 135, my = y + 80 + Math.floor(i / cols) * 130;
        body += `<circle cx="${mx}" cy="${my}" r="54" fill="#f6f1e6"/><circle cx="${mx}" cy="${my}" r="44" fill="#c98a4a"/><circle cx="${mx}" cy="${my}" r="44" fill="none" stroke="#a86d36" stroke-width="3"/>`;
        body += fillAll({ t: "circle", cx: mx, cy: my, r: 40 }, [...p.small, ...p.veg, ...p.top].slice(0, 2), () => 3, 0.8);
      }
    } else if (a === "stuffed_veg") {
      const shell = has("eggplant") ? "eggplant" : has("zucchini") ? "zucchini" : "red_pepper";
      const shellC = shell === "eggplant" ? "#4a2a50" : shell === "zucchini" ? "#5b8d39" : has("green_pepper") ? "#5d9b36" : "#d8392a";
      const filling = p.grain ? GRAIN_BASE[p.grain] : "#d9b27a";
      for (const [sx, sy] of [[200, 140], [400, 140], [200, 270], [400, 270]]) {
        body += `<ellipse cx="${sx}" cy="${sy}" rx="${shell === "red_pepper" ? 70 : 88}" ry="52" fill="${shellC}" stroke="${dark(shellC)}" stroke-width="2"/><ellipse cx="${sx}" cy="${sy}" rx="${shell === "red_pepper" ? 56 : 74}" ry="40" fill="${filling}"/>`;
        body += textureDots({ t: "ellipse", cx: sx, cy: sy, rx: 60, ry: 34 }, dark(filling, 0.15), 30, rng);
        body += fillAll({ t: "ellipse", cx: sx, cy: sy, rx: 58, ry: 34 }, [...p.protein.slice(0, 1), ...p.veg.filter((v) => v !== shell && v !== "red_pepper" && v !== "green_pepper").slice(0, 1), ...p.small.slice(0, 1)], () => 3, 0.8);
        if (shell === "red_pepper") body += `<path d="M${sx - 70} ${sy} q-10 -6 -18 -2" stroke="#4f9a3a" stroke-width="6" stroke-linecap="round"/>`;
      }
      body += garnish(area);
    } else if (a === "baked_pasta") {
      body += fillAll(area, ["pasta"], () => 40, 1.1);
      body += fillAll(area, [...p.protein, ...p.veg, ...p.small], (v) => Math.round(nBig(v) * 0.8));
      if (has("mozzarella") || has("nutritional_yeast")) for (let i = 0; i < 9; i++) body += `<ellipse cx="${f1(x + 60 + rng() * (w - 120))}" cy="${f1(y + 50 + rng() * (h - 100))}" rx="${f1(18 + rng() * 14)}" ry="${f1(12 + rng() * 8)}" fill="${has("mozzarella") ? "#fff4d6" : "#f0d27a"}" opacity=".9"/>`;
      body += garnish(area);
    } else if (a === "baked_oats") {
      body += textureDots(area, "#b98a50", 160, rng, 4, 2.4);
      body += `<path d="M${x + w / 2} ${y + 12} V${y + h - 12} M${x + 12} ${y + h / 2} H${x + w - 12}" stroke="#b98a50" stroke-width="3" opacity=".6"/>`;
      body += fillAll(area, [...p.small, ...p.veg, ...p.top], (v) => v.n ? Math.round(v.n * 0.7) : 8);
    } else if (a === "crunch") {
      body += fillAll(area, [...p.protein, ...p.top, ...p.small, ...p.veg], (v) => (v.n ?? 10) * 3, 1.2);
    } else if (a === "granola") {
      for (let i = 0; i < 26; i++) body += piece({ k: "chunk", c: "#c99a5a", s: 26 }, x + 40 + rng() * (w - 80), y + 40 + rng() * (h - 80), rng() * 360, rng);
      body += textureDots(area, "#d9b27a", 120, rng, 4, 2.4);
      body += fillAll(area, [...p.top, ...p.small, ...p.veg], (v) => v.n ? Math.round(v.n * 0.7) : 8);
    } else {
      if (a === "sheet_gnocchi") body += fillAll(area, ["gnocchi"], () => 26);
      body += fillAll(area, [...p.protein, ...p.veg, ...p.small], (v) => Math.round(nBig(v) * 1.3));
      body += fillAll(area, p.greens, () => 8);
      if (base.kind === "dressing") body += drizzle(x + w / 2, y + h / 2, 300, base.c, rng);
      body += garnish(area);
    }
  } else if (a === "spanish_rice") {
    const rice = base.kind === "sauce" ? mix(base.c, "#f2c14e", 0.45) : has("turmeric") || has("smoked_paprika") ? "#eab64a" : "#f0d27a";
    const area: Area = { t: "ellipse", cx, cy, rx: 200, ry: 135 };
    body += paella(cx, cy, 218, 152, rice);
    body += textureDots(area, dark(rice, 0.16), 420, rng, 3, 1.5);
    body += fillAll(area, [...p.protein, ...p.veg, ...p.small, ...p.greens], (v) => nBig(v) + 2);
    body += garnish(area);
  } else if (a === "smoothie") {
    const fruitC = has("cocoa") ? "#8a5a3c" : has("mixed_berries") ? "#9b4a8a" : has("strawberries") ? "#ef8a9a" : has("spinach") || has("kale") ? "#8fbf5a" : has("peach") ? "#f6b26b" : "#efd9a8";
    body += `<ellipse cx="250" cy="352" rx="78" ry="12" fill="#3a2f22" opacity=".12"/><path d="M182 92 L198 348 Q250 362 302 348 L318 92Z" fill="#ffffff" opacity=".55" stroke="#d8d2c6" stroke-width="2"/><path d="M190 130 L203 340 Q250 352 297 340 L310 130Z" fill="${fruitC}"/><ellipse cx="250" cy="130" rx="60" ry="9" fill="${light(fruitC, 0.2)}"/><path d="M262 40 L282 135" stroke="#6aa84f" stroke-width="9" stroke-linecap="round"/><path d="M200 140 L212 330" stroke="#fff" stroke-width="6" opacity=".35" stroke-linecap="round"/>`;
    body += fillAll({ t: "circle", cx: 470, cy: 230, r: 95 }, [...p.small, ...p.veg, ...p.greens, ...p.top], (v) => Math.round((v.n ?? 6) * 0.6) + 2, 1.4);
  } else {
    // Plates, boards and hand-held food.
    const R = 158;
    const area: Area = { t: "circle", cx, cy, r: R - 20 };
    body += a === "flatbread" || a === "dip_plate" ? board(70, 55, 470, 300) : plate(cx, cy, R);
    const fill = (ar: Area, k = 0.6) => fillAll(ar, [...p.protein, ...p.veg, ...p.small, ...p.greens], (v) => Math.max(2, Math.round(nBig(v) * k)), 0.85);
    if (a === "tacos" || a === "quesadillas" || a === "breakfast_burrito" || a === "wraps") {
      const tort = has("corn_tortillas") ? "#efcf7f" : "#f3e3bb";
      const spots = (sx: number, sy: number) => Array.from({ length: 6 }, () => `<circle cx="${f1(sx + (rng() - 0.5) * 90)}" cy="${f1(sy + (rng() - 0.5) * 40)}" r="${f1(3 + rng() * 4)}" fill="#c9954a" opacity=".45"/>`).join("");
      if (a === "tacos") {
        for (const [tx, ty, rot] of [[230, 160, -18], [365, 190, 14], [290, 290, -4]]) {
          body += `<g transform="rotate(${rot} ${tx} ${ty})"><path d="M${tx - 78} ${ty} A78 52 0 0 0 ${tx + 78} ${ty}Z" fill="${tort}" stroke="${dark(tort, 0.2)}" stroke-width="2"/>${spots(tx, ty + 22)}<path d="M${tx - 74} ${ty} Q${tx} ${ty - 34} ${tx + 74} ${ty}Z" fill="${base.kind === "dressing" ? base.c : "#8a5a3c"}" opacity=".6"/></g>`;
          body += fillAll({ t: "ellipse", cx: tx, cy: ty - 8, rx: 64, ry: 20 }, [...p.protein, ...p.veg, ...p.small, ...p.greens].slice(0, 4), () => 3, 0.7);
        }
        body += garnish({ t: "circle", cx, cy, r: 120 });
      } else if (a === "quesadillas") {
        for (let i = 0; i < 6; i++) {
          const a0 = (i / 6) * Math.PI * 2 + 0.1, a1 = a0 + Math.PI / 3 - 0.1;
          const ox = Math.cos((a0 + a1) / 2) * 10, oy = Math.sin((a0 + a1) / 2) * 10;
          body += `<path d="M${f1(cx + ox)} ${f1(cy + oy)} L${f1(cx + ox + Math.cos(a0) * 118)} ${f1(cy + oy + Math.sin(a0) * 118)} A118 118 0 0 1 ${f1(cx + ox + Math.cos(a1) * 118)} ${f1(cy + oy + Math.sin(a1) * 118)}Z" fill="${tort}" stroke="#c9954a" stroke-width="2"/><path d="M${f1(cx + ox + Math.cos(a0) * 112)} ${f1(cy + oy + Math.sin(a0) * 112)} A112 112 0 0 1 ${f1(cx + ox + Math.cos(a1) * 112)} ${f1(cy + oy + Math.sin(a1) * 112)}" stroke="${VIS[p.protein[0]]?.c ?? "#8b2c2f"}" stroke-width="6" fill="none"/>`;
          body += spots(cx + ox + Math.cos((a0 + a1) / 2) * 70, cy + oy + Math.sin((a0 + a1) / 2) * 70);
        }
        if (base.kind !== "none") side += smallDish(540, 95, base.c);
        const sideVeg = [...p.veg, ...p.small, ...p.greens].slice(-1);
        side += `<circle cx="545" cy="300" r="52" fill="#fbf8f1" filter="url(#sh)"/>` + fillAll({ t: "circle", cx: 545, cy: 300, r: 42 }, sideVeg, () => 6, 0.8);
      } else {
        for (const [bx, by, rot] of [[240, 200, -25], [370, 210, 20]]) {
          body += `<g transform="rotate(${rot} ${bx} ${by})"><rect x="${bx - 50}" y="${by - 85}" width="100" height="170" rx="46" fill="${tort}" stroke="${dark(tort, 0.2)}" stroke-width="2"/><ellipse cx="${bx}" cy="${by - 68}" rx="44" ry="26" fill="#efe2c2" stroke="${dark(tort, 0.2)}" stroke-width="2"/></g>`;
          body += fillAll({ t: "ellipse", cx: bx + (rot < 0 ? 30 : -25), cy: by - 72, rx: 34, ry: 18 }, [...p.protein, ...p.veg, ...p.small, ...p.greens].slice(0, 4), () => 3, 0.55);
        }
      }
    } else if (a === "burgers") {
      body += `<circle cx="${cx - 60}" cy="${cy}" r="86" fill="#d79a4c" stroke="#b77a34" stroke-width="3"/>${Array.from({ length: 16 }, () => `<ellipse cx="${f1(cx - 60 + (rng() - 0.5) * 120)}" cy="${f1(cy + (rng() - 0.5) * 110)}" rx="3" ry="1.6" fill="#f6ecd2" transform="rotate(${Math.round(rng() * 180)} ${cx - 60} ${cy})"/>`).join("")}`;
      body += `<circle cx="${cx + 85}" cy="${cy + 30}" r="78" fill="#efd6a2" stroke="#c99a5a" stroke-width="3"/><circle cx="${cx + 85}" cy="${cy + 30}" r="62" fill="${VIS[p.protein[0]]?.c ? dark(VIS[p.protein[0]].c, 0.15) : "#7a4a2a"}"/>`;
      sc.placed.push({ x: cx - 60, y: cy, r: 86 });
      body += fillAll({ t: "circle", cx: cx + 85, cy: cy + 30, r: 58 }, [...p.veg, ...p.greens].slice(0, 3), () => 3, 0.8);
      if (has("burger_buns") && base.kind !== "none") side += smallDish(545, 90, base.c);
    } else if (a === "sandwich" || a === "bean_pitas") {
      const bread = a === "bean_pitas" ? "#e9c98d" : "#dcaa66";
      for (const [sx, sy, rot] of [[235, 205, -15], [375, 200, 18]]) {
        body += a === "bean_pitas"
          ? `<g transform="rotate(${rot} ${sx} ${sy})"><path d="M${sx - 70} ${sy + 20} A70 70 0 0 0 ${sx + 70} ${sy + 20}Z" fill="${bread}" stroke="${dark(bread, 0.2)}" stroke-width="2"/><ellipse cx="${sx}" cy="${sy + 20}" rx="70" ry="22" fill="${dark(bread, 0.12)}"/></g>`
          : `<g transform="rotate(${rot} ${sx} ${sy})"><path d="M${sx - 80} ${sy + 60} L${sx + 80} ${sy + 60} L${sx} ${sy - 70}Z" fill="${bread}" stroke="${dark(bread, 0.25)}" stroke-width="5" stroke-linejoin="round"/></g>`;
        body += fillAll({ t: "ellipse", cx: sx, cy: sy + (a === "bean_pitas" ? 10 : 20), rx: a === "bean_pitas" ? 56 : 42, ry: a === "bean_pitas" ? 16 : 26 }, [...p.protein, ...p.veg, ...p.small, ...p.greens].slice(0, 4), () => 3, 0.6);
      }
      if (a === "bean_pitas" && base.kind !== "none") side += smallDish(545, 95, base.c);
    } else if (a === "pancakes") {
      for (let i = 4; i >= 0; i--) body += `<circle cx="${cx}" cy="${cy + i * 5}" r="${96 - i * 1.5}" fill="${i ? "#c98a3a" : "#e2ae5c"}" stroke="#b5762c" stroke-width="2"/>`;
      body += `<circle cx="${cx - 18}" cy="${cy - 16}" r="40" fill="#e9bb6a" opacity=".5"/>`;
      body += fillAll({ t: "circle", cx, cy, r: 80 }, [...p.small, ...p.veg], (v) => (v.n ? Math.round(v.n * 0.5) : 6));
      if (has("maple_syrup")) body += drizzle(cx, cy, 130, "#b7742a", rng);
    } else if (a === "fruit_toast" || a === "savory_toast") {
      const spread = a === "fruit_toast" ? (has("pumpkin_puree") ? "#e98a2e" : has("peanut_butter") ? "#c98d4c" : has("sunflower_butter") ? "#b98a50" : "#f1e2c5") : has("hummus") ? "#e7d2a6" : has("avocado") ? "#b9d36d" : VIS[p.protein[0]]?.c ? light(VIS[p.protein[0]].c, 0.25) : "#efe2c2";
      for (const [tx, ty, rot] of [[230, 200, -10], [375, 210, 12]]) {
        body += `<g transform="rotate(${rot} ${tx} ${ty})"><rect x="${tx - 72}" y="${ty - 86}" width="144" height="172" rx="34" fill="#c98d4c"/><rect x="${tx - 62}" y="${ty - 76}" width="124" height="152" rx="28" fill="${spread}"/></g>`;
        body += fillAll({ t: "rect", x: tx - 56, y: ty - 66, w: 112, h: 132 }, [...p.veg, ...p.small, ...p.greens, ...p.top].slice(0, 4), (v) => (v.n ? Math.round(v.n * 0.35) : 3), 0.8);
      }
      body += garnish({ t: "circle", cx, cy, r: 110 });
    } else if (a === "energy_bites") {
      for (let i = 0; i < 9; i++) {
        const ang = (i / 9) * Math.PI * 2, rr = i === 8 ? 0 : 82;
        const bx = cx + Math.cos(ang) * (i === 8 ? 0 : rr), by = cy + Math.sin(ang) * (i === 8 ? 0 : rr);
        body += `<circle cx="${f1(bx)}" cy="${f1(by)}" r="34" fill="#8a5a3c" stroke="#6b4228" stroke-width="2"/>${textureDots({ t: "circle", cx: bx, cy: by, r: 30 }, has("coconut_flakes") ? "#fbf8ef" : "#b98a50", 14, rng)}`;
      }
    } else if (a === "dip_plate") {
      const dipC = has("red_lentils") || has("roasted_peppers") ? "#e08a45" : has("black_beans") ? "#4a3a35" : q(r, "basil") >= 10 ? "#8fb86a" : "#e9d3a3";
      body += `<circle cx="300" cy="205" r="92" fill="#fbf8f1" filter="url(#sh)"/><circle cx="300" cy="205" r="76" fill="${dipC}"/><path d="M250 200 q25 -30 50 0 t50 0" stroke="${dark(dipC, 0.15)}" stroke-width="4" fill="none"/><circle cx="300" cy="205" r="10" fill="#c9a23a" opacity=".7"/>`;
      body += fillAll({ t: "circle", cx: 300, cy: 205, r: 60 }, p.top.concat(p.herbs), (v) => Math.round((v.n ?? 8) * 0.5));
      const crud = [...p.veg, ...p.small, ...p.greens];
      crud.forEach((id, i) => {
        const v = VIS[id];
        if (!v) return;
        for (let k = 0; k < 7; k++) {
          const ang = ((i * 7 + k) / (crud.length * 7)) * Math.PI * 2;
          body += piece({ ...v, k: v.k === "leaf" ? "leaf" : v.k === "ring2" || v.k === "coin" ? v.k : "stick", s: v.k === "ring2" || v.k === "coin" ? v.s : 34 }, 300 + Math.cos(ang) * 175, 205 + Math.sin(ang) * 118, (ang * 180) / Math.PI, rng);
        }
      });
      if (has("pita") || has("bread")) side += `<path d="M560 60 l50 30 l-58 22z" fill="#e9c98d"/>`;
    } else if (a === "flatbread") {
      body += `<ellipse cx="305" cy="205" rx="200" ry="120" fill="#e5b86e" stroke="#c48a3e" stroke-width="4"/><ellipse cx="305" cy="205" rx="180" ry="102" fill="${base.kind !== "none" ? base.c : "#e9cf94"}" opacity=".85"/>`;
      body += fill({ t: "ellipse", cx: 305, cy: 205, rx: 170, ry: 96 }, 1.1);
      body += garnish({ t: "ellipse", cx: 305, cy: 205, rx: 170, ry: 96 });
    } else if (a === "fritters" || a === "hash") {
      for (const [fx, fy] of [[240, 160], [360, 150], [235, 275], [365, 265]]) {
        body += `<circle cx="${fx}" cy="${fy}" r="54" fill="#d6a04e" stroke="#b07a32" stroke-width="3"/>`;
        body += fillAll({ t: "circle", cx: fx, cy: fy, r: 48 }, [...p.small, ...p.veg, ...p.protein].slice(0, 3), (v) => (v.n ? 8 : 3), 0.7);
      }
      if (base.kind !== "none") side += smallDish(545, 95, base.c);
    } else if (a === "pasta") {
      if (p.noodle === "spaghetti" || has("spaghetti")) {
        const nest: Area = { t: "circle", cx, cy, r: 120 };
        let d = "";
        for (let i = 0; i < 26; i++) {
          const rr = 20 + rng() * 95, a0 = rng() * 6.28;
          d += `<path d="M${f1(cx + Math.cos(a0) * rr)} ${f1(cy + Math.sin(a0) * rr)} A${f1(rr)} ${f1(rr * (0.8 + rng() * 0.3))} 0 0 1 ${f1(cx + Math.cos(a0 + 2.4) * rr)} ${f1(cy + Math.sin(a0 + 2.4) * rr)}" stroke="#f0d27a" stroke-width="4.5" fill="none" stroke-linecap="round"/>`;
        }
        body += `<circle cx="${cx}" cy="${cy}" r="122" fill="${base.kind !== "none" ? light(base.c, 0.25) : "#f6e3a6"}"/>${d}`;
        body += fill(nest, 0.8);
      } else {
        if (base.kind !== "none") body += `<circle cx="${cx}" cy="${cy}" r="124" fill="${base.c}" opacity=".85"/>`;
        body += fillAll(area, ["pasta"], () => 24);
        body += fill(area, 0.8);
      }
      body += garnish(area);
    } else {
      body += fill(area, 1);
      body += garnish(area);
    }
  }
  if (has("lemon") || has("lime")) side += lemonWedge(560, 330, has("lime") && !has("lemon"));
  else if (p.herbs.length) side += herbSprig(510, 335, VIS[p.herbs[0]]?.c ?? "#3f8f3c");

  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 640 400" width="640" height="400"><defs>${SHADOW}<pattern id="ln" width="14" height="14" patternUnits="userSpaceOnUse" patternTransform="rotate(35)"><path d="M0 0 V14" stroke="${bg2}" stroke-width="3"/></pattern></defs><rect width="640" height="400" fill="${bg}"/><rect width="640" height="400" fill="url(#ln)" opacity=".5"/>${body}${side}</svg>`;
}

function q(r: Recipe, id: string) {
  return r.ingredients.find((i) => i.id === id)?.qty ?? 0;
}
