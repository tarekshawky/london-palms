#!/usr/bin/env node
/*
 * Moves the site's content between places.
 *
 *   node scripts/copy-data.mjs
 *     Converts the old SQLite database (data/london-palms.db and data/uploads) into the
 *     file store the site now uses (data/store). Run once, after updating from the SQLite version.
 *
 *   npx wrangler login
 *   node scripts/copy-data.mjs --cloudflare
 *     Uploads everything in data/store to the live site on Cloudflare (D1 database "london-palms" and
 *     the LP_FILES KV namespace), replacing what is there. Deploy the site once first, so they exist.
 *     Signed-in sessions are not copied: everyone signs in again. Add --local to fill `wrangler dev`'s copy instead.
 */
import { execFileSync } from "node:child_process";
import { existsSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";

const DATA = process.env.DATA_DIR || path.join(process.cwd(), "data");
const STORE = path.join(DATA, "store");

async function fromSqlite() {
  const file = path.join(DATA, "london-palms.db");
  if (!existsSync(file)) throw new Error(`No old database at ${file}`);
  if (existsSync(path.join(STORE, "settings"))) throw new Error(`${STORE} already has content; move it away first if you want to convert again.`);
  const { DatabaseSync } = await import("node:sqlite");
  const db = new DatabaseSync(file, { readOnly: true });
  const all = (sql) => db.prepare(sql).all();

  const pages = all("SELECT slug, draft, live FROM pages ORDER BY pos").map((r) => ({
    slug: r.slug, draft: JSON.parse(r.draft), live: r.live === null ? null : JSON.parse(r.live),
  }));
  const settings = JSON.parse(db.prepare("SELECT value FROM kv WHERE key = 'settings'").get()?.value ?? "{}");
  const list = (items) => ({ next: Math.max(0, ...items.map((i) => i.id)) + 1, items });
  const media = list(all("SELECT * FROM media ORDER BY id").map((r) => ({ id: r.id, url: r.url, name: r.name, uploaded: r.uploaded === 1 })));
  const inquiries = list(all("SELECT * FROM inquiries ORDER BY id").map((r) => ({
    id: r.id, lang: r.lang, name: r.name, email: r.email, phone: r.phone, service: r.service,
    message: r.message, status: r.status, createdAt: r.created_at,
  })));
  const admins = list(all("SELECT * FROM admins ORDER BY id").map((r) => ({
    id: r.id, name: r.name, email: r.email, role: r.role, perms: JSON.parse(r.perms), active: r.active === 1, hash: r.hash, epoch: 0,
  })));

  mkdirSync(path.join(STORE, "uploads"), { recursive: true });
  for (const [key, value] of Object.entries({ pages, media, inquiries, admins, settings }))
    writeFileSync(path.join(STORE, key), JSON.stringify(value));
  const uploads = path.join(DATA, "uploads");
  const files = existsSync(uploads) ? readdirSync(uploads) : [];
  for (const f of files) writeFileSync(path.join(STORE, "uploads", f), readFileSync(path.join(uploads, f)));
  console.log(`Converted ${pages.length} pages, ${media.items.length} media, ${inquiries.items.length} inquiries, ${admins.items.length} admins and ${files.length} uploaded files into ${STORE}.`);
}

async function toCloudflare() {
  if (!existsSync(path.join(STORE, "settings"))) throw new Error(`Nothing to upload in ${STORE}; run this script without --cloudflare first.`);
  const where = process.argv.includes("--local") ? "--local" : "--remote";
  const wrangler = (...args) => execFileSync("npx", ["wrangler", ...args, where], { stdio: "inherit" });
  const q = (v) => `'${v.replaceAll("'", "''")}'`;
  // Settings last: the site treats it as the sign that its content is complete.
  const docs = readdirSync(STORE).filter((k) => k !== "uploads" && k !== "sessions").sort((a, b) => (a === "settings") - (b === "settings"));
  const sql = [
    "CREATE TABLE IF NOT EXISTS store (key TEXT PRIMARY KEY, value TEXT NOT NULL, etag TEXT NOT NULL);",
    ...docs.map((k) => `INSERT INTO store (key, value, etag) VALUES (${q(k)}, ${q(readFileSync(path.join(STORE, k), "utf8"))}, ${q(crypto.randomUUID())})
      ON CONFLICT (key) DO UPDATE SET value = excluded.value, etag = excluded.etag;`),
  ].join("\n");
  const file = path.join(mkdtempSync(path.join(tmpdir(), "lp-")), "content.sql");
  writeFileSync(file, sql);
  wrangler("d1", "execute", "london-palms", "--file", file, "--yes");
  const uploads = existsSync(path.join(STORE, "uploads")) ? readdirSync(path.join(STORE, "uploads")) : [];
  for (const f of uploads) wrangler("kv", "key", "put", `uploads/${f}`, "--path", path.join(STORE, "uploads", f), "--binding", "LP_FILES");
  console.log(`Done: ${docs.join(", ")} and ${uploads.length} uploaded files are now on Cloudflare${where === "--local" ? " (local copy)" : ""}.`);
}

(process.argv.includes("--cloudflare") ? toCloudflare() : fromSqlite()).catch((e) => {
  console.error(e.message);
  process.exit(1);
});
