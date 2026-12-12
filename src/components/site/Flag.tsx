import type { Lang } from "@/lib/types";

/** Icon for a site language: the UK flag for English, the Saudi flag for Arabic. Decorative; always pair with a label. */
export function Flag({ lang }: { lang: Lang }) {
  if (lang === "ar") {
    // eslint-disable-next-line @next/next/no-img-element -- a tiny SVG gains nothing from the image optimizer
    return <img src="/images/flag-sa.svg" alt="" width={30} height={20} className="h-5 w-[30px] shrink-0 rounded-[2px] object-cover" />;
  }
  return (
    <svg viewBox="0 0 60 40" aria-hidden="true" className="h-5 w-[30px] shrink-0 rounded-[2px]">
      <path fill="#012169" d="M0 0h60v40H0z" />
      <path stroke="#fff" strokeWidth="8" d="m0 0 60 40M60 0 0 40" />
      <path stroke="#c8102e" strokeWidth="3" d="m0 0 60 40M60 0 0 40" />
      <path stroke="#fff" strokeWidth="13" d="M30 0v40M0 20h60" />
      <path stroke="#c8102e" strokeWidth="8" d="M30 0v40M0 20h60" />
    </svg>
  );
}
