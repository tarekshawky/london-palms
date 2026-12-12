import Link from "next/link";

export default function NotFound() {
  return (
    <section className="shell flex flex-col items-start gap-6 py-24">
      <h1 className="font-display text-headline-lg">
        <span className="in-[[lang=ar]]:hidden">Page not found</span>
        <span className="not-in-[[lang=ar]]:hidden">الصفحة غير موجودة</span>
      </h1>
      <div className="flex gap-4">
        <Link href="/en" className="btn btn-dark">English home</Link>
        <Link href="/ar" className="btn btn-dark" lang="ar">الصفحة الرئيسية</Link>
      </div>
    </section>
  );
}
