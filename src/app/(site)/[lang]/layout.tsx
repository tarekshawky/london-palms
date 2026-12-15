import type { Metadata } from "next";
import { fontVariables } from "@/app/fonts";
import "@/app/globals.css";
import { Footer } from "@/components/site/Footer";
import { Header } from "@/components/site/Header";
import { baseUrl } from "@/lib/base-url";
import { getHeadings, getSettings, livePages } from "@/lib/db";
import { headingVars } from "@/lib/headings";
import { linksFor, navFor } from "@/lib/site";
import type { Lang } from "@/lib/types";

export const dynamic = "force-dynamic";

type Props = { children: React.ReactNode; params: Promise<{ lang: string }> };

export async function generateMetadata(): Promise<Metadata> {
  const { favicon, googleVerification, bingVerification } = await getSettings();
  return {
    metadataBase: new URL(await baseUrl()),
    icons: { icon: favicon, apple: favicon },
    verification: {
      ...(googleVerification && { google: googleVerification }),
      ...(bingVerification && { other: { "msvalidate.01": bingVerification } }),
    },
  };
}

export default async function SiteLayout({ children, params }: Props) {
  // Unknown languages 404 in the page itself; the shell falls back to English.
  const lang: Lang = (await params).lang === "ar" ? "ar" : "en";
  const settings = await getSettings();
  const pages = await livePages();
  return (
    <html lang={lang} dir={lang === "ar" ? "rtl" : "ltr"} className={fontVariables} style={headingVars(await getHeadings())} data-scroll-behavior="smooth">
      <body className="site flex min-h-dvh flex-col">
        <Header lang={lang} logo={settings.logo} nav={navFor(pages, lang)} contactHref={linksFor(pages, lang).contact} />
        <main id="top" className="flex-1">{children}</main>
        <Footer lang={lang} settings={settings} pages={pages} />
      </body>
    </html>
  );
}
