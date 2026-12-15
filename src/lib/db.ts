import "server-only";
import { cache } from "react";
import type { Admin as AdminRow } from "@/generated/prisma/client";
import type { Brochure } from "./brochure";
import { cleanHeadings, type Headings } from "./headings";
import { hashPassword } from "./password";
import { database } from "./prisma";
import { defaultBrochure, defaultSettings, seedMedia, seedPages } from "./seed";
import { ROLE_PERMS, type Admin, type Inquiry, type Lang, type Media, type Page, type Perm, type Role, type ServiceKey, type Settings } from "./types";

/** The Prisma client, after the database has its tables and starting content. */
export const prisma = async () => {
  const { db } = await database();
  await (boot.__lpSetUp ??= setUp().catch((e) => {
    boot.__lpSetUp = undefined; // try again on the next request
    throw e;
  }));
  return db;
};

const boot = globalThis as unknown as { __lpSetUp?: Promise<void> };

/** Creates the starting content the first time the site runs, and the first admin from ADMIN_EMAIL / ADMIN_PASSWORD. */
async function setUp() {
  const { db } = await database();
  // Settings is written last, so its presence means setting up finished; a failed attempt is simply retried.
  if (!(await db.setting.findUnique({ where: { key: "site" } }))) {
    await db.$transaction([
      db.page.deleteMany(),
      db.page.createMany({
        data: seedPages.map((p, i) => ({ slug: p.slug, position: i, draft: JSON.stringify(p), live: p.published ? JSON.stringify(p) : null })),
      }),
      db.media.createMany({ data: seedMedia.map(([url, name]) => ({ url, name })) }),
      db.setting.create({ data: { key: "site", value: JSON.stringify(defaultSettings) } }),
    ]);
  }
  const { ADMIN_EMAIL, ADMIN_PASSWORD } = process.env;
  if (ADMIN_EMAIL && ADMIN_PASSWORD && (await db.admin.count()) === 0) {
    await db.admin.create({
      data: {
        name: "London Palms Admin", email: ADMIN_EMAIL.toLowerCase(), hash: hashPassword(ADMIN_PASSWORD),
        role: "Super Admin", perms: JSON.stringify(ROLE_PERMS["Super Admin"]),
      },
    });
  }
}

/* ---------- pages ---------- */

export type PageRow = { draft: Page; live: boolean; changed: boolean };

// One query per page render, however many components ask for the pages.
const pageRows = cache(async () => (await prisma()).page.findMany({ orderBy: { position: "asc" } }));

export async function listPages(): Promise<PageRow[]> {
  return (await pageRows()).map((r) => {
    const draft = JSON.parse(r.draft) as Page;
    return { draft, live: r.live !== null, changed: draft.published ? r.live !== r.draft : r.live !== null };
  });
}

export async function getPage(slug: string, version: "live" | "draft"): Promise<Page | null> {
  const row = (await pageRows()).find((r) => r.slug === slug);
  const json = version === "live" ? row?.live : row?.draft;
  return json ? (JSON.parse(json) as Page) : null;
}

export async function livePages(): Promise<Page[]> {
  return (await pageRows()).flatMap((r) => (r.live ? [JSON.parse(r.live) as Page] : []));
}

/* ---------- settings, media, inquiries, admins ---------- */

export const getSettings = cache(async (): Promise<Settings> => {
  const row = await (await prisma()).setting.findUnique({ where: { key: "site" } });
  return { ...defaultSettings, ...(row ? JSON.parse(row.value) : {}) };
});

export const getHeadings = cache(async (): Promise<Headings> => {
  return cleanHeadings(await setting("headings"));
});

async function setting(key: string) {
  const row = await (await prisma()).setting.findUnique({ where: { key } });
  return row && JSON.parse(row.value);
}

export async function saveSetting(key: string, data: unknown) {
  const value = JSON.stringify(data);
  await (await prisma()).setting.upsert({ where: { key }, create: { key, value }, update: { value } });
}

/** The saved brochure. Its set of pages and blocks is fixed, so anything missing comes from the starting one. */
export async function getBrochure(): Promise<Brochure> {
  const saved = (await setting("brochure")) as Brochure | null;
  return defaultBrochure.map((page) => {
    const mine = saved?.find((p) => p.id === page.id);
    return mine ? { ...page, visible: mine.visible, blocks: page.blocks.map((b) => mine.blocks.find((x) => x.id === b.id) ?? b) } : page;
  });
}

/*
 * Each PDF gets a new name, with the current one noted in the database: the file store may go on
 * serving an overwritten file for a minute.
 */
export async function getBrochurePdf(lang: Lang) {
  const name = (await setting(`brochure-${lang}`)) as string | null;
  return name ? ((await getUpload(name))?.data ?? null) : null;
}

export async function saveBrochurePdf(lang: Lang, bytes: Buffer) {
  const old = (await setting(`brochure-${lang}`)) as string | null;
  const name = `brochure-${lang}-${Date.now()}.pdf`;
  await putUpload(name, bytes);
  await saveSetting(`brochure-${lang}`, name);
  if (old) await deleteUpload(old).catch(() => {});
}

export async function listMedia(): Promise<Media[]> {
  const rows = await (await prisma()).media.findMany({ orderBy: [{ uploaded: "desc" }, { id: "desc" }] });
  return rows.map(({ id, url, name, uploaded }) => ({ id, url, name, uploaded }));
}

export async function listInquiries(): Promise<Inquiry[]> {
  const rows = await (await prisma()).inquiry.findMany({ orderBy: { id: "desc" }, take: 500 });
  return rows.map((r) => ({ ...r, lang: r.lang as Lang, service: r.service as ServiceKey, status: r.status as Inquiry["status"], createdAt: r.createdAt.toISOString() }));
}

export const toAdmin = (r: AdminRow): Admin => ({
  id: r.id, name: r.name, email: r.email, role: r.role as Role, perms: JSON.parse(r.perms) as Perm[], active: r.active,
});

export async function listAdmins(): Promise<Admin[]> {
  return (await (await prisma()).admin.findMany({ orderBy: { id: "asc" } })).map(toAdmin);
}

/* ---------- uploaded files (Workers KV) ---------- */

export async function getUpload(name: string) {
  const data = await (await database()).files.get(`uploads/${name}`, "arrayBuffer");
  return data ? { data: Buffer.from(data) } : null;
}
export const putUpload = async (name: string, bytes: Buffer) => (await database()).files.put(`uploads/${name}`, new Uint8Array(bytes).buffer);
export const deleteUpload = async (name: string) => (await database()).files.delete(`uploads/${name}`);
