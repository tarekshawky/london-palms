import "server-only";
import { cookies, headers } from "next/headers";
import type { Lang } from "./types";

export async function getDashLang(): Promise<Lang> {
  const saved = (await cookies()).get("lp_dash_lang")?.value;
  if (saved === "ar" || saved === "en") return saved;
  return (await headers()).get("accept-language")?.startsWith("ar") ? "ar" : "en";
}
