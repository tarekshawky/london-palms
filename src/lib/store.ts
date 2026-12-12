import "server-only";
import { createHash } from "node:crypto";
import { mkdir, readFile, rm, writeFile } from "node:fs/promises";
import path from "node:path";
import { getCloudflareContext } from "@opennextjs/cloudflare";

/**
 * Where the site keeps its data. On Cloudflare Workers there is no disk, so JSON documents go to a D1 database
 * (binding LP_DB) and uploaded images to Workers KV (binding LP_FILES); anywhere else (npm run dev, a server
 * with a disk) everything is plain files under DATA_DIR.
 * `put` with `etag` only writes if the value is unchanged since it was read; `etag: null` only if it does not exist yet.
 */
export interface Backend {
  get(key: string): Promise<{ data: Buffer; etag: string } | null>;
  put(key: string, data: string | Buffer, etag?: string | null): Promise<boolean>;
  del(key: string): Promise<void>;
}

/* Just the parts of the Cloudflare bindings used here. */
type D1 = {
  prepare(sql: string): { bind(...v: unknown[]): { first<T>(): Promise<T | null>; run(): Promise<{ meta: { changes: number } }> } };
  exec(sql: string): Promise<unknown>;
};
type KV = {
  get(key: string, type: "arrayBuffer"): Promise<ArrayBuffer | null>;
  put(key: string, value: ArrayBuffer | string): Promise<void>;
  delete(key: string): Promise<void>;
};

const onCloudflare = () => typeof navigator !== "undefined" && navigator.userAgent === "Cloudflare-Workers";

export function cloudflareBackend(): Backend {
  const env = () => getCloudflareContext().env as unknown as { LP_DB: D1; LP_FILES: KV };
  let table: Promise<unknown> | undefined;
  const db = async () => {
    table ??= env().LP_DB.exec("CREATE TABLE IF NOT EXISTS store (key TEXT PRIMARY KEY, value TEXT NOT NULL, etag TEXT NOT NULL)")
      .catch((e) => { table = undefined; throw e; });
    await table;
    return env().LP_DB;
  };
  // Uploaded images are large and never change once saved, so they go to KV; everything else needs D1's safe updates.
  const isFile = (key: string) => key.startsWith("uploads/");
  return {
    async get(key) {
      if (isFile(key)) {
        const data = await env().LP_FILES.get(key, "arrayBuffer");
        return data ? { data: Buffer.from(data), etag: "" } : null;
      }
      const row = await (await db()).prepare("SELECT value, etag FROM store WHERE key = ?").bind(key).first<{ value: string; etag: string }>();
      return row ? { data: Buffer.from(row.value, "utf8"), etag: row.etag } : null;
    },
    async put(key, data, etag) {
      if (isFile(key)) {
        await env().LP_FILES.put(key, typeof data === "string" ? data : new Uint8Array(data).buffer);
        return true;
      }
      const value = typeof data === "string" ? data : data.toString("utf8");
      const next = crypto.randomUUID();
      const d = await db();
      const q = etag === null
        ? d.prepare("INSERT OR IGNORE INTO store (key, value, etag) VALUES (?1, ?2, ?3)").bind(key, value, next)
        : etag
          ? d.prepare("UPDATE store SET value = ?2, etag = ?3 WHERE key = ?1 AND etag = ?4").bind(key, value, next, etag)
          : d.prepare("INSERT INTO store (key, value, etag) VALUES (?1, ?2, ?3) ON CONFLICT (key) DO UPDATE SET value = ?2, etag = ?3").bind(key, value, next);
      return (await q.run()).meta.changes > 0;
    },
    async del(key) {
      if (isFile(key)) await env().LP_FILES.delete(key);
      else await (await db()).prepare("DELETE FROM store WHERE key = ?").bind(key).run();
    },
  };
}

export function fileBackend(dir: string): Backend {
  const file = (key: string) => path.join(/* turbopackIgnore: true */ dir, ...key.split("/"));
  const tag = (b: Buffer) => createHash("sha1").update(b).digest("hex");
  const read = (key: string) => readFile(file(key)).catch(() => null);
  let queue: Promise<unknown> = Promise.resolve();
  return {
    async get(key) {
      const data = await read(key);
      return data ? { data, etag: tag(data) } : null;
    },
    // Writes run one at a time, so the check and the write cannot interleave with another request's.
    put(key, data, etag) {
      const run = queue.then(async () => {
        if (etag !== undefined) {
          const now = await read(key);
          if (etag === null ? now : !now || tag(now) !== etag) return false;
        }
        await mkdir(path.dirname(file(key)), { recursive: true });
        await writeFile(file(key), data);
        return true;
      });
      queue = run.catch(() => false);
      return run;
    },
    del: (key) => rm(file(key), { force: true }),
  };
}

const DATA_DIR = process.env.DATA_DIR || path.join(/* turbopackIgnore: true */ process.cwd(), "data");
const cached = globalThis as unknown as { __lpBackend?: Backend };
export const backend = () => (cached.__lpBackend ??= onCloudflare() ? cloudflareBackend() : fileBackend(path.join(DATA_DIR, "store")));

/* ---------- JSON documents ---------- */

export async function readJson<T>(key: string): Promise<{ value: T; etag: string } | null> {
  const r = await backend().get(key);
  return r ? { value: JSON.parse(r.data.toString("utf8")) as T, etag: r.etag } : null;
}

/**
 * Reads a document, lets `change` edit it, and saves it only if nobody else saved it in between;
 * otherwise reads it again and retries, so two admins saving at once never overwrite each other.
 */
export async function updateJson<T, R>(key: string, empty: () => T, change: (value: T) => R): Promise<R> {
  for (let i = 0; i < 8; i++) {
    const doc = await readJson<T>(key);
    const value = doc ? doc.value : empty();
    const result = change(value);
    if (await backend().put(key, JSON.stringify(value), doc ? doc.etag : null)) return result;
    await new Promise((r) => setTimeout(r, 30 + Math.random() * 120));
  }
  throw new Error(`Could not save ${key}: too many changes at once`);
}
