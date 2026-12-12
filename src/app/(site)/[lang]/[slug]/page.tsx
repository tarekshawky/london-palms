import { SitePage, siteMetadata } from "@/components/site/SitePage";

type Props = { params: Promise<{ lang: string; slug: string }>; searchParams: Promise<{ preview?: string }> };

export async function generateMetadata({ params }: Props) {
  const { lang, slug } = await params;
  return siteMetadata(lang, slug);
}

export default async function InnerPage({ params, searchParams }: Props) {
  const { lang, slug } = await params;
  return <SitePage lang={lang} slug={slug} preview={(await searchParams).preview === "1"} />;
}
