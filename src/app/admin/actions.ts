"use server";

import { randomBytes } from "node:crypto";
import { unlink, writeFile } from "node:fs/promises";
import path from "node:path";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { currentAdmin, endSession, startSession } from "@/lib/auth";
import { UPLOAD_DIR, db, getPage, getSettings, listPages } from "@/lib/db";
import { hashPassword, verifyPassword } from "@/lib/password";
import { allow, clearLimit } from "@/lib/rate-limit";
import { defaultSettings, emptyBlockText } from "@/lib/seed";
import {
  BLOCK_TYPES, PERMS, ROLES,
  type Admin, type Block, type BlockText, type ErrorCode, type Page, type PageText, type Perm, type Result, type Role, type Settings,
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
  const row = db().prepare("SELECT id, hash FROM admins WHERE email = ? AND active = 1").get(email) as { id: number; hash: string } | undefined;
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
    const row = db().prepare("SELECT hash FROM admins WHERE id = ?").get(me.id) as { hash: string };
    if (typeof next !== "string" || next.length < 10 || next.length > 200) fail("invalid");
    if (!allow(`pw:${me.id}`, 8, 15 * 60_000)) fail("rate");
    if (!verifyPassword(String(current), row.hash)) fail("credentials");
    db().prepare("UPDATE admins SET hash = ? WHERE id = ?").run(hashPassword(next), me.id);
    db().prepare("DELETE FROM sessions WHERE admin_id = ?").run(me.id);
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
  return guarded("edit", (me) => {
    const slug = String(page?.slug);
    const before = getPage(slug, "draft") ?? fail("invalid");
    const next = cleanPage(slug, page);
    const had = new Set(before.blocks.map((b) => b.id));
    const has = new Set(next.blocks.map((b) => b.id));
    if (next.blocks.some((b) => !had.has(b.id)) && !me.perms.includes("create")) fail("perm");
    if (before.blocks.some((b) => !has.has(b.id)) && !me.perms.includes("delete")) fail("perm");
    db().prepare("UPDATE pages SET draft = ? WHERE slug = ?").run(JSON.stringify(next), slug);
    return {};
  });
}

export async function createPage(titleEn: string, titleAr: string, rawSlug: string, nav: boolean) {
  return guarded("create", () => {
    const en = str(titleEn, 100);
    const ar = str(titleAr, 100);
    const slug = str(rawSlug, 60).toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
    if (!en || !ar || !slug) fail("invalid");
    if (getPage(slug, "draft")) fail("exists");
    const text = (t: string, cta1: string, cta2: string): PageText => ({ badge: "", headline: t, body: "", cta1, cta2, seoTitle: `${t} — London Palms`, seoDesc: "" });
    const page: Page = {
      slug, titleEn: en, titleAr: ar, published: false, ...(nav === true && { nav: true }),
      en: text(en, "Request Consultation", "Our Services"),
      ar: text(ar, "اطلب استشارة", "خدماتنا"),
      blocks: [{ id: "hero", type: "hero", visible: true, image: "", en: emptyBlockText("Hero"), ar: emptyBlockText("القسم الرئيسي") }],
    };
    const { n } = db().prepare("SELECT COALESCE(MAX(pos), 0) + 1 AS n FROM pages").get() as { n: number };
    db().prepare("INSERT INTO pages VALUES (?, ?, ?, NULL)").run(slug, n, JSON.stringify(page));
    return { page };
  });
}

export async function deletePage(slug: string) {
  return guarded("delete", () => {
    if (slug === "home") fail("invalid");
    db().prepare("DELETE FROM pages WHERE slug = ?").run(String(slug));
    return {};
  });
}

/** Moves a page one place up or down; this is also its order in the navbar. Home always stays first. */
export async function movePage(slug: string, dir: -1 | 1) {
  return guarded("edit", () => {
    const slugs = listPages().map((p) => p.draft.slug).filter((s) => s !== "home");
    const from = slugs.indexOf(String(slug));
    const to = from + (dir === 1 ? 1 : -1);
    if (from < 0 || to < 0 || to >= slugs.length) fail("invalid");
    [slugs[from], slugs[to]] = [slugs[to], slugs[from]];
    ["home", ...slugs].forEach((s, i) => db().prepare("UPDATE pages SET pos = ? WHERE slug = ?").run(i, s));
    return {};
  });
}

export async function publishAll() {
  return guarded("publish", () => {
    for (const { draft } of listPages())
      db().prepare("UPDATE pages SET live = CASE WHEN ? THEN draft ELSE NULL END WHERE slug = ?").run(draft.published ? 1 : 0, draft.slug);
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
    await writeFile(path.join(/* turbopackIgnore: true */ UPLOAD_DIR, name), bytes);
    const url = `/media/${name}`;
    db().prepare("INSERT INTO media (url, name, uploaded) VALUES (?, ?, 1)").run(url, str(file.name, 120) || "Image");
    return { url };
  });
}

