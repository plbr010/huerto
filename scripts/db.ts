/**
 * Database CLI.
 *   npx tsx scripts/db.ts migrate   apply supabase/migrations/*.sql (idempotent)
 *   npx tsx scripts/db.ts import    import the validated catalog (idempotent)
 *   npx tsx scripts/db.ts counts    print published counts straight from the database
 * Uses DATABASE_URL (postgres://…) or the local PGlite folder (.data/pglite).
 * Stop `npm run dev` first when using the local PGlite folder (one process at a time).
 */
import { asService, getDriver, migrate } from "../src/lib/server/db";
import { importCatalog } from "../src/lib/server/catalog-import";

async function main() {
  const cmd = process.argv[2];
  const d = await getDriver(); // local PGlite is migrated on open
  if (cmd === "migrate") {
    const applied = await migrate(d);
    console.log(applied.length ? `Applied: ${applied.join(", ")}` : "Up to date.");
  } else if (cmd === "import") {
    const reps = await asService((q) => importCatalog(q));
    for (const r of reps) console.log(`${r.kind}: +${r.inserted} new, ${r.updated} updated, ${r.unchanged} unchanged, ${r.retired} retired, ${r.invalid.length} invalid${r.invalid.length ? ` (${r.invalid.join(", ")})` : ""}`);
  } else if (cmd === "counts") {
    const [r] = await d.query<{ recipes: number; exercises: number }>(
      "select (select count(*)::int from recipes where status = 'published') as recipes, (select count(*)::int from exercises where status = 'published') as exercises",
    );
    console.log(JSON.stringify(r));
  } else {
    console.log("usage: db.ts migrate | import | counts");
    process.exitCode = 1;
  }
  await d.close();
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
