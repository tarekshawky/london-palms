#!/usr/bin/env node
/*
 * Copies the content saved in data/store (pages, settings, media, inquiries, admins and uploaded images,
 * as the site kept them before it moved to Prisma) into the D1 database, replacing what is there.
 *
 *   node scripts/copy-data.mjs --local     into the local database that `npm run dev` and `npm run preview` use
 *   npx wrangler login
 *   node scripts/copy-data.mjs --remote    into the live database on Cloudflare (deploy the site once first)
 *
 * Signed-in sessions are not copied: everyone signs in again.
 */
import { execFileSync } from "node:child_process";
import { existsSync, mkdtempSync, readFileSync, readdirSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";

const where = process.argv.includes("--remote") ? "--remote" : process.argv.includes("--local") ? "--local" : null;
if (!where) throw new Error("Say where to copy to: --local or --remote");
const STORE = path.join(process.env.DATA_DIR || path.join(process.cwd(), "data"), "store");
const doc = (k) => (existsSync(path.join(STORE, k)) ? JSON.parse(readFileSync(path.join(STORE, k), "utf8")) : null);
if (!doc("settings")) throw new Error(`No content to copy in ${STORE}.`);
const wrangler = (...args) => execFileSync("npx", ["wrangler", ...args, where], { stdio: "inherit" });

const q = (v) => (v === null || v === undefined ? "NULL" : typeof v === "number" ? String(v) : typeof v === "boolean" ? (v ? "1" : "0") : `'${String(v).replaceAll("'", "''")}'`);
const insert = (table, rows) => rows.map((r) => `INSERT INTO "${table}" (${Object.keys(r).map((k) => `"${k}"`).join(", ")}) VALUES (${Object.values(r).map(q).join(", ")});`);
// Dates in the format Prisma's D1 adapter writes them.
const date = (d) => new Date(d).toISOString().replace("Z", "+00:00");

const pages = doc("pages") ?? [];
const sql = [
  ...["Session", "Admin", "Inquiry", "Media", "Page"].map((t) => `DELETE FROM "${t}";`),
  // The heading sizes and colours (key "headings") are kept.
  `DELETE FROM "Setting" WHERE "key" = 'site';`,
  ...insert("Page", pages.map((p, i) => ({ slug: p.slug, position: i, draft: JSON.stringify(p.draft), live: p.live ? JSON.stringify(p.live) : null }))),
  ...insert("Media", (doc("media")?.items ?? []).map((m) => ({ id: m.id, url: m.url, name: m.name, uploaded: m.uploaded, createdAt: date(Date.now()) }))),
  ...insert("Inquiry", (doc("inquiries")?.items ?? []).map((i) => ({
    id: i.id, lang: i.lang, name: i.name, email: i.email, phone: i.phone, service: i.service, message: i.message, status: i.status, createdAt: date(i.createdAt),
  }))),
  ...insert("Admin", (doc("admins")?.items ?? []).map((a) => ({ id: a.id, name: a.name, email: a.email, hash: a.hash, role: a.role, perms: JSON.stringify(a.perms), active: a.active }))),
  // Settings last: the site treats it as the sign that its content is complete.
  ...insert("Setting", [{ key: "site", value: JSON.stringify(doc("settings")) }]),
].join("\n");

wrangler("d1", "migrations", "apply", "london-palms");
const file = path.join(mkdtempSync(path.join(tmpdir(), "lp-")), "content.sql");
writeFileSync(file, sql);
wrangler("d1", "execute", "london-palms", "--file", file, "--yes");
const uploads = existsSync(path.join(STORE, "uploads")) ? readdirSync(path.join(STORE, "uploads")) : [];
for (const f of uploads) wrangler("kv", "key", "put", `uploads/${f}`, "--path", path.join(STORE, "uploads", f), "--binding", "LP_FILES");
console.log(`Done: ${pages.length} pages and ${uploads.length} uploaded files copied (${where.slice(2)}).`);
