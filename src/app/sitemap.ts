import type { MetadataRoute } from "next";
import { baseUrl } from "@/lib/base-url";
import { livePages } from "@/lib/db";

export const dynamic = "force-dynamic";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const base = await baseUrl();
  return (await livePages()).filter((p) => !p.noindex).flatMap((p) => {
    const path = p.slug === "home" ? "" : `/${p.slug}`;
    const languages = { en: `${base}/en${path}`, ar: `${base}/ar${path}`, "x-default": `${base}/en${path}` };
    return [languages.en, languages.ar].map((url) => ({ url, alternates: { languages } }));
  });
}
