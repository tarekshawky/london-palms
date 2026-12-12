import "server-only";
import { mkdirSync } from "node:fs";
import path from "node:path";
import { DatabaseSync } from "node:sqlite";
import { hashPassword } from "./password";
import { defaultSettings, seedMedia, seedPages } from "./seed";
import { ROLE_PERMS, type Admin, type Inquiry, type Lang, type Media, type Page, type Perm, type Role, type ServiceKey, type Settings } from "./types";

export const DATA_DIR = process.env.DATA_DIR || path.join(/* turbopackIgnore: true */ process.cwd(), "data");
export const UPLOAD_DIR = path.join(DATA_DIR, "uploads");

function open() {
  mkdirSync(UPLOAD_DIR, { recursive: true });
  const db = new DatabaseSync(path.join(DATA_DIR, "london-palms.db"));
  db.exec(`
    PRAGMA busy_timeout = 5000;
    PRAGMA journal_mode = WAL;
    PRAGMA foreign_keys = ON;
    CREATE TABLE IF NOT EXISTS pages (slug TEXT PRIMARY KEY, pos INTEGER NOT NULL, draft TEXT NOT NULL, live TEXT);
    CREATE TABLE IF NOT EXISTS kv (key TEXT PRIMARY KEY, value TEXT NOT NULL);
    CREATE TABLE IF NOT EXISTS media (id INTEGER PRIMARY KEY, url TEXT UNIQUE NOT NULL, name TEXT NOT NULL, uploaded INTEGER NOT NULL);
    CREATE TABLE IF NOT EXISTS inquiries (
      id INTEGER PRIMARY KEY, lang TEXT NOT NULL, name TEXT NOT NULL, email TEXT NOT NULL, phone TEXT NOT NULL,
      service TEXT NOT NULL, message TEXT NOT NULL, status TEXT NOT NULL DEFAULT 'pending', created_at TEXT NOT NULL
    );
    CREATE TABLE IF NOT EXISTS admins (
      id INTEGER PRIMARY KEY, name TEXT NOT NULL, email TEXT UNIQUE NOT NULL, hash TEXT NOT NULL,
      role TEXT NOT NULL, perms TEXT NOT NULL, active INTEGER NOT NULL DEFAULT 1
    );
    CREATE TABLE IF NOT EXISTS sessions (
      token_hash TEXT PRIMARY KEY, admin_id INTEGER NOT NULL REFERENCES admins(id) ON DELETE CASCADE, expires INTEGER NOT NULL
    );
  `);

  // First run only, so pages deleted in the dashboard stay deleted.
  if (!db.prepare("SELECT 1 FROM kv WHERE key = 'settings'").get()) {
    seedPages.forEach((p, i) => {
      const json = JSON.stringify(p);
      db.prepare("INSERT OR IGNORE INTO pages VALUES (?, ?, ?, ?)").run(p.slug, i, json, p.published ? json : null);
    });
    for (const [url, name] of seedMedia) db.prepare("INSERT OR IGNORE INTO media (url, name, uploaded) VALUES (?, ?, 0)").run(url, name);
    db.prepare("INSERT OR IGNORE INTO kv VALUES ('settings', ?)").run(JSON.stringify(defaultSettings));
  }
  // Adding and deleting pages and blocks became separate permissions: give them to the admins who could already do so.
  if (!db.prepare("SELECT 1 FROM kv WHERE key = 'perms-v2'").get()) {
    for (const a of db.prepare("SELECT id, perms FROM admins").all() as { id: number; perms: string }[]) {
      const perms = JSON.parse(a.perms) as string[];
      if (perms.includes("edit") && !perms.includes("create")) perms.push("create");
      if (perms.includes("publish") && !perms.includes("delete")) perms.push("delete");
      db.prepare("UPDATE admins SET perms = ? WHERE id = ?").run(JSON.stringify(perms), a.id);
    }
    db.prepare("INSERT INTO kv VALUES ('perms-v2', '1')").run();
  }
  // Client inquiries became a permission; everyone could see them before.
  if (!db.prepare("SELECT 1 FROM kv WHERE key = 'perms-v3'").get()) {
    for (const a of db.prepare("SELECT id, perms FROM admins").all() as { id: number; perms: string }[]) {
      const perms = JSON.parse(a.perms) as string[];
      if (!perms.includes("inquiries")) db.prepare("UPDATE admins SET perms = ? WHERE id = ?").run(JSON.stringify([...perms, "inquiries"]), a.id);
    }
    db.prepare("INSERT INTO kv VALUES ('perms-v3', '1')").run();
  }
  const { ADMIN_EMAIL, ADMIN_PASSWORD } = process.env;
  if (ADMIN_EMAIL && ADMIN_PASSWORD && !db.prepare("SELECT 1 FROM admins").get()) {
    db.prepare("INSERT OR IGNORE INTO admins (name, email, hash, role, perms) VALUES (?, ?, ?, ?, ?)").run(
      "London Palms Admin", ADMIN_EMAIL.toLowerCase(), hashPassword(ADMIN_PASSWORD), "Super Admin", JSON.stringify(ROLE_PERMS["Super Admin"]),
    );
  }
  return db;
}

