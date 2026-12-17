import Image from "next/image";
import Link from "next/link";
import { Icon } from "@/components/Icon";
import { brochure, linksFor, navFor, waLink } from "@/lib/site";
import type { Lang, Page, Settings } from "@/lib/types";

const linkClass = "inline-block py-1.5 text-body-md text-mist transition-colors hover:text-gold";

function Column({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div className="flex flex-col gap-4">
      <h2 className="text-label-lg uppercase tracking-wider text-gold">{title}</h2>
      {children}
    </div>
  );
}

export function Footer({ lang, settings, pages }: { lang: Lang; settings: Settings; pages: Page[] }) {
  const ar = lang === "ar";
  const listed = pages.filter((p) => p.footer !== false);
  const explore = navFor(listed, lang);
  // Published pages that are not in the navbar.
  const resources = listed.filter((p) => p.slug !== "home" && !p.nav).map((p) => ({ href: `/${lang}/${p.slug}`, label: ar ? p.titleAr : p.titleEn }));
  const social = [
    ["Instagram", settings.instagram],
    ["LinkedIn", settings.linkedin],
    ["X", settings.x],
    ["YouTube", settings.youtube],
  ].filter(([, url]) => url);
  const contact = [
    { icon: "call", href: `tel:${settings.phone.replace(/[^\d+]/g, "")}`, label: settings.phone, mono: true },
    ...(settings.whatsapp ? [{ icon: "chat", href: waLink(settings.whatsapp), label: ar ? "استشارة عبر واتساب" : "WhatsApp Consultation", mono: false }] : []),
    { icon: "mail", href: `mailto:${settings.email}`, label: settings.email, mono: true },
  ];

  return (
    <footer className="border-t border-gold/30 bg-navy text-white">
      <div className="shell grid grid-cols-2 gap-x-6 gap-y-10 py-12 md:grid-cols-[1fr_1fr_1.5fr] md:gap-x-8 md:gap-y-12 md:py-16 xl:grid-cols-[2.2fr_1fr_1fr_1.4fr] lg:gap-x-12 lg:py-20">
        <div className="flex flex-col items-start gap-6 col-span-full xl:col-span-1 xl:max-w-md">
          <Link href={`/${lang}`} className="flex items-center gap-4">
            <Image src={settings.logo} alt="" width={120} height={62} className="h-14 w-auto max-w-28 object-contain" />
            <span className="flex flex-col">
              <span className="font-display text-[26px] leading-8 font-semibold">{ar ? "لندن بالمز" : "London Palms"}</span>
              <span className="text-label-lg uppercase tracking-wider text-gold">{ar ? "للخدمات" : "Services Ltd"}</span>
            </span>
          </Link>
          <p className="max-w-md text-body-md text-pretty text-mist">
            {ar
              ? "تمثيل محلي موثوق لملاك العقارات في الخارج: رعاية العقار والصيانة والإشراف على التجديد في لندن."
              : "Trusted local representation for overseas property owners in London — dedicated property care, maintenance, and refurbishment oversight."}
          </p>
          {settings.address && (
            <p className="flex items-start gap-3 text-body-md text-mist">
              <Icon name="location_on" className="mt-0.5 text-[20px] text-gold" />
              <bdi dir="ltr">{settings.address}</bdi>
            </p>
          )}
        </div>

        <Column title={ar ? "استكشف" : "Explore"}>
          <ul className="flex flex-col gap-1">
            {explore.map((l) => <li key={l.href}><Link href={l.href} className={linkClass}>{l.label}</Link></li>)}
          </ul>
        </Column>

        <Column title={ar ? "روابط مفيدة" : "Resources"}>
          <ul className="flex flex-col gap-1">
            {resources.map((l) => <li key={l.href}><Link href={l.href} className={linkClass}>{l.label}</Link></li>)}
            <li><a href={brochure(lang).href} download className={linkClass}>{brochure(lang).label}</a></li>
            {social.map(([name, url]) => <li key={name}><a href={url} target="_blank" rel="noopener noreferrer" className={linkClass}>{name}</a></li>)}
            <li><Link href={ar ? "/en" : "/ar"} hrefLang={ar ? "en" : "ar"} lang={ar ? "en" : "ar"} className={linkClass}>{ar ? "English Version" : "النسخة العربية"}</Link></li>
          </ul>
        </Column>

        <div className="col-span-full md:col-span-1">
          <Column title={ar ? "تواصل مباشر" : "Direct Contact"}>
            <ul className="flex flex-col gap-1">
              {contact.map((c) => (
                <li key={c.icon}>
                  <a href={c.href} className={`${linkClass} !inline-flex items-center gap-3`} {...(c.href.startsWith("https") && { target: "_blank", rel: "noopener noreferrer" })}>
                    <Icon name={c.icon} className="text-[20px] text-gold" />
                    {c.mono ? <bdi dir="ltr" className="font-mono text-[15px] tabular-nums wrap-anywhere">{c.label}</bdi> : c.label}
                  </a>
                </li>
              ))}
            </ul>
            <Link href={linksFor(pages, lang).contact} className="btn btn-gold mt-2 self-start px-7 py-3.5 text-[16px] max-sm:self-stretch">
              {ar ? "احجز مكالمة مجانية" : "Book a Free Call"}
              <Icon name="arrow_forward" className="text-[20px] rtl:-scale-x-100" />
            </Link>
          </Column>
        </div>
      </div>

      <div className="border-t border-mist/20">
        <div className="shell flex flex-wrap items-center justify-between gap-x-8 gap-y-2 py-6">
          <p className="text-body-sm text-mist">
            © {new Date().getFullYear()} {ar ? "لندن بالمز للخدمات" : "London Palms Services Ltd"}
            {settings.companyNo && (
              <> · {ar ? "رقم الشركة" : "Company No."} <bdi dir="ltr">{settings.companyNo}</bdi> · {ar ? "مسجلة في إنجلترا وويلز" : "Registered in England & Wales"}</>
            )}
          </p>
          <p className="text-body-sm text-mist">
            {ar ? "تصميم" : "Design by"}{" "}
            <a href="https://tarekshawky.netlify.app/" target="_blank" rel="noopener" className="inline-block py-1 text-white underline decoration-gold decoration-1 underline-offset-4 transition-colors hover:text-gold">{ar ? "طارق شوقي" : "Tarek Shawky"}</a>
          </p>
        </div>
      </div>
    </footer>
  );
}
