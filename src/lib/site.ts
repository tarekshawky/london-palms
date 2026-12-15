import type { Block, Lang, Page } from "./types";

/** The navbar: every published page marked "show in navbar", in dashboard order. */
export function navFor(pages: Page[], lang: Lang) {
  return pages.filter((p) => p.nav && p.slug !== "home").map((p) => ({ href: `/${lang}/${p.slug}`, label: lang === "ar" ? p.titleAr : p.titleEn }));
}

/** Where calls to action lead: the page when it is published, otherwise the home page section. */
export type Links = { contact: string; offer: string };
export function linksFor(pages: Page[], lang: Lang): Links {
  const to = (slug: string) => `/${lang}${pages.some((p) => p.slug === slug) ? "/" : "#"}${slug}`;
  return { contact: to("contact"), offer: to("offer") };
}

/** The first page holding a property portfolio, for the teaser block. */
export type Portfolio = { href: string; block: Block } | null;
export function portfolioFor(pages: Page[], lang: Lang): Portfolio {
  for (const p of pages) {
    const block = p.blocks.find((b) => b.type === "portfolio" && b.visible);
    if (block) return { href: p.slug === "home" ? `/${lang}#${block.id}` : `/${lang}/${p.slug}`, block };
  }
  return null;
}

/** The downloadable brochure, edited in the dashboard. */
export const brochure = (lang: Lang) => ({ href: `/brochure/${lang}`, label: lang === "ar" ? "حمّل الكتيّب (PDF)" : "Download brochure (PDF)" });

export const waLink = (phone: string) => `https://wa.me/${phone.replace(/\D/g, "")}`;

/** Parses the one-per-line `title | text | point; point | icon` format used by block items. */
export function parseItems(src: string) {
  return src.split("\n").filter((l) => l.trim()).map((line) => {
    const [title = "", text = "", points = "", icon = ""] = line.split("|").map((s) => s.trim());
    return { title, text, points: points.split(/[;؛]/).map((s) => s.trim()).filter(Boolean), icon };
  });
}
