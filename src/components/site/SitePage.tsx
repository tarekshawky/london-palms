import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { currentAdmin } from "@/lib/auth";
import { baseUrl } from "@/lib/base-url";
import { getPage, getSettings, listPages, livePages } from "@/lib/db";
import { shareImage } from "@/lib/seo";
import { linksFor, portfolioFor } from "@/lib/site";
import { isLang } from "@/lib/types";
import { BlockView } from "./blocks";
import { JsonLd } from "./JsonLd";

export async function siteMetadata(lang: string, slug: string): Promise<Metadata> {
  const page = isLang(lang) ? await getPage(slug, "live") : null;
  if (!page || !isLang(lang)) return {};
  const path = slug === "home" ? "" : `/${slug}`;
  const { seoTitle, headline, seoDesc: description } = page[lang];
  const title = seoTitle || headline;
  const siteName = lang === "ar" ? "لندن بالمز للخدمات" : "London Palms Services Ltd";
  const images = [{ url: shareImage(page, await getSettings()), alt: title }];
  return {
    title,
    description,
    alternates: { canonical: `/${lang}${path}`, languages: { en: `/en${path}`, ar: `/ar${path}`, "x-default": `/en${path}` } },
    ...(page.noindex && { robots: { index: false } }),
    openGraph: { title, description, siteName, type: "website", url: `/${lang}${path}`, locale: lang === "ar" ? "ar" : "en_GB", images },
    twitter: { card: "summary_large_image", title, description, images },
  };
}

export async function SitePage({ lang, slug, preview }: { lang: string; slug: string; preview: boolean }) {
  if (!isLang(lang)) notFound();
  const isPreview = preview && (await currentAdmin()) !== null;
  const page = await getPage(slug, isPreview ? "draft" : "live");
  if (!page) notFound();
  const settings = await getSettings();
  const live = await livePages();
  const links = linksFor(live, lang);
  const portfolio = portfolioFor(isPreview ? (await listPages()).map((p) => p.draft) : live, lang);
  return (
    <>
      <JsonLd base={await baseUrl()} page={page} lang={lang} settings={settings} />
      {isPreview && (
        <p className="bg-gold-soft px-4 py-2 text-center text-label-lg text-on-gold-soft" role="status">
          {lang === "ar" ? "معاينة المسودة: هذه النسخة قد لا تكون منشورة للزوار." : "Draft preview: visitors may not see this version yet."}
        </p>
      )}
      {page.blocks.filter((b) => b.visible).map((b) => (
        <BlockView key={b.id} block={b} page={page} lang={lang} settings={settings} links={links} portfolio={portfolio} />
      ))}
    </>
  );
}
