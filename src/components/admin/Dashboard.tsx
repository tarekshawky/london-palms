"use client";

import { useEffect, useState, useTransition } from "react";
import { logout, publishAll, savePage } from "@/app/admin/actions";
import { Icon } from "@/components/Icon";
import type { PageRow } from "@/lib/db";
import type { Brochure } from "@/lib/brochure";
import type { Headings } from "@/lib/headings";
import type { Admin, Inquiry, Lang, Media, Page, Result, Settings } from "@/lib/types";
import { AdminsTab } from "./AdminsTab";
import { BrochureTab } from "./BrochureTab";
import { ContentTab } from "./ContentTab";
import { HeadingsTab } from "./HeadingsTab";
import { InquiriesTab } from "./InquiriesTab";
import { MediaTab } from "./MediaTab";
import { SeoTab } from "./SeoTab";
import { SettingsTab } from "./SettingsTab";
import { DashProvider } from "./shared";
import { errors, roleNames, ui } from "./strings";

type Props = { me: Admin; initialLang: Lang; initialTab?: string; initialPage?: string; initialEdit?: Lang; initialBlock?: string; pages: PageRow[]; settings: Settings; headings: Headings; brochure: Brochure; media: Media[]; inquiries: Inquiry[]; admins: Admin[] };
const TABS = [
  ["content", "edit_document"],
  ["seo", "public"],
  ["admins", "admin_panel_settings"],
  ["media", "photo_library"],
  ["inquiries", "mark_email_unread"],
  ["brochure", "description"],
  ["headings", "edit"],
  ["settings", "settings"],
] as const;
type Tab = (typeof TABS)[number][0];

/** Which permission opens each section; the admins section always opens, for changing one's own password. */
const NEEDS: Record<Tab, (has: (p: Admin["perms"][number]) => boolean) => boolean> = {
  content: (has) => has("edit"),
  seo: (has) => has("edit") || has("publish"),
  admins: () => true,
  media: (has) => has("media"),
  inquiries: (has) => has("inquiries"),
  brochure: (has) => has("publish"),
  headings: (has) => has("publish"),
  settings: (has) => has("publish"),
};

