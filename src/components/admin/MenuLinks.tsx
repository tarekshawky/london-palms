"use client";

import { savePage } from "@/app/admin/actions";
import type { PageRow } from "@/lib/db";
import type { Page } from "@/lib/types";
import { useDash } from "./shared";

/** Chooses, page by page, whether a link appears in the navbar and in the footer. */
export function MenuLinks({ pages, page, onCommit }: { pages: PageRow[]; page: Page; onCommit: (p: Page) => Promise<boolean> }) {
  const { t, lang, run, busy } = useDash();

  function set(p: Page, patch: Partial<Page>) {
    // The open page may hold unsaved edits, so it is saved from the editor's copy.
    if (p.slug === page.slug) onCommit({ ...page, ...patch });
    else run(() => savePage({ ...p, ...patch }), t.saved);
  }

  const rows = pages.map((r) => (r.draft.slug === page.slug ? { ...r, draft: page } : r)).filter((r) => r.draft.slug !== "home");
  return (
    <div className="card flex flex-col gap-4 p-4 md:p-6">
      <div>
        <h2 className="text-title-lg">{t.linksTitle}</h2>
        <p className="text-body-sm text-muted">{t.linksSub}</p>
      </div>
      <table className="w-full text-start">
        <thead>
          <tr className="border-b border-line text-label-sm text-muted">
            <th scope="col" className="py-2 text-start">{t.page}</th>
            <th scope="col" className="w-16 py-2 text-center">{t.navbar}</th>
            <th scope="col" className="w-16 py-2 text-center">{t.footer}</th>
          </tr>
        </thead>
        <tbody>
          {rows.map(({ draft: p }) => {
            const name = lang === "ar" ? p.titleAr : p.titleEn;
            const toggle = (label: string, checked: boolean, patch: (on: boolean) => Partial<Page>) => (
              <td className="text-center">
                <label className="inline-flex cursor-pointer p-3">
                  <input type="checkbox" className="size-5 accent-navy" disabled={busy} checked={checked}
                    aria-label={`${name}: ${label}`} onChange={(e) => set(p, patch(e.target.checked))} />
                </label>
              </td>
            );
            return (
              <tr key={p.slug} className="border-b border-line last:border-0">
                <th scope="row" className="py-1 text-start text-label-lg">
                  {name}
                  {!p.published && <span className="block text-label-sm text-muted">{t.draft}</span>}
                </th>
                {toggle(t.navbar, p.nav === true, (nav) => ({ nav }))}
                {toggle(t.footer, p.footer !== false, (footer) => ({ footer }))}
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}
