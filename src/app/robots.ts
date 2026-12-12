import type { MetadataRoute } from "next";
import { baseUrl } from "@/lib/base-url";

export const dynamic = "force-dynamic";

export default async function robots(): Promise<MetadataRoute.Robots> {
  return { rules: { userAgent: "*", allow: "/", disallow: "/admin" }, sitemap: `${await baseUrl()}/sitemap.xml` };
}
