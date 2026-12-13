import "server-only";
import { createHash, randomBytes } from "node:crypto";
import { cookies } from "next/headers";
import { cache } from "react";
import { prisma, toAdmin } from "./db";
import type { Admin } from "./types";

const COOKIE = "lp_session";
const MAX_AGE = 60 * 60 * 24 * 7;
const sha = (t: string) => createHash("sha256").update(t).digest("hex");

/** The signed-in admin. A session ends when it expires, or when the account is suspended, removed or has its
 *  password changed: those delete the account's sessions. */
export const currentAdmin = cache(async (): Promise<Admin | null> => {
  const token = (await cookies()).get(COOKIE)?.value;
  if (!token) return null;
  const s = await (await prisma()).session.findUnique({ where: { tokenHash: sha(token) }, include: { admin: true } });
  return s && s.expires > new Date() && s.admin.active ? toAdmin(s.admin) : null;
});

export async function startSession(adminId: number) {
  const db = await prisma();
  const token = randomBytes(32).toString("base64url");
  await db.session.deleteMany({ where: { expires: { lt: new Date() } } });
  await db.session.create({ data: { tokenHash: sha(token), adminId, expires: new Date(Date.now() + MAX_AGE * 1000) } });
  (await cookies()).set(COOKIE, token, {
    httpOnly: true, sameSite: "lax", secure: process.env.NODE_ENV === "production", path: "/", maxAge: MAX_AGE,
  });
}

export async function endSession() {
  const jar = await cookies();
  const token = jar.get(COOKIE)?.value;
  if (token) await (await prisma()).session.deleteMany({ where: { tokenHash: sha(token) } });
  jar.delete(COOKIE);
}
