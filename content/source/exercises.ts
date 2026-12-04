/** Full exercise library (index). */
import type { Exercise } from "../schema";
import { EXERCISES_A } from "./exercises-a";
import { EXERCISES_B } from "./exercises-b";

export const EXERCISES: Exercise[] = [...EXERCISES_A, ...EXERCISES_B];
