/**
 * Weekly movement plan: deterministic sessions built from the exercise library.
 * Hard filters: level, maximum impact and available equipment are never exceeded.
 */
import type { Exercise } from "../../../content/schema";
import { hashUnit } from "./plan";

export interface MovePrefs {
  level: "beginner" | "intermediate" | "advanced";
  maxImpact: "none" | "low" | "moderate" | "high";
  equipment: string[];
  perWeek: number;
  minutes: number;
}

export interface SessionBlock {
  exerciseId: string;
  sets: number;
  reps?: number;
  seconds?: number;
  perSide?: boolean;
  restSec: number;
}

export interface MovementSession {
  focus: "lower" | "upper" | "full" | "core" | "cardio" | "mobility";
  warmup: SessionBlock[];
  main: SessionBlock[];
  cooldown: SessionBlock[];
  estMin: number;
}

const LEVEL = { beginner: 0, intermediate: 1, advanced: 2 } as const;
const IMPACT = { none: 0, low: 1, moderate: 2, high: 3 } as const;

export function exerciseAllowed(e: Exercise, p: MovePrefs): boolean {
  if (e.status !== "published") return false;
  if (LEVEL[e.level] > LEVEL[p.level]) return false;
  if (IMPACT[e.impact] > IMPACT[p.maxImpact]) return false;
  return e.equipment.every((q) => q === "none" || p.equipment.includes(q));
}

/** Days for N sessions spread across the week (0 = Monday). */
export function trainingDays(n: number): number[] {
  const table: Record<number, number[]> = { 0: [], 1: [2], 2: [1, 4], 3: [0, 2, 4], 4: [0, 1, 3, 5], 5: [0, 1, 2, 4, 5], 6: [0, 1, 2, 3, 4, 5], 7: [0, 1, 2, 3, 4, 5, 6] };
  return table[Math.max(0, Math.min(7, n))];
}

const ROTATION: MovementSession["focus"][] = ["lower", "upper", "full", "core", "cardio", "mobility", "full"];

function block(e: Exercise): SessionBlock {
  return { exerciseId: e.id, sets: e.dose.sets, reps: e.dose.reps, seconds: e.dose.seconds, perSide: e.dose.perSide, restSec: e.restSec };
}

/** Seconds a block takes, including rest. */
export function blockSeconds(b: SessionBlock): number {
  const work = b.seconds ?? (b.reps ?? 10) * 3.5;
  return Math.round(b.sets * (work * (b.perSide ? 2 : 1) + b.restSec));
}

function pick(pool: Exercise[], n: number, seed: number, key: string, used: Set<string>): Exercise[] {
  const ranked = pool.filter((e) => !used.has(e.id)).sort((a, b) => hashUnit(seed, key, a.id) - hashUnit(seed, key, b.id));
  const out: Exercise[] = [];
  const patterns = new Set<string>();
  for (const e of ranked) {
    if (out.length >= n) break;
    if (patterns.has(e.pattern)) continue;
    patterns.add(e.pattern);
    out.push(e);
    used.add(e.id);
  }
  return out;
}

export function buildSession(all: Exercise[], p: MovePrefs, focus: MovementSession["focus"], seed: number, key: string): MovementSession {
  const ok = all.filter((e) => exerciseAllowed(e, p));
  const used = new Set<string>();
  const mobility = ok.filter((e) => e.category === "mobility");
  const warmup = pick(mobility.filter((e) => e.bodyFocus.some((f) => ["hips", "back", "shoulders", "full"].includes(f))), 2, seed, key + "w", used);
  let mainPool: Exercise[];
  if (focus === "mobility") mainPool = mobility;
  else if (focus === "cardio") mainPool = ok.filter((e) => e.category === "cardio" || e.category === "low_impact");
  else if (focus === "core") mainPool = ok.filter((e) => e.bodyFocus.includes("core") && e.category !== "mobility");
  else if (focus === "full") mainPool = ok.filter((e) => e.category !== "mobility" && e.category !== "balance");
  else mainPool = ok.filter((e) => e.bodyFocus.includes(focus) && e.category !== "mobility");
  const balance = ok.filter((e) => e.category === "balance");
  const mainCount = p.minutes >= 30 ? 5 : p.minutes >= 20 ? 4 : 3;
  const main = pick(mainPool, mainCount, seed, key + "m", used);
  if (focus !== "cardio" && main.length < mainCount) main.push(...pick(balance, mainCount - main.length, seed, key + "b", used));
  const cooldown = pick(mobility, 2, seed, key + "c", used);
  const s: MovementSession = { focus, warmup: warmup.map(block), main: main.map(block), cooldown: cooldown.map(block), estMin: 0 };
  // Trim sets so the session fits the time the subscriber asked for.
  const total = () => [...s.warmup, ...s.main, ...s.cooldown].reduce((a, b) => a + blockSeconds(b), 0) / 60;
  while (total() > p.minutes + 2 && s.main.some((b) => b.sets > 1)) {
    const b = s.main.reduce((x, y) => (y.sets > x.sets ? y : x));
    b.sets--;
  }
  s.estMin = Math.max(5, Math.round(total()));
  return s;
}

export function generateMovementWeek(all: Exercise[], p: MovePrefs, seed: number): { day: number; session: MovementSession }[] {
  return trainingDays(p.perWeek).map((day, i) => ({
    day,
    session: buildSession(all, p, p.maxImpact === "none" && ROTATION[i] === "cardio" ? "mobility" : ROTATION[i], seed, `d${day}`),
  }));
}

/** Gentle sessions (yoga, recovery, breathing) are separate from the 100+ exercise library. */
export interface GentleSession {
  id: string;
  kind: "yoga" | "recovery" | "meditation";
  minutes: number;
  title: { en: string; es: string };
  intro: { en: string; es: string };
  steps: { en: string; es: string; seconds: number }[];
}
