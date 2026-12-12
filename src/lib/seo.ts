import type { Lang, Page, Settings } from "./types";

export const TITLE_RANGE = [30, 60] as const;
export const DESC_RANGE = [70, 160] as const;
const within = (s: string, [min, max]: readonly [number, number]) => s.trim().length >= min && s.trim().length <= max;

/** The picture shown when a page is shared: its own choice, then its hero photo, then the site default. */
export const shareImage = (page: Page, settings: Settings) =>
  page.ogImage || page.blocks.find((b) => b.visible && b.type === "hero" && b.image)?.image || settings.ogImage || "/images/brand-crest.jpg";

export type SeoCheck = "title" | "unique" | "desc" | "heading" | "index";

/** What the dashboard's SEO score is made of. */
export function seoChecks(page: Page, pages: Page[], lang: Lang): Record<SeoCheck, boolean> {
  const text = page[lang];
  const title = text.seoTitle.trim();
  const first = page.blocks.find((b) => b.visible);
  return {
    title: within(title, TITLE_RANGE),
    unique: title !== "" && !pages.some((p) => p.slug !== page.slug && p[lang].seoTitle.trim() === title),
    desc: within(text.seoDesc, DESC_RANGE),
    heading: first?.type === "portfolio" ? first[lang].title !== "" : page.blocks.some((b) => b.visible && b.type === "hero") && text.headline !== "",
    index: !page.noindex,
  };
}

export function seoScore(checks: Record<SeoCheck, boolean>) {
  const all = Object.values(checks);
  return Math.round((all.filter(Boolean).length / all.length) * 100);
}
