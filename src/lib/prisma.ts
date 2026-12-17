import "server-only";
import { getCloudflareContext } from "@opennextjs/cloudflare";
import { PrismaD1 } from "@prisma/adapter-d1";
import { MIGRATIONS } from "@/generated/migrations";
import { PrismaClient } from "@/generated/prisma/client";
import { nodeStorage } from "./node-storage";

/*
 * The database is Cloudflare D1 (binding LP_DB), on Cloudflare and in `npm run dev`, which uses a local copy
 * under .wrangler/. Uploaded images are in Workers KV (binding LP_FILES), being too large for database rows.
 * On an ordinary Node.js server (scripts/build-node.mjs), DATA_DIR is set and both are kept in that folder instead.
 */

/* Just the parts of the Cloudflare bindings used here. */
type D1Statement = { bind(...v: unknown[]): D1Statement; all<T>(): Promise<{ results: T[] }> };
type D1 = { prepare(sql: string): D1Statement; batch(s: D1Statement[]): Promise<unknown> };
type KV = {
  get(key: string, type: "arrayBuffer"): Promise<ArrayBuffer | null>;
  put(key: string, value: ArrayBuffer): Promise<void>;
  delete(key: string): Promise<void>;
};
type Browser = {
  quickAction(action: "pdf", options: {
    html: string;
    gotoOptions: { waitUntil: "networkidle0"; timeout: number };
    pdfOptions: { printBackground: boolean; preferCSSPageSize: boolean };
  }): Promise<Response>;
};
type Env = { LP_DB: D1; LP_FILES: KV; BROWSER?: Browser };

const load = async () => (await getCloudflareContext({ async: true })).env as unknown as Env;

// In `next dev`, asking for the bindings starts a local Cloudflare runtime. Requests must share one:
// several starting together lock each other out of the local database files.
const dev = globalThis as unknown as { __lpBindings?: Promise<Env>; __lpNode?: Env };
const bindings = async (): Promise<Env> =>
  process.env.DATA_DIR ? (dev.__lpNode ??= nodeStorage(process.env.DATA_DIR)) :
  process.env.NODE_ENV !== "development" ? load() : (dev.__lpBindings ??= load().catch((e) => {
    dev.__lpBindings = undefined; // try again on the next request
    throw e;
  }));

/** Prints a page to PDF with Cloudflare's own browser. The free plan allows one every 10 seconds. */
export async function printPdf(html: string) {
  // `next dev` would wait for itself forever: it starts the browser from the same process that waits for the answer.
  if (process.env.NODE_ENV === "development") return new Response("PDFs are made on the live site and in `npm run preview`, not in `npm run dev`.", { status: 501 });
  const browser = (await bindings()).BROWSER;
  if (!browser) return new Response("This server has no browser to make PDFs with.", { status: 501 });
  return browser.quickAction("pdf", {
    html, gotoOptions: { waitUntil: "networkidle0", timeout: 45_000 }, pdfOptions: { printBackground: true, preferCSSPageSize: true },
  });
}

/* ---------- migrations ---------- */

// The same table `wrangler d1 migrations apply` uses, so either way of applying them knows what has run.
const TRACK = "CREATE TABLE IF NOT EXISTS d1_migrations (id INTEGER PRIMARY KEY AUTOINCREMENT, name TEXT UNIQUE, applied_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP)";

const statements = (sql: string) =>
  sql.split("\n").filter((l) => !l.trim().startsWith("--")).join("\n")
    .split(/;\s*(?:\n|$)/).map((s) => s.trim()).filter(Boolean);

/** Applies the migrations in migrations/ that this database has not run yet, each one all-or-nothing. */
async function migrate(db: D1) {
  await db.batch([db.prepare(TRACK)]);
  const done = async () => new Set((await db.prepare("SELECT name FROM d1_migrations").all<{ name: string }>()).results.map((r) => r.name));
  let applied = await done();
  for (const m of MIGRATIONS) {
    if (applied.has(m.name)) continue;
    try {
      await db.batch([...statements(m.sql).map((s) => db.prepare(s)), db.prepare("INSERT INTO d1_migrations (name) VALUES (?)").bind(m.name)]);
    } catch (e) {
      // Another server instance may have applied it at the same moment; that is fine.
      applied = await done();
      if (!applied.has(m.name)) throw e;
    }
  }
}

/* ---------- client ---------- */

type Ready = { db: PrismaClient; files: KV };
const state = globalThis as unknown as { __lpDb?: { binding: D1; ready: Promise<Ready> } };

/** The Prisma client, once the database is up to date. One per server instance. */
export async function database(): Promise<Ready> {
  const env = await bindings();
  if (state.__lpDb?.binding !== env.LP_DB) {
    const ready = migrate(env.LP_DB).then(() => ({
      db: new PrismaClient({ adapter: new PrismaD1(env.LP_DB as unknown as ConstructorParameters<typeof PrismaD1>[0]) }),
      files: env.LP_FILES,
    }));
    state.__lpDb = { binding: env.LP_DB, ready };
    ready.catch(() => { if (state.__lpDb?.ready === ready) state.__lpDb = undefined; }); // retry on the next request
  }
  return state.__lpDb!.ready;
}
