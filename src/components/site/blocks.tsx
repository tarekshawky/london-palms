import Image from "next/image";
import Link from "next/link";
import { Icon } from "@/components/Icon";
import { brochure, parseItems, waLink, type Links, type Portfolio as PortfolioSource } from "@/lib/site";
import type { Block, BlockText, Lang, Page, Settings } from "@/lib/types";
import { ContactForm } from "./ContactForm";

type Props = { block: Block; page: Page; lang: Lang; settings: Settings; links: Links; portfolio: PortfolioSource };
type SectionProps = Props & { t: BlockText };

export function BlockView(props: Props) {
  const p = { ...props, t: props.block[props.lang] };
  switch (props.block.type) {
    case "hero": return <Hero {...p} />;
    case "gallery": return <Gallery {...p} />;
    case "portfolio": return <Portfolio {...p} />;
    case "portfolioTeaser": return <PortfolioTeaser {...p} />;
    case "cards": return <Cards {...p} />;
    case "imageText": return <ImageText {...p} />;
    case "textImage": return <TextImage {...p} />;
    case "services": return <Services {...p} />;
    case "steps": return <Steps {...p} />;
    case "features": return <Features {...p} />;
    case "testimonials": return <Testimonials {...p} />;
    case "faq": return <Faq {...p} />;
    case "cta": return <Cta {...p} />;
    case "contact": return <Contact {...p} />;
  }
}

const GRID = "(min-width: 1024px) 400px, (min-width: 640px) 50vw, 100vw";

/** Whether this block holds the page's first photo, high enough up to load straight away. */
function leads({ page, block }: Props) {
  const shown = page.blocks.filter((b) => b.visible).slice(0, 2);
  return shown.find((b) => b.image)?.id === block.id;
}

function Photo({ src, className = "", alt = "", sizes = "(min-width: 1024px) 640px, 100vw", priority }: { src: string; className?: string; alt?: string; sizes?: string; priority?: boolean }) {
  return (
    <div className={`relative overflow-hidden ${className}`}>
      <Image src={src} alt={alt} fill sizes={sizes} className="object-cover" {...(priority && { loading: "eager", fetchPriority: "high" })} />
    </div>
  );
}

function Eyebrow({ text, dark }: { text: string; dark?: boolean }) {
  return text && <p className={`text-[12px] leading-5 uppercase tracking-[0.22em] rtl:text-label-lg ${dark ? "text-gold" : "text-gold-text"}`}>{text}</p>;
}

function Heading({ t, dark }: { t: BlockText; dark?: boolean }) {
  if (!t.title && !t.eyebrow) return null;
  return (
    <div className="flex max-w-3xl flex-col gap-3">
      <Eyebrow text={t.eyebrow} dark={dark} />
      {t.title && <h2 className={`title title-section ${dark ? "title-on-dark" : ""}`}>{t.title}</h2>}
    </div>
  );
}

function Paragraphs({ text, className }: { text: string; className: string }) {
  return text.split(/\n\s*\n/).filter(Boolean).map((p, i) => <p key={i} className={`text-body-md text-pretty ${className}`}>{p}</p>);
}

function Hero({ block, page, lang, links, t: note }: SectionProps) {
  const t = page[lang];
  const isHome = page.slug === "home";
  return (
    <section id={block.id} className={`grid bg-navy text-white ${block.image ? "lg:min-h-[680px] lg:grid-cols-[11fr_13fr]" : ""}`}>
      <div className="@container flex flex-col items-start justify-center gap-6 px-4 py-12 md:px-8 md:py-16 lg:ps-[max(2rem,calc((100vw-1280px)/2+2rem))] lg:pe-14">
        <Eyebrow text={t.badge} dark />
        <h1 className="title title-main title-on-dark max-w-4xl">{t.headline}</h1>
        <p className="max-w-prose text-body-lg text-pretty text-mist">{t.body}</p>
        {(t.cta1 || t.cta2) && <div className="flex flex-wrap items-center gap-x-8 gap-y-4 pt-2">
          {t.cta1 && <Link href={isHome ? links.offer : links.contact} className="btn btn-gold px-8 py-4 text-[16px]">{t.cta1}</Link>}
          {t.cta2 && (
            <Link href={isHome ? links.contact : links.offer} className="py-2 text-body-md text-white underline decoration-gold decoration-1 underline-offset-8 transition-colors hover:text-gold">{t.cta2}</Link>
          )}
        </div>}
        {note.body && <p className="mt-4 w-full border-t border-mist/20 pt-6 text-body-sm text-mist/80">{note.body}</p>}
      </div>
      {block.image && (
        <div className="relative min-h-80 md:min-h-[480px]">
          <Image src={block.image} alt="" fill sizes="(min-width: 1024px) 55vw, 100vw" className="object-cover" loading="eager" fetchPriority="high" />
        </div>
      )}
    </section>
  );
}

