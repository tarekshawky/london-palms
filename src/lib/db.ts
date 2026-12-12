import "server-only";
import { cache } from "react";
import { hashPassword } from "./password";
import { defaultSettings, seedMedia, seedPages } from "./seed";
import { backend, readJson, updateJson } from "./store";
import { ROLE_PERMS, type Admin, type Inquiry, type Media, type Page, type Settings } from "./types";

/*
 * The site's data, as a few JSON documents:
 *   pages      every page in menu order, with its draft and (once published) live version
 *   settings   site-wide settings
 *   media      the media library; the uploaded files themselves are under uploads/<name>
 *   inquiries  messages from the contact form
 *   admins     dashboard accounts, with password hashes
 *   sessions/<sha256 of token>   one per signed-in browser
 */

export type PageRec = { slug: string; draft: Page; live: Page | null };
export type AdminRec = Admin & { hash: string; epoch: number };
type List<T> = { next: number; items: T[] };

export type Docs = {
  pages: PageRec[];
  settings: Settings;
  media: List<Media>;
  inquiries: List<Inquiry>;
  admins: List<AdminRec>;
};

const empty: { [K in keyof Docs]: () => Docs[K] } = {
  pages: () => [],
  settings: () => ({ ...defaultSettings }),
  media: () => ({ next: 1, items: [] }),
  inquiries: () => ({ next: 1, items: [] }),
  admins: () => ({ next: 1, items: [] }),
};

/** Creates the starting content the first time the site runs, and the first admin from ADMIN_EMAIL / ADMIN_PASSWORD. */
async function setUp() {
  if (!(await readJson("settings"))) {
    // Pages and media first: settings is the marker that setting up finished, so a failed attempt is retried.
    await updateJson("pages", empty.pages, (pages) => {
      if (!pages.length) for (const p of seedPages) pages.push({ slug: p.slug, draft: p, live: p.published ? p : null });
    });
    await updateJson("media", empty.media, (m) => {
      if (!m.items.length) for (const [url, name] of seedMedia) m.items.push({ id: m.next++, url, name, uploaded: false });
    });
    await backend().put("settings", JSON.stringify(defaultSettings), null);
  }
  const { ADMIN_EMAIL, ADMIN_PASSWORD } = process.env;
  if (ADMIN_EMAIL && ADMIN_PASSWORD && !(await readJson<Docs["admins"]>("admins"))?.value.items.length) {
    const hash = hashPassword(ADMIN_PASSWORD);
    await updateJson("admins", empty.admins, (a) => {
      if (a.items.length) return;
      a.items.push({
        id: a.next++, name: "London Palms Admin", email: ADMIN_EMAIL.toLowerCase(), hash,
        role: "Super Admin", perms: [...ROLE_PERMS["Super Admin"]], active: true, epoch: 0,
      });
    });
  }
}

const boot = globalThis as unknown as { __lpSetUp?: Promise<void> };
function ready() {
  boot.__lpSetUp ??= setUp().catch((e) => {
    boot.__lpSetUp = undefined; // try again on the next request
    throw e;
  });
  return boot.__lpSetUp;
}

/** Reads a document fresh from storage. */
export async function read<K extends keyof Docs>(key: K): Promise<Docs[K]> {
  await ready();
  return (await readJson<Docs[K]>(key))?.value ?? empty[key]();
}

/** Changes a document safely; see updateJson. `change` may run more than once, so it must only edit the value. */
export async function update<K extends keyof Docs, R>(key: K, change: (value: Docs[K]) => R): Promise<R> {
  await ready();
  return updateJson(key, empty[key], change);
}

// One read per document per page render, however many components ask for it.
const view = cache(<K extends keyof Docs>(key: K) => read(key));

/* ---------- pages ---------- */

export type PageRow = { draft: Page; live: boolean; changed: boolean };

const same = (a: Page | null, b: Page) => a !== null && JSON.stringify(a) === JSON.stringify(b);

export async function listPages(): Promise<PageRow[]> {
  return (await view("pages")).map((r) => ({
    draft: r.draft, live: r.live !== null, changed: r.draft.published ? !same(r.live, r.draft) : r.live !== null,
  }));
}

export async function getPage(slug: string, version: "live" | "draft"): Promise<Page | null> {
  const row = (await view("pages")).find((r) => r.slug === slug);
  return (version === "live" ? row?.live : row?.draft) ?? null;
}

export async function livePages(): Promise<Page[]> {
  return (await view("pages")).flatMap((r) => (r.live ? [r.live] : []));
}

/* ---------- settings, media, inquiries, admins ---------- */

export async function getSettings(): Promise<Settings> {
  return { ...defaultSettings, ...(await view("settings")) };
}

export async function listMedia(): Promise<Media[]> {
  return [...(await view("media")).items].sort((a, b) => Number(b.uploaded) - Number(a.uploaded) || b.id - a.id);
}

export async function listInquiries(): Promise<Inquiry[]> {
  return [...(await view("inquiries")).items].sort((a, b) => b.id - a.id).slice(0, 500);
}

export const toAdmin = ({ id, name, email, role, perms, active }: AdminRec): Admin => ({ id, name, email, role, perms, active });

export async function listAdmins(): Promise<Admin[]> {
  return (await view("admins")).items.map(toAdmin);
}

/* ---------- uploaded files ---------- */

export const getUpload = (name: string) => backend().get(`uploads/${name}`);
export const putUpload = (name: string, bytes: Buffer) => backend().put(`uploads/${name}`, bytes);
export const deleteUpload = (name: string) => backend().del(`uploads/${name}`);
