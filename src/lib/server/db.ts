/**
 * Database access. One small interface over two drivers:
 *  - PGlite (Postgres compiled to WASM) for local dev, tests and the demo — no Docker needed;
 *  - node-postgres for a real Postgres/Supabase when DATABASE_URL=postgres://…
 *
 * Subscriber data is only ever read through `asSubscriber`, which runs the work in a
 * transaction as the `authenticated` role with the subscriber's id in request.jwt.claims,
 * so Postgres row-level security enforces isolation even if a query forgets a WHERE.
 */
import fs from "node:fs";
import path from "node:path";
import { env } from "./env";

export interface Queryable {
  query<T = Record<string, unknown>>(sql: string, params?: unknown[]): Promise<T[]>;
}

interface Driver extends Queryable {
  exec(sql: string): Promise<void>;
  tx<T>(fn: (q: Queryable) => Promise<T>): Promise<T>;
  close(): Promise<void>;
  kind: "pglite" | "postgres";
}

async function pgliteDriver(dataDir: string | undefined): Promise<Driver> {
  const { PGlite } = await import("@electric-sql/pglite");
  if (dataDir) fs.mkdirSync(dataDir, { recursive: true });
  const db = dataDir ? new PGlite(dataDir) : new PGlite();
  await db.waitReady;
  const wrap = (q: { query: typeof db.query }): Queryable => ({
    async query<T>(sql: string, params: unknown[] = []) {
      const r = await q.query<T>(sql, params as never[]);
      return r.rows;
    },
  });
  return {
    kind: "pglite",
    ...wrap(db),
    async exec(sql) {
      await db.exec(sql);
    },
    tx: (fn) => db.transaction((t) => fn(wrap(t))),
    close: () => db.close(),
  };
}

async function postgresDriver(url: string): Promise<Driver> {
  const { Pool } = await import("pg");
  const pool = new Pool({ connectionString: url, max: 10 });
  return {
    kind: "postgres",
    async query<T>(sql: string, params: unknown[] = []) {
      const r = await pool.query(sql, params);
      return r.rows as T[];
    },
    async exec(sql) {
      await pool.query(sql);
    },
    async tx(fn) {
      const client = await pool.connect();
      try {
        await client.query("begin");
        const out = await fn({
          async query<T>(sql: string, params: unknown[] = []) {
            return (await client.query(sql, params)).rows as T[];
          },
        });
        await client.query("commit");
        return out;
      } catch (e) {
        await client.query("rollback");
        throw e;
      } finally {
        client.release();
      }
    },
    close: () => pool.end(),
  };
}

const MIGRATIONS_DIR = path.join(/*turbopackIgnore: true*/ process.cwd(), "supabase", "migrations");

export async function migrate(d: Driver): Promise<string[]> {
  await d.exec("create table if not exists _migrations (name text primary key, applied_at timestamptz not null default now())");
  const done = new Set((await d.query<{ name: string }>("select name from _migrations")).map((r) => r.name));
  const applied: string[] = [];
  for (const f of fs.readdirSync(MIGRATIONS_DIR).filter((x) => x.endsWith(".sql")).sort()) {
    if (done.has(f)) continue;
    const sql = fs.readFileSync(path.join(MIGRATIONS_DIR, f), "utf8");
    await d.exec(sql);
    await d.query("insert into _migrations (name) values ($1)", [f]);
    applied.push(f);
  }
  return applied;
}

type Global = { __greenDietDb?: Promise<Driver> };
const g = globalThis as unknown as Global;

/**
 * Open (once per process) the configured database. Local PGlite databases are migrated and
 * seeded with the catalog automatically so `npm run dev` works out of the box; a remote
 * Postgres is never changed implicitly — run `npm run db:migrate` and `npm run db:import`.
 */
export function getDriver(): Promise<Driver> {
  if (!g.__greenDietDb) {
    g.__greenDietDb = (async () => {
      const url = env.databaseUrl;
      if (url.startsWith("postgres://") || url.startsWith("postgresql://")) return postgresDriver(url);
      const d = await pgliteDriver(url === "memory://" ? undefined : env.pgliteDir);
      await migrate(d);
      const [{ n }] = await d.query<{ n: number }>("select count(*)::int as n from recipes");
      if (n === 0) {
        const { importCatalog } = await import("./catalog-import");
        await importCatalog(d);
      }
      return d;
    })();
    g.__greenDietDb.catch(() => {
      g.__greenDietDb = undefined;
    });
  }
  return g.__greenDietDb;
}

/** Server/service context (integration events, sessions, catalog). Not for subscriber data. */
export async function asService<T>(fn: (q: Queryable) => Promise<T>): Promise<T> {
  const d = await getDriver();
  return d.tx(fn);
}

/** Run `fn` with row-level security enforced for this subscriber. */
export async function asSubscriber<T>(subscriberId: string, fn: (q: Queryable) => Promise<T>): Promise<T> {
  if (!/^[0-9a-f-]{36}$/i.test(subscriberId)) throw new Error("invalid subscriber id");
  const d = await getDriver();
  return d.tx(async (q) => {
    await q.query("select set_config('request.jwt.claims', $1, true)", [JSON.stringify({ sub: subscriberId, role: "authenticated" })]);
    await q.query("set local role authenticated");
    return fn(q);
  });
}

/** For tests: drop the cached connection. */
export async function resetDriverForTests() {
  if (g.__greenDietDb) {
    const d = await g.__greenDietDb;
    await d.close();
    g.__greenDietDb = undefined;
  }
}
