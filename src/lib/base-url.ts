import "server-only";
import { headers } from "next/headers";
import { getSettings } from "./db";

/** The site's public address: set in the dashboard, otherwise the address the visitor used. */
export async function baseUrl() {
  const set = (await getSettings()).siteUrl || process.env.SITE_URL;
  if (set) return set.replace(/\/$/, "");
  const h = await headers();
  const host = h.get("host") ?? "localhost:3000";
  const proto = h.get("x-forwarded-proto")?.split(",")[0] ?? (/^(localhost|127\.)/.test(host) ? "http" : "https");
  return `${proto}://${host}`;
}
