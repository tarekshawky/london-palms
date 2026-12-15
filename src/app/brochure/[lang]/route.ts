import { getBrochurePdf } from "@/lib/db";
import { isLang } from "@/lib/types";

/** The brochure made in the dashboard, or the one that ships with the site until there is one. */
export async function GET(_req: Request, { params }: { params: Promise<{ lang: string }> }) {
  const { lang } = await params;
  if (!isLang(lang)) return new Response(null, { status: 404 });
  const name = `london-palms-brochure-${lang}.pdf`;
  const pdf = await getBrochurePdf(lang);
  if (!pdf) return new Response(null, { status: 302, headers: { Location: `/${name}`, "Cache-Control": "no-store" } });
  return new Response(new Uint8Array(pdf), {
    headers: { "Content-Type": "application/pdf", "Content-Disposition": `attachment; filename="${name}"`, "Cache-Control": "no-cache", "X-Robots-Tag": "noindex" },
  });
}
