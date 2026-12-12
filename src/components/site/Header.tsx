"use client";

import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";
import { Icon } from "@/components/Icon";
import { Flag } from "@/components/site/Flag";
import type { Lang } from "@/lib/types";

type Props = { lang: Lang; logo: string; nav: { href: string; label: string }[]; contactHref: string };

export function Header({ lang, logo, nav, contactHref }: Props) {
  const [open, setOpen] = useState(false);
  const pathname = usePathname();
  const ar = lang === "ar";
  const other = ar ? "en" : "ar";
  const otherHref = `/${other}${pathname.replace(/^\/(en|ar)/, "")}`;
  const book = ar ? "احجز مكالمة مجانية" : "Book a Free Call";
  const link = (href: string) =>
    `text-body-md underline-offset-8 transition-colors hover:text-white hover:underline hover:decoration-gold ${pathname === href ? "text-gold underline decoration-gold" : "text-mist"}`;
  const close = () => setOpen(false);
  const current = (href: string) => (pathname === href ? ("page" as const) : undefined);

  return (
    <header className="sticky top-0 z-30 bg-navy">
      <div className="shell flex items-center justify-between gap-2 py-3 sm:gap-4 md:py-4">
        <Link href={`/${lang}`} onClick={close} className="flex min-w-0 items-center gap-2 sm:gap-3">
          <Image src={logo} alt="" width={94} height={48} className="h-8 w-auto max-w-28 object-contain sm:h-12" />
          <span className="flex flex-col">
            <span className="font-display text-[19px] leading-6 font-semibold whitespace-nowrap text-white sm:text-[24px] sm:leading-7">{ar ? "لندن بالمز" : "London Palms"}</span>
            <span className="text-[10px] leading-4 font-bold uppercase tracking-widest text-gold sm:text-label-sm">{ar ? "للخدمات" : "Services Ltd"}</span>
          </span>
        </Link>

        <nav className="hidden items-center gap-7 xl:flex" aria-label={ar ? "القائمة الرئيسية" : "Primary navigation"}>
          {nav.map((n) => <Link key={n.href} href={n.href} prefetch aria-current={current(n.href)} className={link(n.href)}>{n.label}</Link>)}
        </nav>

        <div className="flex shrink-0 items-center gap-1 sm:gap-4">
          <Link href={otherHref} onClick={close} hrefLang={other} lang={other} className="btn min-h-11 min-w-11 border-gold px-3 py-2 text-white hover:bg-ink sm:px-4"
            aria-label={ar ? "Switch to English" : "التبديل إلى العربية"}>
            <Flag lang={other} />
            <span className="max-sm:hidden">{ar ? "English" : "العربية"}</span>
          </Link>
          <Link href={contactHref} onClick={close} className="btn btn-gold max-md:hidden">{book}</Link>
          <button type="button" className="flex size-11 items-center justify-center text-[24px] text-white xl:hidden" aria-expanded={open} aria-controls="mobile-nav"
            aria-label={ar ? "القائمة" : "Menu"} onClick={() => setOpen(!open)}>
            <Icon name={open ? "close" : "menu"} />
          </button>
        </div>
      </div>

      {open && (
        <nav id="mobile-nav" className="rise max-h-[calc(100dvh-76px)] overflow-y-auto border-t border-white/10 xl:hidden" aria-label={ar ? "قائمة الجوال" : "Mobile navigation"}>
          <div className="shell flex flex-col py-3">
            {nav.map((n) => (
              <Link key={n.href} href={n.href} prefetch aria-current={current(n.href)} onClick={close} className={`${link(n.href)} py-3`}>{n.label}</Link>
            ))}
            <Link href={contactHref} onClick={close} className="btn btn-gold my-3 md:hidden">{book}</Link>
          </div>
        </nav>
      )}
    </header>
  );
}
