import type { Lang, Page, Settings } from "@/lib/types";

/** Structured data for search engines: the business on every page, plus breadcrumbs on inner pages. */
export function JsonLd({ base, page, lang, settings }: { base: string; page: Page; lang: Lang; settings: Settings }) {
  const ar = lang === "ar";
  const id = `${base}/#business`;
  const name = ar ? "لندن بالمز للخدمات" : "London Palms Services Ltd";
  const sameAs = [settings.instagram, settings.linkedin, settings.x, settings.youtube].filter(Boolean);
  const graph: object[] = [
    {
      "@type": "ProfessionalService", "@id": id, name, url: `${base}/${lang}`,
      logo: base + settings.logo, image: base + (settings.ogImage || "/images/brand-crest.jpg"),
      telephone: settings.phone, email: settings.email,
      ...(settings.address && { address: { "@type": "PostalAddress", streetAddress: settings.address, addressLocality: "London", addressCountry: "GB" } }),
      ...(settings.companyNo && { identifier: { "@type": "PropertyValue", name: "Company number", value: settings.companyNo } }),
      ...(sameAs.length > 0 && { sameAs }),
      areaServed: { "@type": "City", name: "London" }, knowsLanguage: ["en", "ar"],
    },
    { "@type": "WebSite", "@id": `${base}/#website`, url: base, name, inLanguage: ["en", "ar"], publisher: { "@id": id } },
  ];
  if (page.slug !== "home") {
    graph.push({
      "@type": "BreadcrumbList",
      itemListElement: [
        { "@type": "ListItem", position: 1, name: ar ? "الرئيسية" : "Home", item: `${base}/${lang}` },
        { "@type": "ListItem", position: 2, name: ar ? page.titleAr : page.titleEn, item: `${base}/${lang}/${page.slug}` },
      ],
    });
  }
  const json = JSON.stringify({ "@context": "https://schema.org", "@graph": graph }).replace(/</g, "\\u003c");
  return <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: json }} />;
}