export async function deleteMedia(id: number) {
  return guarded("media", async () => {
    const row = db().prepare("SELECT url FROM media WHERE id = ? AND uploaded = 1").get(Number(id)) as { url: string } | undefined;
    if (!row) return fail("invalid");
    const used = db().prepare("SELECT 1 FROM pages WHERE instr(draft, ?1) OR instr(COALESCE(live, ''), ?1)").get(row.url);
    if (used || JSON.stringify(getSettings()).includes(row.url)) fail("inUse");
    db().prepare("DELETE FROM media WHERE id = ?").run(Number(id));
    await unlink(path.join(/* turbopackIgnore: true */ UPLOAD_DIR, path.basename(row.url))).catch(() => {});
    return {};
  });
}

/* ---------- inquiries ---------- */

export async function setInquiryStatus(id: number, status: "pending" | "replied") {
  return guarded("inquiries", () => {
    db().prepare("UPDATE inquiries SET status = ? WHERE id = ?").run(status === "replied" ? "replied" : "pending", Number(id));
    return {};
  });
}

export async function deleteInquiry(id: number) {
  return guarded("inquiries", () => {
    db().prepare("DELETE FROM inquiries WHERE id = ?").run(Number(id));
    return {};
  });
}

/* ---------- settings ---------- */

function siteOrigin(v: string) {
  const url = URL.parse(/^https?:\/\//i.test(v) ? v : `https://${v}`);
  return url ? url.origin : fail("invalid");
}

export async function saveSettings(input: Settings) {
  return guarded("publish", () => {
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
    db().prepare("INSERT INTO kv VALUES ('settings', ?) ON CONFLICT (key) DO UPDATE SET value = excluded.value").run(JSON.stringify(s));
    return {};
  });
}

/* ---------- admins ---------- */

const newPassword = () => randomBytes(9).toString("base64url");

/** The password is returned once, to be passed on to the new admin; only its hash is stored. */
export async function addAdmin(input: { name: string; email: string; role: Role; perms: Perm[] }) {
  return guarded("admins", () => {
    const name = str(input?.name, 120);
    const email = str(input?.email, 200).toLowerCase();
    const role = ROLES.find((r) => r === input?.role);
    if (!name || !isEmail(email) || !role || !Array.isArray(input.perms)) return fail("invalid");
    if (db().prepare("SELECT 1 FROM admins WHERE email = ?").get(email)) fail("exists");
    const password = newPassword();
    db().prepare("INSERT INTO admins (name, email, hash, role, perms) VALUES (?, ?, ?, ?, ?)")
      .run(name, email, hashPassword(password), role, JSON.stringify(PERMS.filter((p) => input.perms.includes(p))));
    return { email, password };
  });
}

/** Changes another admin's name, role and permissions; they apply from that admin's next action. */
export async function updateAdmin(id: number, input: { name: string; role: Role; perms: Perm[] }) {
  return guarded("admins", (me) => {
    if (id === me.id) fail("self");
    const name = str(input?.name, 120);
    const role = ROLES.find((r) => r === input?.role);
    if (!name || !role || !Array.isArray(input.perms)) return fail("invalid");
    const { changes } = db().prepare("UPDATE admins SET name = ?, role = ?, perms = ? WHERE id = ?")
      .run(name, role, JSON.stringify(PERMS.filter((p) => input.perms.includes(p))), Number(id));
    if (!changes) fail("invalid");
    return {};
  });
}

export async function resetAdminPassword(id: number) {
  return guarded("admins", (me) => {
    if (id === me.id) fail("self");
    const row = db().prepare("SELECT email FROM admins WHERE id = ?").get(Number(id)) as { email: string } | undefined;
    if (!row) return fail("invalid");
    const password = newPassword();
    db().prepare("UPDATE admins SET hash = ? WHERE id = ?").run(hashPassword(password), Number(id));
    db().prepare("DELETE FROM sessions WHERE admin_id = ?").run(Number(id));
    return { email: row.email, password };
  });
}

// Nobody can suspend or remove themselves, so at least one working admin always remains.
export async function setAdminActive(id: number, active: boolean) {
  return guarded("admins", (me) => {
    if (id === me.id) fail("self");
    db().prepare("UPDATE admins SET active = ? WHERE id = ?").run(active === true ? 1 : 0, Number(id));
    if (!active) db().prepare("DELETE FROM sessions WHERE admin_id = ?").run(Number(id));
    return {};
  });
}

export async function deleteAdmin(id: number) {
  return guarded("admins", (me) => {
    if (id === me.id) fail("self");
    db().prepare("DELETE FROM admins WHERE id = ?").run(Number(id));
    return {};
  });
}
