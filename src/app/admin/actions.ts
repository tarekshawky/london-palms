"use server";

import { randomBytes } from "node:crypto";
import { revalidatePath } from "next/cache";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { currentAdmin, endSession, startSession } from "@/lib/auth";
import { brochureHtml, FIXED_PAGES, type Brochure } from "@/lib/brochure";
import { deleteUpload, getBrochure, getSettings, prisma, putUpload, saveBrochurePdf, saveSetting } from "@/lib/db";
import { cleanHeadings, type Headings } from "@/lib/headings";
import { hashPassword, verifyPassword } from "@/lib/password";
import { printPdf } from "@/lib/prisma";
import { allow, clearLimit } from "@/lib/rate-limit";
import { defaultBrochure, defaultSettings, emptyBlockText } from "@/lib/seed";
import {
  BLOCK_TYPES, isLang, PERMS, ROLES,
  type Admin, type Block, type BlockText, type ErrorCode, type Lang, type Page, type PageText, type Perm, type Result, type Role, type Settings,
} from "@/lib/types";

class ActionError extends Error {
  constructor(public code: ErrorCode) { super(code); }
}
const fail = (code: ErrorCode): never => { throw new ActionError(code); };

/** Every dashboard action goes through here: checks the session and permission, then refreshes the dashboard. */
async function guarded<T extends object>(perm: Perm | null, run: (me: Admin) => Promise<T> | T): Promise<Result<T>> {
  const me = await currentAdmin();
  if (!me) return { ok: false, error: "auth" };
  if (perm && !me.perms.includes(perm)) return { ok: false, error: "perm" };
  try {
    const data = await run(me);
    revalidatePath("/admin");
    return { ok: true, ...data };
  } catch (e) {
    if (e instanceof ActionError) return { ok: false, error: e.code };
    throw e;
  }
}

const str = (v: unknown, max: number) => (typeof v === "string" ? v.trim().slice(0, max) : "");
const isImage = (v: string) => /^\/(media|images)\/[\w.-]+$/.test(v);
const isEmail = (v: string) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v);

/* ---------- session ---------- */

export async function login(_prev: ErrorCode | null, form: FormData): Promise<ErrorCode | null> {
  const email = str(form.get("email"), 200).toLowerCase();
  const password = String(form.get("password") ?? "").slice(0, 200);
  if (!allow(`login:${email}`, 8, 15 * 60_000)) return "rate";
  const row = await (await prisma()).admin.findFirst({ where: { email, active: true } });
  // Hash even when the account is unknown, so response time does not reveal which emails exist.
  const valid = verifyPassword(password, row?.hash ?? hashPassword("-"));
  if (!row || !valid) return "credentials";
  clearLimit(`login:${email}`);
  await startSession(row.id);
  redirect("/admin");
}

export async function logout() {
  await endSession();
  redirect("/admin/login");
}

export async function changePassword(current: string, next: string) {
  return guarded(null, async (me) => {
    const db = await prisma();
    const row = (await db.admin.findUnique({ where: { id: me.id } })) ?? fail("auth");
    if (typeof next !== "string" || next.length < 10 || next.length > 200) fail("invalid");
    if (!allow(`pw:${me.id}`, 8, 15 * 60_000)) fail("rate");
    if (!verifyPassword(String(current), row.hash)) fail("credentials");
    // Signs out every other browser using this account.
    await db.$transaction([
      db.admin.update({ where: { id: me.id }, data: { hash: hashPassword(next) } }),
      db.session.deleteMany({ where: { adminId: me.id } }),
    ]);
    await startSession(me.id);
    return {};
  });
}

/* ---------- pages ---------- */

function cleanBlock(b: Partial<Block>): Block {
  const text = (t?: Partial<BlockText>): BlockText => ({
    eyebrow: str(t?.eyebrow, 200), title: str(t?.title, 300), body: str(t?.body, 5000), cta: str(t?.cta, 100), items: str(t?.items, 8000),
  });
  const type = BLOCK_TYPES.find((x) => x === b.type) ?? fail("invalid");
  if (!/^[a-z0-9-]{1,40}$/.test(String(b.id))) fail("invalid");
  const image = (v: unknown) => (isImage(str(v, 200)) ? str(v, 200) : "");
  return {
    id: String(b.id), type, visible: b.visible === true, image: image(b.image),
    en: text(b.en), ar: text(b.ar),
    ...((type === "gallery" || type === "portfolio") && { images: (Array.isArray(b.images) ? b.images : []).slice(0, 40).map(image) }),
  };
}

