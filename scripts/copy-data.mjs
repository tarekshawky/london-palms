#!/usr/bin/env node
/*
 * Moves the site's content between places.
 *
 *   node scripts/copy-data.mjs
 *     Converts the old SQLite database (data/london-palms.db and data/uploads) into the
 *     file store the site now uses (data/store). Run once, after updating from the SQLite version.
 *
 *   NETLIFY_SITE_ID=... NETLIFY_AUTH_TOKEN=... node scripts/copy-data.mjs --netlify
 *     Uploads everything in data/store to the live site's Netlify Blobs, replacing what is there.
 *     Signed-in sessions are not copied: everyone signs in again.
 */
import { existsSync, mkdirSync, readFileSync, readdirSync, writeFileSync } from "node:fs";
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

async function toNetlify() {
  const { NETLIFY_SITE_ID: siteID, NETLIFY_AUTH_TOKEN: token } = process.env;
  if (!siteID || !token) throw new Error("Set NETLIFY_SITE_ID and NETLIFY_AUTH_TOKEN first.");
  if (!existsSync(path.join(STORE, "settings"))) throw new Error(`Nothing to upload in ${STORE}; run this script without --netlify first.`);
  const { getStore } = await import("@netlify/blobs");
  // NETLIFY_API_URL is only for testing against a local Blobs server; leave it unset.
  const store = getStore({ name: "london-palms", consistency: "strong", siteID, token, apiURL: process.env.NETLIFY_API_URL });
  const keys = [...readdirSync(STORE).filter((k) => k !== "uploads" && k !== "sessions"),
    ...(existsSync(path.join(STORE, "uploads")) ? readdirSync(path.join(STORE, "uploads")).map((f) => `uploads/${f}`) : [])];
  // Settings last: the site treats it as the sign that its content is complete.
  keys.sort((a, b) => (a === "settings") - (b === "settings"));
  for (const key of keys) {
    const bytes = readFileSync(path.join(STORE, ...key.split("/")));
    await store.set(key, new Uint8Array(bytes).buffer);
    console.log(`uploaded ${key}`);
  }
  console.log(`Done: ${keys.length} items are now on Netlify.`);
}

(process.argv.includes("--netlify") ? toNetlify() : fromSqlite()).catch((e) => {
  console.error(e.message);
  process.exit(1);
});
