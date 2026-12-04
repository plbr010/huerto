/**
 * Recipe picture. Every catalog recipe ships an original code-drawn illustration of the dish
 * (public/art/recipes, drawn from its real ingredients); it is always labelled as an illustration,
 * never passed off as a photo. Recipes without one fall back to a simple generated pattern.
 */
import type { Recipe } from "../../content/schema";
import { hashUnit } from "@/lib/engine/plan";

const PALETTES = [
  ["#e7efe2", "#4f7a52", "#c8643b", "#f0c96a"],
  ["#f6e8dc", "#b85c38", "#5f8a4f", "#f2d48a"],
  ["#e8eef0", "#3d6b6e", "#d98b5f", "#b9cf8a"],
  ["#f3efe2", "#7a8b3c", "#c44f3a", "#e9b949"],
  ["#efe6ee", "#7d4e6d", "#6c9a5b", "#e8a95c"],
];

export function RecipeArt({ id, family, label, image, lang = "en", className = "" }: { id: string; family: string; label: string; image?: Recipe["image"]; lang?: "en" | "es"; className?: string }) {
  if (image) {
    return (
      <figure className={`relative overflow-hidden rounded-2xl bg-brand-soft ${className}`}>
        {/* eslint-disable-next-line @next/next/no-img-element -- static SVG illustration, no optimisation needed */}
        <img src={image.src} alt={image.alt[lang]} loading="lazy" className="block h-full w-full object-cover" />
        <figcaption className="absolute bottom-1.5 right-1.5 rounded-full bg-white/85 px-2 py-0.5 text-[10px] font-medium text-muted">{label}</figcaption>
      </figure>
    );
  }
  const p = PALETTES[Math.floor(hashUnit(id, "pal") * PALETTES.length)];
  const [bg, main, pop, warm] = p;
  const r = (k: string, a: number, b: number) => a + hashUnit(id, k) * (b - a);
  const dots = Array.from({ length: 7 }, (_, i) => ({ x: r(`x${i}`, 120, 200), y: r(`y${i}`, 70, 120), s: r(`s${i}`, 5, 11), c: i % 3 === 0 ? pop : i % 3 === 1 ? warm : main }));
  return (
    <figure className={`relative overflow-hidden rounded-2xl ${className}`} style={{ background: bg }}>
      <svg viewBox="0 0 320 190" role="img" aria-label={label} className="block h-full w-full">
        <title>{label}</title>
        <circle cx={r("bx", 20, 300)} cy={r("by", 10, 60)} r={r("br", 30, 60)} fill={warm} opacity="0.25" />
        {family === "roast" ? (
          <>
            <rect x="70" y="55" width="180" height="100" rx="14" fill="#fff" opacity="0.9" />
            <rect x="80" y="65" width="160" height="80" rx="10" fill={main} opacity="0.18" />
          </>
        ) : family === "handheld" ? (
          <>
            <ellipse cx="160" cy="150" rx="105" ry="18" fill="#000" opacity="0.06" />
            <path d="M80 120 Q160 40 240 120 Z" fill={warm} />
            <path d="M85 118 Q160 70 235 118" stroke={main} strokeWidth="8" fill="none" strokeLinecap="round" />
          </>
        ) : family === "morning" || family === "sweet" ? (
          <>
            <circle cx="160" cy="100" r="68" fill="#fff" opacity="0.9" />
            <rect x="232" y="70" width="44" height="54" rx="10" fill={main} opacity="0.85" />
            <path d="M276 84 q16 8 0 24" stroke={main} strokeWidth="6" fill="none" />
          </>
        ) : family === "soup" || family === "simmer" ? (
          <>
            <path d="M85 90 h150 a75 60 0 0 1 -150 0 z" fill="#fff" opacity="0.92" />
            <ellipse cx="160" cy="92" rx="70" ry="12" fill={pop} opacity="0.7" />
            <path d="M140 60 q8 -12 0 -24 M165 58 q8 -12 0 -24 M190 60 q8 -12 0 -24" stroke={main} strokeWidth="4" fill="none" strokeLinecap="round" opacity="0.6" />
          </>
        ) : (
          <>
            <ellipse cx="160" cy="105" rx="92" ry="62" fill="#fff" opacity="0.92" />
            <ellipse cx="160" cy="100" rx="70" ry="44" fill={main} opacity="0.15" />
          </>
        )}
        {dots.map((d, i) =>
          family === "salad" || i % 2 ? (
            <ellipse key={i} cx={d.x} cy={d.y} rx={d.s * 1.4} ry={d.s * 0.8} fill={d.c} transform={`rotate(${(i * 47) % 180} ${d.x} ${d.y})`} />
          ) : (
            <circle key={i} cx={d.x} cy={d.y} r={d.s} fill={d.c} />
          ),
        )}
        {(family === "pasta" || family === "stirfry" || family === "rice") && (
          <path d="M115 95 q15 -20 30 0 t30 0 t30 0" stroke={warm} strokeWidth="5" fill="none" strokeLinecap="round" />
        )}
      </svg>
    </figure>
  );
}