function cleanPage(slug: string, p: Partial<Page>): Page {
  const text = (t?: Partial<PageText>): PageText => ({
    badge: str(t?.badge, 200), headline: str(t?.headline, 300), body: str(t?.body, 3000), cta1: str(t?.cta1, 100), cta2: str(t?.cta2, 100),
    seoTitle: str(t?.seoTitle, 200), seoDesc: str(t?.seoDesc, 500),
  });
  if (!Array.isArray(p.blocks) || p.blocks.length > 40) fail("invalid");
  return {
    slug, titleEn: str(p.titleEn, 100), titleAr: str(p.titleAr, 100), published: slug === "home" || p.published === true,
    ...(p.nav === true && { nav: true }),
    ...(p.footer === false && { footer: false }),
    ...(p.noindex === true && { noindex: true }),
    ...(isImage(str(p.ogImage, 200)) && { ogImage: str(p.ogImage, 200) }),
    en: text(p.en), ar: text(p.ar), blocks: p.blocks!.map(cleanBlock),
  };
}

export async function savePage(page: Page) {
  return guarded("edit", async (me) => {
    const slug = String(page?.slug);
    const next = cleanPage(slug, page);
    const db = await prisma();
    const row = (await db.page.findUnique({ where: { slug } })) ?? fail("invalid");
    const before = JSON.parse(row.draft) as Page;
    const had = new Set(before.blocks.map((b) => b.id));
    const has = new Set(next.blocks.map((b) => b.id));
    if (next.blocks.some((b) => !had.has(b.id)) && !me.perms.includes("create")) fail("perm");
    if (before.blocks.some((b) => !has.has(b.id)) && !me.perms.includes("delete")) fail("perm");
    await db.page.update({ where: { slug }, data: { draft: JSON.stringify(next) } });
    return {};
  });
}

export async function createPage(titleEn: string, titleAr: string, rawSlug: string, nav: boolean) {
  return guarded("create", async () => {
    const en = str(titleEn, 100);
    const ar = str(titleAr, 100);
    const slug = str(rawSlug, 60).toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
    if (!en || !ar || !slug) fail("invalid");
    const text = (t: string, cta1: string, cta2: string): PageText => ({ badge: "", headline: t, body: "", cta1, cta2, seoTitle: `${t} — London Palms`, seoDesc: "" });
    const page: Page = {
      slug, titleEn: en, titleAr: ar, published: false, ...(nav === true && { nav: true }),
      en: text(en, "Request Consultation", "Our Services"),
      ar: text(ar, "اطلب استشارة", "خدماتنا"),
      blocks: [{ id: "hero", type: "hero", visible: true, image: "", en: emptyBlockText("Hero"), ar: emptyBlockText("القسم الرئيسي") }],
    };
    const db = await prisma();
    if (await db.page.findUnique({ where: { slug } })) fail("exists");
    const last = await db.page.aggregate({ _max: { position: true } });
    await db.page.create({ data: { slug, position: (last._max.position ?? 0) + 1, draft: JSON.stringify(page) } });
    return { page };
  });
}

export async function deletePage(slug: string) {
  return guarded("delete", async () => {
    if (slug === "home") fail("invalid");
    await (await prisma()).page.deleteMany({ where: { slug: String(slug) } });
    return {};
  });
}

/** Moves a page one place up or down; this is also its order in the navbar. Home always stays first. */
export async function movePage(slug: string, dir: -1 | 1) {
  return guarded("edit", async () => {
    const db = await prisma();
    const slugs = (await db.page.findMany({ orderBy: { position: "asc" }, select: { slug: true } })).map((p) => p.slug).filter((s) => s !== "home");
    const from = slugs.indexOf(String(slug));
    const to = from + (dir === 1 ? 1 : -1);
    if (from < 0 || to < 0 || to >= slugs.length) fail("invalid");
    [slugs[from], slugs[to]] = [slugs[to], slugs[from]];
    await db.$transaction(["home", ...slugs].map((s, i) => db.page.updateMany({ where: { slug: s }, data: { position: i } })));
    return {};
  });
}