export function Dashboard({ me, initialLang, initialTab, initialPage, initialEdit, initialBlock, pages, settings, headings, brochure, media, inquiries, admins }: Props) {
  const [lang, setLang] = useState(initialLang);
  // The open section and page live in the address (?tab=…&page=…), so a reload comes back to them.
  const [tab, setTab] = useState<Tab>(() => {
    const allowed = TABS.map(([id]) => id).filter((id) => NEEDS[id]((p) => me.perms.includes(p)));
    return allowed.find((id) => id === initialTab) ?? allowed[0];
  });
  const [page, setPage] = useState<Page>(() => (pages.find((p) => p.draft.slug === initialPage) ?? pages[0]).draft);
  // Which language of the page is being edited, separate from the dashboard's own language.
  const [editLang, setEditLang] = useState<Lang>(initialEdit ?? initialLang);
  const [openBlock, setOpenBlock] = useState<string | null>(() => (page.blocks.some((b) => b.id === initialBlock) ? initialBlock! : null));
  const [dirty, setDirty] = useState(false);
  const [adding, setAdding] = useState(false);
  const [toastMsg, setToast] = useState<{ text: string; isError: boolean } | null>(null);
  const [busy, start] = useTransition();
  const t = ui[lang];
  const can = (p: Admin["perms"][number]) => me.perms.includes(p);
  const tabs = TABS.filter(([id]) => NEEDS[id](can));

  useEffect(() => {
    if (!toastMsg) return;
    const id = setTimeout(() => setToast(null), toastMsg.isError ? 8000 : 4000);
    return () => clearTimeout(id);
  }, [toastMsg]);

  useEffect(() => {
    const url = new URL(window.location.href);
    url.searchParams.set("tab", tab);
    for (const [key, value] of [["page", page.slug], ["edit", editLang]] as const) {
      if (tab === "content" || tab === "seo") url.searchParams.set(key, value);
      else url.searchParams.delete(key);
    }
    if (tab === "content" && openBlock) url.searchParams.set("block", openBlock);
    else url.searchParams.delete("block");
    if (url.href !== window.location.href) window.history.replaceState(null, "", url);
  }, [tab, page.slug, editLang, openBlock]);

  useEffect(() => {
    if (!dirty) return;
    const warn = (e: BeforeUnloadEvent) => e.preventDefault();
    addEventListener("beforeunload", warn);
    return () => removeEventListener("beforeunload", warn);
  }, [dirty]);

  const toast = (text: string, isError = false) => setToast({ text, isError });

  function run<T>(action: () => Promise<Result<T>>, success?: string): Promise<T | null> {
    return new Promise((resolve) => {
      start(async () => {
        try {
          const res = await action();
          if (res.ok) {
            if (success) toast(success);
            resolve(res);
            return;
          }
          toast(errors[lang][res.error], true);
        } catch {
          toast(t.failed, true);
        }
        resolve(null);
      });
    });
  }

  async function commit(next: Page, message: string = t.saved) {
    setPage(next);
    setDirty(true);
    const ok = (await run(() => savePage(next), message)) !== null;
    if (ok) setDirty(false);
    return ok;
  }

  async function openPage(next: Page, to: Tab = "content") {
    if (next.slug !== page.slug) {
      if (dirty && !(await commit(page))) return;
      setPage(next);
      setOpenBlock(null);
    }
    setTab(to);
    if (tab !== to) window.scrollTo(0, 0);
  }

  async function publish() {
    if (dirty && !(await commit(page))) return;
    await run(publishAll, t.published);
  }

  function switchLang() {
    const next: Lang = lang === "en" ? "ar" : "en";
    document.cookie = `lp_dash_lang=${next}; path=/; max-age=31536000; samesite=lax`;
    document.documentElement.lang = next;
    document.documentElement.dir = next === "ar" ? "rtl" : "ltr";
    setLang(next);
    setToast(null);
  }

  const pending = inquiries.filter((i) => i.status === "pending").length;
  const changed = pages.filter((p) => p.changed).length;
  const kpis = [
    [t.kPages, pages.filter((p) => p.live).length, t.kPagesSub],
    ...(can("admins") ? [[t.kAdmins, admins.filter((a) => a.active).length, t.kAdminsSub]] : []),
    [t.kMedia, media.length, t.kMediaSub],
    ...(can("inquiries") ? [[t.kInq, pending, t.kInqSub]] : []),
  ] as [string, number, string][];
  const tabTitles: Record<Tab, string> = { content: t.headContent, seo: t.seoHead, admins: can("admins") ? t.admins : t.account, media: t.media, inquiries: t.inquiries, brochure: t.brochure, headings: t.headings, settings: t.settings };
  const initials = me.name.split(/\s+/).slice(0, 2).map((w) => w[0]).join("").toUpperCase();

  return (
    <DashProvider value={{ t, lang, can, media, busy, toast, run }}>
      <div className="flex min-h-dvh flex-col lg:flex-row">
        <aside className="flex w-full shrink-0 flex-col border-gold/30 bg-navy text-white max-lg:border-b lg:sticky lg:top-0 lg:h-dvh lg:w-72 lg:overflow-y-auto lg:border-e">
          <div className="flex items-center gap-4 border-b border-mist/20 p-4 lg:p-6">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={settings.logo} alt="" className="size-10 shrink-0 rounded-base border border-gold/50 object-contain" />
            <div className="flex min-w-0 flex-col">
              <span className="font-display text-title-md">{t.brand}</span>
              <span className="text-label-sm text-gold">{t.sub}</span>
            </div>
            <form action={logout} className="ms-auto lg:hidden">
              <button className="p-2 text-[20px] text-mist" aria-label={t.signOut}><Icon name="logout" className="rtl:-scale-x-100" /></button>
            </form>
          </div>

          <nav className="flex shrink-0 gap-1 overflow-x-auto p-4 lg:flex-col lg:overflow-visible" aria-label={t.sub}>
            {tabs.map(([id, icon]) => (
              <button key={id} type="button" onClick={() => setTab(id)} aria-current={tab === id ? "page" : undefined}
                className={`flex shrink-0 items-center gap-3 rounded-base px-4 py-3 text-start text-label-lg transition-colors ${tab === id ? "bg-ink text-gold" : "text-mist hover:bg-ink/60"}`}>
                <Icon name={icon} className="text-[20px]" />
                {id === "seo" ? "SEO" : id === "admins" && !can("admins") ? t.account : t[id]}
                {id === "inquiries" && pending > 0 && (
                  <span className="ms-auto rounded-full bg-gold px-2 font-mono text-mono-sm text-ink tabular-nums">{pending}</span>
                )}
              </button>
            ))}
          </nav>

          {can("edit") && <div className="hidden shrink-0 flex-col gap-1 border-t border-mist/20 p-4 lg:flex">
            <div className="flex items-center justify-between px-1 pb-1">
              <span className="text-label-sm uppercase tracking-wider text-gold">{t.pages}</span>
              {can("create") && (
                <button type="button" onClick={() => { setTab("content"); setAdding(true); }} className="inline-flex items-center gap-1 rounded-base bg-gold px-2 py-1 text-label-sm text-ink hover:bg-gold-soft">
                  <Icon name="add" className="text-[16px]" />{t.add}
                </button>
              )}
            </div>
            {pages.map(({ draft: p }) => (
              <div key={p.slug} className={`flex items-center rounded-base ${p.slug === page.slug && tab === "content" ? "bg-ink text-gold" : "text-mist hover:bg-ink/60"}`}>
                <button type="button" onClick={() => openPage(p)} className="min-w-0 flex-1 truncate px-2 py-2 text-start text-label-sm">{lang === "ar" ? p.titleAr : p.titleEn}</button>
                <a href={`/${lang}${p.slug === "home" ? "" : `/${p.slug}`}?preview=1`} target="_blank" aria-label={`${t.preview}: ${lang === "ar" ? p.titleAr : p.titleEn}`} className="p-2">
                  <Icon name="open_in_new" className="block text-[16px]" />
                </a>
              </div>
            ))}
          </div>}

          <div className="mt-auto hidden shrink-0 flex-col gap-3 border-t border-mist/20 p-6 lg:flex">
            <div className="flex items-center gap-2">
              <span className="flex size-9 shrink-0 items-center justify-center rounded-full bg-gold text-label-lg text-ink">{initials}</span>
              <div className="flex min-w-0 flex-col">
                <span className="truncate text-body-sm font-bold">{me.name}</span>
                <span className="text-label-sm text-gold">{roleNames[lang][me.role].split(" (")[0]}</span>
              </div>
            </div>
            <a href={`/${lang}`} target="_blank" className="inline-flex items-center gap-2 text-label-sm text-mist hover:text-gold"><Icon name="open_in_new" className="text-[16px]" />{t.viewSite}</a>
            <form action={logout}>
              <button className="inline-flex items-center gap-2 text-label-sm text-mist hover:text-gold"><Icon name="logout" className="text-[16px] rtl:-scale-x-100" />{t.signOut}</button>
            </form>
          </div>
        </aside>

        <div className="flex min-w-0 flex-1 flex-col">
          <header className="top-0 z-20 flex flex-wrap lg:sticky items-center justify-between gap-4 border-b border-line bg-white px-4 py-4 md:px-8">
            <div className="flex flex-col">
              <h1 className="font-display text-headline-md">{tabTitles[tab]}</h1>
              <span className="text-body-sm text-muted max-md:hidden lg:max-xl:hidden">{t.headSub}</span>
            </div>
            <div className="flex items-center gap-3">
              <button type="button" onClick={switchLang} lang={lang === "en" ? "ar" : "en"} className="btn btn-line px-4 py-2">
                <Icon name="translate" className="text-[16px] text-gold-text" />{lang === "en" ? "العربية" : "English"}
              </button>
              {can("publish") && (
                <button type="button" onClick={publish} disabled={busy || (!dirty && changed === 0)} className="btn btn-gold px-4 py-2">
                  <Icon name="publish" className="text-[16px]" />{t.publish}
                  {changed > 0 && <span className="rounded-full bg-ink px-2 font-mono text-mono-sm text-gold tabular-nums">{changed}</span>}
                </button>
              )}
            </div>
          </header>

          <main className="flex flex-1 flex-col gap-8 p-4 md:p-8">
            {tab === "content" && (
              <section className="grid grid-cols-2 gap-4 xl:grid-cols-4">
                {kpis.map(([label, value, sub]) => (
                  <article key={label} className="card flex flex-col gap-1 p-4 md:p-6">
                    <span className="text-label-sm uppercase tracking-wider text-muted">{label}</span>
                    <span className="font-display text-headline-lg tabular-nums">{value}</span>
                    <span className="text-body-sm text-muted">{sub}</span>
                  </article>
                ))}
              </section>
            )}
            {tab === "content" && (
              <ContentTab
                pages={pages} page={page} dirty={dirty} adding={adding} setAdding={setAdding}
                onEdit={(p) => { setPage(p); setDirty(true); }} onCommit={commit} onOpen={openPage} onSeo={() => openPage(page, "seo")} editLang={editLang} setEditLang={setEditLang} openBlock={openBlock} setOpenBlock={setOpenBlock}
                onDeleted={() => { setDirty(false); setOpenBlock(null); setPage(pages[0].draft); }}
              />
            )}
            {tab === "seo" && (
              <SeoTab pages={pages} page={page} dirty={dirty} settings={settings} onEdit={(p) => { setPage(p); setDirty(true); }} onCommit={commit} onSelect={(p) => openPage(p, "seo")} editLang={editLang} setEditLang={setEditLang} />
            )}
            {tab === "admins" && <AdminsTab me={me} admins={admins} />}
            {tab === "media" && <MediaTab />}
            {tab === "inquiries" && <InquiriesTab inquiries={inquiries} />}
            {tab === "brochure" && <BrochureTab saved={brochure} settings={settings} />}
            {tab === "headings" && <HeadingsTab headings={headings} />}
            {tab === "settings" && <SettingsTab settings={settings} />}
          </main>
        </div>
      </div>

      <div aria-live="polite" className="pointer-events-none fixed inset-x-4 bottom-6 z-50 flex justify-center">
        {toastMsg && (
          <div className={`rise pointer-events-auto flex items-center gap-3 rounded-base border p-4 text-label-lg ${toastMsg.isError ? "border-error bg-error-soft text-error" : "border-gold bg-gold-soft text-on-gold-soft"}`}>
            {!toastMsg.isError && <Icon name="check_circle" className="text-[20px]" />}
            {toastMsg.text}
            <button type="button" onClick={() => setToast(null)} aria-label={t.close}><Icon name="close" className="block text-[16px]" /></button>
          </div>
        )}
      </div>
    </DashProvider>
  );
}
