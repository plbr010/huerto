/**
 * Brand configuration. Change the name, tagline and palette here; every screen reads from it.
 * Colours are exposed as CSS variables (see the root layout) so Tailwind classes such as
 * `bg-brand` or `text-ink` follow the brand without touching components.
 */
export const brand = {
  name: "Green Diet",
  tagline: {
    en: "Plant-forward meals, gentle movement, steady habits.",
    es: "Comida a base de plantas, movimiento amable y hábitos constantes.",
  },
  colors: {
    paper: "#f7f4ec", // page background (light)
    card: "#fffdf8",
    ink: "#1d2a22", // body text
    muted: "#5d6b62",
    line: "#e3ddcf",
    brand: "#1f4a33", // dark green: primary actions, headings
    brandSoft: "#dfe9df",
    accent: "#c8643b", // terracotta: highlights, streaks
    accentSoft: "#f6e2d6",
    warn: "#8a4b00",
    warnSoft: "#fdf0d5",
  },
} as const;