export async function publishAll() {
  return guarded("publish", async () => {
    const db = await prisma();
    const rows = await db.page.findMany({ select: { slug: true, draft: true } });
    await db.$transaction(rows.map((r) => db.page.update({
      where: { slug: r.slug }, data: { live: (JSON.parse(r.draft) as Page).published ? r.draft : null },
    })));
    return {};
  });
}

/* ---------- media ---------- */

function sniff(b: Buffer) {
  if (b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff) return "jpg";
  if (b.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]))) return "png";
  if (b.toString("latin1", 0, 4) === "RIFF" && b.toString("latin1", 8, 12) === "WEBP") return "webp";
  if (b.subarray(0, 4).equals(Buffer.from([0, 0, 1, 0]))) return "ico";
  return null;
}

export async function uploadMedia(form: FormData) {
  return guarded("media", async () => {
    const file = form.get("file");
    if (!(file instanceof File) || file.size === 0 || file.size > 5 * 1024 * 1024) return fail("file");
    const bytes = Buffer.from(await file.arrayBuffer());
    const ext = sniff(bytes);
    if (!ext) return fail("file");
    const name = `${randomBytes(12).toString("hex")}.${ext}`;
    await putUpload(name, bytes);
    const url = `/media/${name}`;
    await (await prisma()).media.create({ data: { url, name: str(file.name, 120) || "Image", uploaded: true } });
    return { url };
  });
}

export async function deleteMedia(id: number) {
  return guarded("media", async () => {
    const db = await prisma();
    const row = await db.media.findFirst({ where: { id: Number(id), uploaded: true } });
    if (!row) return fail("invalid");
    // Matches the quoted URL, so /media/ab.jpg is not mistaken for part of a longer name.
    const quoted = JSON.stringify(row.url);
    const pages = await db.page.findMany({ select: { draft: true, live: true } });
    if (pages.some((p) => p.draft.includes(quoted) || p.live?.includes(quoted)) || JSON.stringify([await getSettings(), await getBrochure()]).includes(quoted)) fail("inUse");
    await db.media.delete({ where: { id: row.id } });
    await deleteUpload(row.url.slice("/media/".length)).catch(() => {});
    return {};
  });
}

/* ---------- inquiries ---------- */

export async function setInquiryStatus(id: number, status: "pending" | "replied") {
  return guarded("inquiries", async () => {
    await (await prisma()).inquiry.updateMany({ where: { id: Number(id) }, data: { status: status === "replied" ? "replied" : "pending" } });
    return {};
  });
}

export async function deleteInquiry(id: number) {
  return guarded("inquiries", async () => {
    await (await prisma()).inquiry.deleteMany({ where: { id: Number(id) } });
    return {};
  });
}

/* ---------- settings ---------- */

