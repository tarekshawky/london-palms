import type { Metadata } from "next";
import { fontVariables } from "@/app/fonts";
import "@/app/globals.css";
import { getSettings } from "@/lib/db";
import { getDashLang } from "@/lib/dash-lang";

export const dynamic = "force-dynamic";

export async function generateMetadata(): Promise<Metadata> {
  return { title: "Admin Dashboard — London Palms Services Ltd", robots: { index: false, follow: false }, icons: { icon: (await getSettings()).favicon } };
}

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  const lang = await getDashLang();
  return (
    <html lang={lang} dir={lang === "ar" ? "rtl" : "ltr"} className={fontVariables} suppressHydrationWarning>
      <body>{children}</body>
    </html>
  );
}
