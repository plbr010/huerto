/** Write the exercise library to readable JSON batches (content/exercises/batch-NNN.json). */
import fs from "node:fs";
import { EXERCISES } from "../source/exercises";
import { exerciseSchema } from "../schema";

const SIZE = 60;
fs.mkdirSync("content/exercises", { recursive: true });
for (const f of fs.readdirSync("content/exercises")) if (f.startsWith("batch-")) fs.rmSync(`content/exercises/${f}`);
for (let i = 0; i < EXERCISES.length; i += SIZE) {
  const batch = EXERCISES.slice(i, i + SIZE).map((e) => exerciseSchema.parse(e));
  fs.writeFileSync(`content/exercises/batch-${String(i / SIZE + 1).padStart(3, "0")}.json`, JSON.stringify(batch, null, 2) + "\n");
}
console.log(`Exercises: ${EXERCISES.length} in ${Math.ceil(EXERCISES.length / SIZE)} batches`);
