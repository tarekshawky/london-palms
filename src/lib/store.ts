import "server-only";
import { createHash } from "node:crypto";
import { mkdir, readFile, rm, writeFile } from "node:fs/promises";
import path from "node:path";
import { getStore } from "@netlify/blobs";

/**
 * Where the site keeps its data. On Netlify the disk is read-only, so everything goes to Netlify Blobs;
 * anywhere else (npm run dev, a server with a disk) it is plain files under DATA_DIR.
 * `put` with `etag` only writes if the value is unchanged since it was read; `etag: null` only if it does not exist yet.
 */
export interface Backend {
  get(key: string): Promise<{ data: Buffer; etag: string } | null>;
  put(key: string, data: string | Buffer, etag?: string | null): Promise<boolean>;
  del(key: string): Promise<void>;
}

const onNetlify = () => Boolean((globalThis as { netlifyBlobsContext?: unknown }).netlifyBlobsContext || process.env.NETLIFY_BLOBS_CONTEXT);

export const STORE_NAME = "london-palms";

// Storage calls go through the original fetch, not Next.js' caching wrapper, and each response is read in full
// before Blobs sees it: inside the Next.js server, cancelling an unread response body (which Blobs does on 404)
// can wait forever and hang the page.
const plainFetch: typeof fetch = async (input, init) => {
  const raw = (globalThis.fetch as typeof fetch & { _nextOriginalFetch?: typeof fetch })._nextOriginalFetch ?? globalThis.fetch;
  const res = await raw(input, init);
  const body = [101, 204, 205, 304].includes(res.status) ? null : await res.arrayBuffer();
  return new Response(body, { status: res.status, statusText: res.statusText, headers: res.headers });
};

export function blobsBackend(options?: { siteID: string; token: string }): Backend {
  const store = getStore({ name: STORE_NAME, consistency: "strong", fetch: plainFetch, ...options });
  return {
    async get(key) {
      const r = await store.getWithMetadata(key, { type: "arrayBuffer" });
      return r ? { data: Buffer.from(r.data), etag: r.etag ?? "" } : null;
    },
    async put(key, data, etag) {
      const body = typeof data === "string" ? data : new Uint8Array(data).buffer;
      const cond = etag === null ? { onlyIfNew: true } : etag ? { onlyIfMatch: etag } : {};
      return (await store.set(key, body, cond)).modified;
    },
    del: (key) => store.delete(key),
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
export const backend = () => (cached.__lpBackend ??= onNetlify() ? blobsBackend() : fileBackend(path.join(DATA_DIR, "store")));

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