function Gallery({ block, page, lang, t }: SectionProps) {
  const items = parseItems(t.items);
  return (
    <section id={block.id} className="py-16 md:py-24">
      <div className="shell flex flex-col gap-8 md:gap-10">
        <div className="flex flex-wrap items-end justify-between gap-x-8 gap-y-3">
          <Heading t={t} />
          {page.slug === "home" && (
            <a href={brochure(lang).href} download className="py-1 text-title-md underline decoration-gold decoration-1 underline-offset-8 hover:text-gold-text">{brochure(lang).label}</a>
          )}
        </div>
        <ul className="grid gap-x-4 gap-y-8 md:grid-cols-3">
          {items.map((it, i) => (
            <li key={i} className="flex flex-col gap-3">
              {block.images?.[i] && <Photo src={block.images[i]} sizes={GRID} className="aspect-4/3" />}
              <span className="text-body-md text-muted">{it.title}</span>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}

function homesOf(block: Block, lang: Lang) {
  return parseItems(block[lang].items).map((it, i) => ({ title: it.title, area: it.text, image: block.images?.[i] ?? "" }));
}

function Portfolio({ block, page, t, lang }: SectionProps) {
  // Opening a page, it carries the page heading.
  const first = page.blocks.find((b) => b.visible)?.id === block.id;
  const Title = first ? "h1" : "h2";
  const Name = first ? "h2" : "h3";
  return (
    <section id={block.id} className="py-14 md:py-20">
      <div className="shell flex flex-col gap-8 md:gap-11">
        <div className="flex max-w-2xl flex-col gap-3">
          <Eyebrow text={t.eyebrow} />
          {t.title && <Title className="title title-main title-page">{t.title}</Title>}
          <Paragraphs text={t.body} className="text-muted" />
        </div>
        <ul className="grid gap-x-6 gap-y-10 sm:grid-cols-2 md:gap-y-12 lg:grid-cols-3">
          {homesOf(block, lang).map((h, i) => (
            <li key={i} className="flex flex-col gap-4">
              {h.image && <Photo src={h.image} alt={[h.title, h.area].filter(Boolean).join(", ")} sizes={GRID} priority={first && i === 0} className="aspect-3/2" />}
              <div className="flex flex-col gap-1">
                <Eyebrow text={h.area} />
                <Name className="text-[18px] leading-7 font-bold text-ink">{h.title}</Name>
              </div>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}

function PortfolioTeaser({ block, t, lang, portfolio }: SectionProps) {
  const homes = portfolio ? homesOf(portfolio.block, lang).slice(0, 3) : [];
  if (!portfolio || homes.length === 0) return null;
  return (
    <section id={block.id} className="py-16 md:py-24">
      <div className="shell flex flex-col gap-8 md:gap-10">
        <div className="flex flex-wrap items-end justify-between gap-x-8 gap-y-3">
          <Heading t={t} />
          {t.cta && (
            <Link href={portfolio.href} className="py-1 text-title-md underline decoration-gold decoration-1 underline-offset-8 hover:text-gold-text">{t.cta}</Link>
          )}
        </div>
        <ul className="grid gap-x-4 gap-y-8 md:grid-cols-3">
          {homes.map((h, i) => (
            <li key={i}>
              <Link href={portfolio.href} className="group flex flex-col gap-3">
                {h.image && <Photo src={h.image} sizes={GRID} className="aspect-4/3" />}
                <span className="text-body-md text-muted underline-offset-4 group-hover:underline">{[h.title, h.area].filter(Boolean).join(" · ")}</span>
              </Link>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}

function Cards({ block, t }: SectionProps) {
  const items = parseItems(t.items);
  return (
    <section id={block.id} className="py-16 md:py-20">
      <div className="shell flex flex-col gap-8 md:gap-10">
        <Heading t={t} />
        <Paragraphs text={t.body} className="max-w-prose text-muted" />
        <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
          {items.map((it, i) => (
            <article key={i} className="card flex flex-col gap-4 p-6 md:p-8">
              {it.icon && (
                <span className="flex size-12 items-center justify-center rounded-base bg-navy text-[24px] text-gold"><Icon name={it.icon} /></span>
              )}
              <h2 className="text-title-lg">{it.title}</h2>
              <p className="text-body-md text-pretty text-muted">{it.text}</p>
            </article>
          ))}
        </div>
      </div>
    </section>
  );
}

function ImageText(props: SectionProps) {
  const { block, t, links } = props;
  return (
    <section id={block.id} className="bg-surface-low py-16 md:py-20">
      <div className={`shell grid items-center gap-10 lg:gap-16 ${block.image ? "lg:grid-cols-2" : ""}`}>
        {block.image && <Photo src={block.image} priority={leads(props)} className="aspect-4/3 lg:aspect-auto lg:h-[440px]" />}
        <div className="flex flex-col items-start gap-5">
          <Heading t={t} />
          <Paragraphs text={t.body} className="max-w-prose text-muted" />
          {t.cta && <Link href={links.contact} className="btn btn-dark mt-2 px-8 py-4">{t.cta}</Link>}
        </div>
      </div>
    </section>
  );
}

function TextImage(props: SectionProps) {
  const { block, t, links } = props;
  return (
    <section id={block.id} className="bg-navy py-16 text-white md:py-20">
      <div className={`shell grid items-center gap-10 lg:gap-16 ${block.image ? "lg:grid-cols-2" : ""}`}>
        <div className="flex flex-col items-start gap-5">
          <Heading t={t} dark />
          <Paragraphs text={t.body} className="max-w-prose text-mist" />
          {t.cta && <Link href={links.contact} className="btn btn-gold mt-2 px-8 py-4">{t.cta}</Link>}
        </div>
        {block.image && <Photo src={block.image} priority={leads(props)} className="aspect-4/3 lg:aspect-auto lg:h-[440px]" />}
      </div>
    </section>
  );
}

function Services({ block, t, links }: SectionProps) {
  return (
    <section id={block.id} className="py-16 md:py-24">
      <div className="shell grid gap-8 lg:grid-cols-12 lg:gap-14">
        <div className="flex flex-col items-start gap-5 lg:sticky lg:top-28 lg:col-span-4 lg:self-start">
          <Heading t={t} />
          <Paragraphs text={t.body} className="max-w-prose text-muted" />
          {t.cta && <Link href={links.contact} className="btn btn-dark px-8 py-4 max-lg:hidden">{t.cta}</Link>}
        </div>
        <div className="flex flex-col gap-3 lg:col-span-8">
          {parseItems(t.items).map((it, i) => (
            <article key={i} className="grid grid-cols-[auto_1fr] gap-x-4 gap-y-3 border border-line bg-white p-5 md:gap-x-6 md:p-7">
              {it.icon && (
                <span className="night flex size-12 items-center justify-center rounded-base text-[26px] text-gold md:row-span-2 md:size-14 md:text-[30px]"><Icon name={it.icon} /></span>
              )}
              <h3 className={`self-center text-title-lg ${it.icon ? "md:self-start" : "col-span-2"}`}>{it.title}</h3>
              <div className={`col-span-2 grid gap-x-8 gap-y-3 md:grid-cols-2 ${it.icon ? "md:col-span-1" : ""}`}>
                <p className="text-body-md text-pretty text-muted">{it.text}</p>
                {it.points.length > 0 && (
                  <ul className="flex flex-col gap-2">
                    {it.points.map((p) => (
                      <li key={p} className="flex items-start gap-2 text-body-md"><Icon name="check" className="mt-0.5 text-[20px] text-gold-text" />{p}</li>
                    ))}
                  </ul>
                )}
              </div>
            </article>
          ))}
          {t.cta && <Link href={links.contact} className="btn btn-dark mt-3 px-8 py-4 lg:hidden">{t.cta}</Link>}
        </div>
      </div>
    </section>
  );
}

function Steps({ block, t }: SectionProps) {
  return (
    <section id={block.id} className="night py-16 text-white md:py-24">
      <div className="shell flex flex-col gap-10 md:gap-14">
        <Heading t={t} dark />
        <ol className="grid gap-x-9 gap-y-10 md:grid-cols-3">
          {parseItems(t.items).map((it, i) => (
            <li key={i} className="step flex gap-5 md:flex-col">
              <span className="flex size-14 shrink-0 items-center justify-center rounded-full border border-gold font-display text-[30px] leading-none text-gold tabular-nums" aria-hidden="true">{i + 1}</span>
              <div className="flex flex-col gap-2 pt-3.5 md:pt-0">
                <h3 className="text-title-lg">{it.title}</h3>
                <p className="text-body-md text-pretty text-mist">{it.text}</p>
              </div>
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
}

function Features(props: SectionProps) {
  const { block, t } = props;
  return (
    <section id={block.id} className="py-16 md:py-24">
      <div className={`shell grid items-center gap-10 lg:gap-16 ${block.image ? "lg:grid-cols-2" : ""}`}>
        {block.image && <Photo src={block.image} priority={leads(props)} className="aspect-4/3 lg:aspect-auto lg:h-[520px]" />}
        <div className="flex flex-col gap-5">
          <Heading t={t} />
          <Paragraphs text={t.body} className="max-w-prose text-muted" />
          <ul className="mt-2 grid gap-x-9 sm:grid-cols-2">
            {parseItems(t.items).map((it, i) => (
              <li key={i} className="border-t border-gold py-4 text-title-md">{it.title}</li>
            ))}
          </ul>
        </div>
      </div>
    </section>
  );
}

function Testimonials({ block, t }: SectionProps) {
  const items = parseItems(t.items);
  if (items.length === 0) return null; // nothing to show until real quotes are added
  return (
    <section id={block.id} className="border-b border-line bg-surface-low py-12 md:py-16">
      <div className="shell flex flex-col gap-8">
        <Heading t={t} />
        <div className="grid gap-6 md:grid-cols-2">
          {items.map((it, i) => (
            <figure key={i} className="card flex flex-col gap-4 p-6">
              <Icon name="format_quote" className="text-[28px] text-gold" />
              <blockquote className="text-body-lg text-pretty">{it.text}</blockquote>
              <figcaption className="text-title-md text-muted">{it.title}</figcaption>
            </figure>
          ))}
        </div>
      </div>
    </section>
  );
}

function Faq({ block, t }: SectionProps) {
  return (
    <section id={block.id} className="border-b border-line py-12 md:py-16">
      <div className="shell flex flex-col gap-6">
        <Heading t={t} />
        <div className="max-w-3xl divide-y divide-line border-y border-line">
          {parseItems(t.items).map((it, i) => (
            <details key={i} className="group">
              <summary className="flex cursor-pointer list-none items-center justify-between gap-4 py-4 text-title-md">
                {it.title}
                <Icon name="expand_more" className="text-[20px] transition-transform group-open:rotate-180" />
              </summary>
              <p className="max-w-prose pb-4 text-body-md text-muted">{it.text}</p>
            </details>
          ))}
        </div>
      </div>
    </section>
  );
}

function Cta({ block, t, links }: SectionProps) {
  return (
    <section id={block.id} className="bg-navy py-20 text-white md:py-24">
      <div className="shell flex flex-col items-center gap-6 text-center">
        <Heading t={t} dark />
        <Paragraphs text={t.body} className="max-w-2xl text-mist" />
        {t.cta && <Link href={links.contact} className="btn btn-gold mt-2 px-8 py-4 text-[16px]">{t.cta}</Link>}
      </div>
    </section>
  );
}

function Contact({ block, t, lang, settings }: SectionProps) {
  const ar = lang === "ar";
  // Without its own heading the section follows a navy hero, so it switches to a light ground.
  const dark = Boolean(t.title);
  const FormTitle = dark ? "h3" : "h2";
  const rule = dark ? "border-mist/20" : "border-line";
  const rows = [
    { label: ar ? "اتصل بنا" : "Call", value: settings.phone, href: `tel:${settings.phone.replace(/[^\d+]/g, "")}` },
    { label: ar ? "واتساب" : "WhatsApp", value: settings.whatsapp, href: waLink(settings.whatsapp) },
    { label: ar ? "البريد الإلكتروني" : "Email", value: settings.email, href: `mailto:${settings.email}` },
    { label: ar ? "العنوان" : "Address", value: settings.address, href: `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(settings.address)}` },
  ].filter((r) => r.value);
  return (
    <section id={block.id} className={`py-16 md:py-24 ${dark ? "bg-navy text-white" : "bg-surface-low"}`}>
      <div className="shell grid items-start gap-10 lg:grid-cols-12 lg:gap-16">
        <div className="flex flex-col gap-5 lg:col-span-5">
          <Heading t={t} dark={dark} />
          <Paragraphs text={t.body} className={dark ? "text-mist" : "text-muted"} />
          <div className={`flex flex-col border-b ${rule} ${dark ? "mt-2" : ""}`}>
            {rows.map((r) => (
              <a key={r.label} href={r.href} className={`group flex flex-col items-start gap-1 border-t py-4 ${rule}`}
                {...(r.href.startsWith("https") && { target: "_blank", rel: "noopener noreferrer" })}>
                <span className={`text-label-sm ${dark ? "text-gold" : "text-gold-text"}`}>{r.label}</span>
                <bdi dir="ltr" className="text-body-lg tabular-nums transition-colors wrap-anywhere group-hover:underline">{r.value}</bdi>
              </a>
            ))}
          </div>
        </div>
        <div className="bg-white p-6 text-on-surface md:p-10 lg:col-span-7">
          <FormTitle className="title title-section title-form mb-2">{ar ? "اطلب استشارة" : "Request a Consultation"}</FormTitle>
          <p className="mb-6 text-body-sm text-muted">
            {ar ? "شاركنا الرمز البريدي لعقاركم ومتطلباتكم، وسيرد فريقنا في أقرب وقت." : "Share your property postcode and requirements. Our team will respond promptly."}
          </p>
          <ContactForm lang={lang} submitLabel={t.cta} />
        </div>
      </div>
    </section>
  );
}
