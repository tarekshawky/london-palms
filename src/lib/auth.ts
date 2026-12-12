import "server-only";
import { createHash, randomBytes } from "node:crypto";
import { cookies } from "next/headers";
import { cache } from "react";
import { read, toAdmin } from "./db";
import { backend, readJson } from "./store";
import type { Admin } from "./types";

const COOKIE = "lp_session";
const MAX_AGE = 60 * 60 * 24 * 7;
const sha = (t: string) => createHash("sha256").update(t).digest("hex");

type Session = { adminId: number; epoch: number; expires: number };
const key = (token: string) => `sessions/${sha(token)}`;

/** The signed-in admin. A session ends when it expires, the account is suspended or removed,
 *  or its password changes (which bumps the account's epoch). */
export const currentAdmin = cache(async (): Promise<Admin | null> => {
  const token = (await cookies()).get(COOKIE)?.value;
  if (!token) return null;
  const s = (await readJson<Session>(key(token)))?.value;
  if (!s || s.expires < Date.now()) return null;
  const a = (await read("admins")).items.find((x) => x.id === s.adminId);
  return a && a.active && a.epoch === s.epoch ? toAdmin(a) : null;
});

export async function startSession(adminId: number) {
  const a = (await read("admins")).items.find((x) => x.id === adminId);
  if (!a) return;
  const token = randomBytes(32).toString("base64url");
  const session: Session = { adminId, epoch: a.epoch, expires: Date.now() + MAX_AGE * 1000 };
  await backend().put(key(token), JSON.stringify(session));
  (await cookies()).set(COOKIE, token, {
    httpOnly: true, sameSite: "lax", secure: process.env.NODE_ENV === "production", path: "/", maxAge: MAX_AGE,
  });
}

export async function endSession() {
  const jar = await cookies();
  const token = jar.get(COOKIE)?.value;
  if (token) await backend().del(key(token));
  jar.delete(COOKIE);
}