function siteOrigin(v: string) {
  const url = URL.parse(/^https?:\/\//i.test(v) ? v : `https://${v}`);
  return url ? url.origin : fail("invalid");
}

export async function saveSettings(input: Settings) {
  return guarded("publish", async () => {
    const s = { ...defaultSettings };
    for (const k of Object.keys(s) as (keyof Settings)[]) s[k] = str(input?.[k], 300);
    if (!isImage(s.logo) || !isImage(s.favicon) || !isEmail(s.email)) fail("invalid");
    for (const k of ["instagram", "linkedin", "x", "youtube"] as const) if (s[k] && !/^https?:\/\//i.test(s[k])) fail("invalid");
    if (s.ogImage && !isImage(s.ogImage)) fail("invalid");
    if (s.siteUrl) s.siteUrl = siteOrigin(s.siteUrl);
    for (const k of ["googleVerification", "bingVerification"] as const) {
      // Accepts either the bare code or the whole <meta> tag.
      s[k] = /content=["']([^"']+)/.exec(s[k])?.[1] ?? s[k];
      if (s[k] && !/^[\w-]{1,100}$/.test(s[k])) fail("invalid");
    }
    const value = JSON.stringify(s);
    await (await prisma()).setting.upsert({ where: { key: "site" }, create: { key: "site", value }, update: { value } });
    return {};
  });
}

export async function saveHeadings(input: Headings) {
  return guarded("publish", async () => {
    await saveSetting("headings", cleanHeadings(input));
    return {};
  });
}

/* ---------- brochure ---------- */

export async function saveBrochure(input: Brochure) {
  return guarded("publish", async () => {
    if (!Array.isArray(input)) fail("invalid");
    const next = defaultBrochure.map((page) => {
      const given = input.find((p) => p?.id === page.id);
      const blocks = page.blocks.map((b) => ({ ...cleanBlock({ ...(given?.blocks?.find((x) => x?.id === b.id) ?? fail("invalid")), type: b.type }), visible: true }));
      return { id: page.id, visible: FIXED_PAGES.includes(page.id) || given?.visible === true, blocks };
    });
    await saveSetting("brochure", next);
    return {};
  });
}

/** Makes the PDF visitors download, in one language, from the saved brochure. */
export async function makeBrochure(lang: Lang) {
  return guarded("publish", async () => {
    if (!isLang(lang)) return fail("invalid");
    // Photos load from the address the dashboard is open on; the public domain may not be connected yet.
    const host = (await headers()).get("host") ?? fail("invalid");
    const base = `${/^(localhost|127\.)/.test(host) ? "http" : "https"}://${host}`;
    const res = await printPdf(brochureHtml(await getBrochure(), await getSettings(), lang, base));
    const pdf = Buffer.from(await res.arrayBuffer());
    if (!res.ok || pdf.subarray(0, 5).toString() !== "%PDF-") {
      console.error(`Brochure (${lang}) failed: ${res.status} ${pdf.subarray(0, 500).toString()}`);
      fail("pdf");
    }
    await saveBrochurePdf(lang, pdf);
    return {};
  });
}

/* ---------- admins ---------- */

const newPassword = () => randomBytes(9).toString("base64url");

/** The password is returned once, to be passed on to the new admin; only its hash is stored. */
export async function addAdmin(input: { name: string; email: string; role: Role; perms: Perm[] }) {
  return guarded("admins", async () => {
    const name = str(input?.name, 120);
    const email = str(input?.email, 200).toLowerCase();
    const role = ROLES.find((r) => r === input?.role);
    if (!name || !isEmail(email) || !role || !Array.isArray(input.perms)) return fail("invalid");
    const db = await prisma();
    if (await db.admin.findUnique({ where: { email } })) fail("exists");
    const password = newPassword();
    const perms = PERMS.filter((p) => input.perms.includes(p));
    await db.admin.create({ data: { name, email, hash: hashPassword(password), role, perms: JSON.stringify(perms) } });
    return { email, password };
  });
}

/** Changes another admin's name, role and permissions; they apply from that admin's next action. */
export async function updateAdmin(id: number, input: { name: string; role: Role; perms: Perm[] }) {
  return guarded("admins", async (me) => {
    if (id === me.id) fail("self");
    const name = str(input?.name, 120);
    const role = ROLES.find((r) => r === input?.role);
    if (!name || !role || !Array.isArray(input.perms)) return fail("invalid");
    const perms = PERMS.filter((p) => input.perms.includes(p));
    const { count } = await (await prisma()).admin.updateMany({ where: { id: Number(id) }, data: { name, role, perms: JSON.stringify(perms) } });
    if (!count) fail("invalid");
    return {};
  });
}

export async function resetAdminPassword(id: number) {
  return guarded("admins", async (me) => {
    if (id === me.id) fail("self");
    const db = await prisma();
    const row = (await db.admin.findUnique({ where: { id: Number(id) } })) ?? fail("invalid");
    const password = newPassword();
    await db.$transaction([
      db.admin.update({ where: { id: row.id }, data: { hash: hashPassword(password) } }),
      db.session.deleteMany({ where: { adminId: row.id } }),
    ]);
    return { email: row.email, password };
  });
}

// Nobody can suspend or remove themselves, so at least one working admin always remains.
export async function setAdminActive(id: number, active: boolean) {
  return guarded("admins", async (me) => {
    if (id === me.id) fail("self");
    const db = await prisma();
    await db.admin.updateMany({ where: { id: Number(id) }, data: { active: active === true } });
    if (active !== true) await db.session.deleteMany({ where: { adminId: Number(id) } });
    return {};
  });
}

export async function deleteAdmin(id: number) {
  return guarded("admins", async (me) => {
    if (id === me.id) fail("self");
    await (await prisma()).admin.deleteMany({ where: { id: Number(id) } }); // their sessions go with them
    return {};
  });
}
