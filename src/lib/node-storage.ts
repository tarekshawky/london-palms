import "server-only";
import type { DatabaseSync } from "node:sqlite";

/*
 * Stands in for Cloudflare's database (D1) and file storage (KV) when the site runs on an ordinary Node.js server:
 * a SQLite file and a folder, both inside DATA_DIR. Only the calls that src/lib/prisma.ts and Prisma's D1 adapter make.
 */

// Looked up while running, so the Cloudflare build never tries to bundle them.
const builtin = <T>(name: string) => process.getBuiltinModule(name) as T;

const toSql = (v: unknown) =>
  v === undefined ? null : typeof v === "boolean" ? Number(v) : v instanceof ArrayBuffer ? new Uint8Array(v) : Array.isArray(v) ? Uint8Array.from(v) : v;

class Statement {
  constructor(private db: DatabaseSync, private sql: string, private args: unknown[] = []) {}
  bind(...args: unknown[]) { return new Statement(this.db, this.sql, args.map(toSql)); }
  private open(arrays = false) {
    const s = this.db.prepare(this.sql);
    s.setReturnArrays(arrays);
    return { s, args: this.args as (string | number | null)[] };
  }
  exec() {
    const { s, args } = this.open();
    if (s.columns().length) return { success: true, results: s.all(...args), meta: { changes: 0 } };
    const r = s.run(...args);
    return { success: true, results: [], meta: { changes: Number(r.changes), last_row_id: Number(r.lastInsertRowid) } };
  }
  async run() { return this.exec(); }
  async all<T>() { return this.exec() as unknown as { results: T[] }; }
  async raw() {
    const { s, args } = this.open(true);
    return [s.columns().map((c) => c.name), ...s.all(...args)];
  }
}

export function nodeStorage(dir: string) {
  const fs = builtin<typeof import("node:fs")>("node:fs");
  const path = builtin<typeof import("node:path")>("node:path");
  const { DatabaseSync } = builtin<typeof import("node:sqlite")>("node:sqlite");
  fs.mkdirSync(path.join(dir, "uploads"), { recursive: true, mode: 0o700 });
  const db = new DatabaseSync(path.join(dir, "site.db"), { timeout: 5000 });

  const file = (key: string) => {
    const full = path.resolve(dir, key);
    if (!full.startsWith(path.resolve(dir, "uploads") + path.sep)) throw new Error("File outside the uploads folder");
    return full;
  };
  return {
    LP_DB: {
      prepare: (sql: string) => new Statement(db, sql),
      exec: async (sql: string) => db.exec(sql),
      // All or nothing, like D1. Nothing here waits, so no other request can get in between.
      batch: async (list: Statement[]) => {
        db.exec("BEGIN IMMEDIATE");
        try {
          const out = list.map((s) => s.exec());
          db.exec("COMMIT");
          return out;
        } catch (e) {
          db.exec("ROLLBACK");
          throw e;
        }
      },
    },
    LP_FILES: {
      get: async (key: string) => {
        try {
          return new Uint8Array(await fs.promises.readFile(file(key))).buffer;
        } catch (e) {
          if ((e as NodeJS.ErrnoException).code === "ENOENT") return null;
          throw e;
        }
      },
      put: async (key: string, value: ArrayBuffer) => fs.promises.writeFile(file(key), new Uint8Array(value)),
      delete: async (key: string) => fs.promises.rm(file(key), { force: true }),
    },
  };
}
