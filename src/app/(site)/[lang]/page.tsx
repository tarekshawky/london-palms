import { SitePage, siteMetadata } from "@/components/site/SitePage";

type Props = { params: Promise<{ lang: string }>; searchParams: Promise<{ preview?: string }> };

export async function generateMetadata({ params }: Props) {
  return siteMetadata((await params).lang, "home");
}

export default async function Home({ params, searchParams }: Props) {
  return <SitePage lang={(await params).lang} slug="home" preview={(await searchParams).preview === "1"} />;
}