const store = globalThis as unknown as { __lpDb?: DatabaseSync };
export const db = () => (store.__lpDb ??= open());

/* ---------- pages ---------- */

export type PageRow = { draft: Page; live: boolean; changed: boolean };

export function listPages(): PageRow[] {
  const rows = db().prepare("SELECT draft, live FROM pages ORDER BY pos").all() as { draft: string; live: string | null }[];
  return rows.map((r) => {
    const draft = JSON.parse(r.draft) as Page;
    return { draft, live: r.live !== null, changed: draft.published ? r.live !== r.draft : r.live !== null };
  });
}

export function getPage(slug: string, version: "live" | "draft"): Page | null {
  const row = db().prepare("SELECT draft, live FROM pages WHERE slug = ?").get(slug) as { draft: string; live: string | null } | undefined;
  const json = version === "live" ? row?.live : row?.draft;
  return json ? (JSON.parse(json) as Page) : null;
}

export function livePages(): Page[] {
  const rows = db().prepare("SELECT live FROM pages WHERE live IS NOT NULL ORDER BY pos").all() as { live: string }[];
  return rows.map((r) => JSON.parse(r.live) as Page);
}

/* ---------- settings, media, inquiries, admins ---------- */

export function getSettings(): Settings {
  const row = db().prepare("SELECT value FROM kv WHERE key = 'settings'").get() as { value: string } | undefined;
  return { ...defaultSettings, ...(row ? JSON.parse(row.value) : {}) };
}

export function listMedia(): Media[] {
  const rows = db().prepare("SELECT * FROM media ORDER BY uploaded DESC, id DESC").all() as { id: number; url: string; name: string; uploaded: number }[];
  return rows.map((r) => ({ id: r.id, url: r.url, name: r.name, uploaded: r.uploaded === 1 }));
}

export function listInquiries(): Inquiry[] {
  const rows = db().prepare("SELECT * FROM inquiries ORDER BY id DESC LIMIT 500").all() as Record<string, string | number>[];
  return rows.map((r) => ({
    id: Number(r.id), lang: r.lang as Lang, name: String(r.name), email: String(r.email), phone: String(r.phone),
    service: r.service as ServiceKey, message: String(r.message), status: r.status as Inquiry["status"], createdAt: String(r.created_at),
  }));
}

type AdminRow = { id: number; name: string; email: string; role: string; perms: string; active: number };
export const toAdmin = (r: AdminRow): Admin => ({
  id: r.id, name: r.name, email: r.email, role: r.role as Role, perms: JSON.parse(r.perms) as Perm[], active: r.active === 1,
});

export function listAdmins(): Admin[] {
  return (db().prepare("SELECT id, name, email, role, perms, active FROM admins ORDER BY id").all() as AdminRow[]).map(toAdmin);
}
