"use client";

import { useState } from "react";
import { saveSettings } from "@/app/admin/actions";
import { Icon } from "@/components/Icon";
import type { PageRow } from "@/lib/db";
import { DESC_RANGE, TITLE_RANGE, seoChecks, seoScore, shareImage, type SeoCheck } from "@/lib/seo";
import type { Lang, Page, Settings } from "@/lib/types";
import { Field, ImagePicker, SectionHead, useDash } from "./shared";

type Props = {
  pages: PageRow[];
  page: Page;
  dirty: boolean;
  settings: Settings;
  onEdit: (p: Page) => void;
  onCommit: (p: Page) => Promise<boolean>;
  onSelect: (p: Page) => void;
  editLang: Lang;
  setEditLang: (l: Lang) => void;
};

export function SeoTab({ pages, page, dirty, settings, onEdit, onCommit, onSelect, editLang, setEditLang }: Props) {
  const { t, lang, can, busy } = useDash();
  if (!can("edit") && !can("publish")) return <p className="text-muted">{t.noPerm}</p>;

  // The open page's unsaved edits count towards the scores straight away.
  const drafts = pages.map((r) => (r.draft.slug === page.slug ? page : r.draft));
  const score = (p: Page, l: Lang) => seoScore(seoChecks(p, drafts, l));

  return (
    <div className="flex flex-col gap-8">
      <SectionHead title={t.seoHead} sub={t.seoHeadSub} />
      {can("edit") && (
        <div className="grid items-start gap-8 xl:grid-cols-12">
          <div className="card flex flex-col gap-1 p-4 md:p-6 xl:col-span-4">
            <h3 className="pb-2 text-title-lg">{t.selectPage}</h3>
            {drafts.map((p) => {
              const on = p.slug === page.slug;
              return (
                <button key={p.slug} type="button" aria-current={on || undefined} onClick={() => onSelect(p)}
                  className={`flex items-center justify-between gap-2 rounded-base border p-4 text-start text-label-lg transition-colors ${on ? "border-navy bg-navy text-white" : "border-line bg-surface-low hover:border-gold"}`}>
                  <span>{lang === "ar" ? p.titleAr : p.titleEn}{!p.published && <span className={`block text-label-sm ${on ? "text-mist" : "text-muted"}`}>{t.draft}</span>}</span>
                  <span className="flex shrink-0 gap-2 text-label-sm tabular-nums" dir="ltr">
                    {(["en", "ar"] as const).map((l) => (
                      <span key={l} className={`rounded-base px-2 py-1 ${score(p, l) === 100 ? "bg-gold-soft text-on-gold-soft" : "bg-error-soft text-error"}`}>{l.toUpperCase()} {score(p, l)}%</span>
                    ))}
                  </span>
                </button>
              );
            })}
          </div>
          <form className="card flex min-w-0 flex-col gap-5 p-4 md:p-8 xl:col-span-8" onSubmit={(e) => { e.preventDefault(); onCommit(page); }}>
            <div className="flex flex-wrap items-center justify-between gap-4 border-b border-line pb-4">
              <h3 className="font-display text-headline-md">{lang === "ar" ? page.titleAr : page.titleEn}</h3>
              <div className="flex gap-1 rounded-base border border-line bg-surface-low p-1">
                {(["en", "ar"] as const).map((l) => (
                  <button key={l} type="button" aria-pressed={editLang === l} onClick={() => setEditLang(l)}
                    className={`rounded-base px-4 py-2.5 text-label-sm ${editLang === l ? "bg-navy text-white" : ""}`}>{l === "en" ? "English (EN)" : "العربية (AR)"}</button>
                ))}
              </div>
            </div>
            <PageSeo page={page} drafts={drafts} editLang={editLang} settings={settings} onEdit={onEdit} />
            <div className="flex flex-wrap items-center justify-end gap-4 border-t border-line pt-4">
              {dirty && <span className="text-body-sm text-gold-text">{t.unsaved}</span>}
              <button disabled={busy} className="btn btn-dark">{t.saveSeo}</button>
            </div>
          </form>
        </div>
      )}
      {can("publish") && <SiteSeo settings={settings} />}
    </div>
  );
}

function Counter({ value, range }: { value: string; range: readonly [number, number] }) {
  const { t } = useDash();
  const n = value.trim().length;
  const ok = n >= range[0] && n <= range[1];
  return <span className={`text-body-sm tabular-nums ${ok ? "text-muted" : "text-error"}`}>{n} {t.chars} · {t.best} <bdi dir="ltr">{range[0]}–{range[1]}</bdi></span>;
}

function PageSeo({ page, drafts, editLang, settings, onEdit }: { page: Page; drafts: Page[]; editLang: Lang; settings: Settings; onEdit: (p: Page) => void }) {
  const { t } = useDash();
  const text = page[editLang];
  const dir = editLang === "ar" ? "rtl" : "ltr";
  const set = (key: "seoTitle" | "seoDesc", value: string) => onEdit({ ...page, [editLang]: { ...text, [key]: value } });
  const checks = seoChecks(page, drafts, editLang);
  const labels: Record<SeoCheck, string> = { title: t.chkTitle, unique: t.chkUnique, desc: t.chkDesc, heading: t.chkHeading, index: t.chkIndex };
  const site = settings.siteUrl.replace(/^https?:\/\//, "") || "your-website.co.uk";

  return (
    <>
      <div className="flex flex-col gap-1">
        <span className="label">{t.googlePreview}</span>
        <div className="rounded-base border border-line bg-white p-4" dir={dir} lang={editLang}>
          <p className="text-body-sm text-muted"><bdi dir="ltr">{site} › {editLang}{page.slug === "home" ? "" : ` › ${page.slug}`}</bdi></p>
          <p className="truncate text-[20px] leading-7 text-[#1a0dab]">{text.seoTitle || text.headline}</p>
          <p className="line-clamp-2 text-body-sm text-muted">{text.seoDesc}</p>
        </div>
      </div>
      <Field label={t.seoTitle}>
        <input className="field" dir={dir} maxLength={200} value={text.seoTitle} onChange={(e) => set("seoTitle", e.target.value)} />
        <Counter value={text.seoTitle} range={TITLE_RANGE} />
      </Field>
      <Field label={t.seoDesc}>
        <textarea rows={3} className="field" dir={dir} maxLength={500} value={text.seoDesc} onChange={(e) => set("seoDesc", e.target.value)} />
        <Counter value={text.seoDesc} range={DESC_RANGE} />
      </Field>
      <div className="flex flex-col gap-1">
        <span className="label">{t.shareImage}</span>
        <p className="text-body-sm text-muted">{t.shareImageSub}</p>
        <ImagePicker label={t.shareImage} value={page.ogImage ?? ""} allowNone onChange={(ogImage) => onEdit({ ...page, ogImage })} />
        {!page.ogImage && (
          <p className="flex items-center gap-2 text-body-sm text-muted">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={shareImage(page, settings)} alt="" className="h-8 w-12 rounded-sm object-cover" />{t.shareAuto}
          </p>
        )}
      </div>
      <label className="flex items-center gap-3 text-label-lg">
        <input type="checkbox" className="size-5 accent-navy" checked={!page.noindex} onChange={(e) => onEdit({ ...page, noindex: !e.target.checked })} />
        {t.allowGoogle}
      </label>
      <div className="flex flex-col gap-2 rounded-base bg-surface-low p-4">
        <p className="text-title-md">{t.seoScore}: <span className="tabular-nums">{seoScore(checks)}%</span></p>
        <ul className="flex flex-col gap-1">
          {(Object.keys(labels) as SeoCheck[]).map((k) => (
            <li key={k} className={`flex items-center gap-2 text-body-sm ${checks[k] ? "" : "text-error"}`}>
              <Icon name={checks[k] ? "check_circle" : "close"} className={`text-[18px] ${checks[k] ? "text-gold-text" : ""}`} />
              {labels[k]}<span className="sr-only">: {checks[k] ? t.ok : t.needsFix}</span>
            </li>
          ))}
        </ul>
      </div>
    </>
  );
}

function SiteSeo({ settings }: { settings: Settings }) {
  const { t, run, busy } = useDash();
  const [s, setS] = useState(settings);
  const set = (key: keyof Settings, value: string) => setS((cur) => ({ ...cur, [key]: value }));
  const input = (key: keyof Settings, label: string, hint: string, placeholder = "") => (
    <Field label={label} hint={hint}><input className="field" dir="ltr" placeholder={placeholder} value={s[key]} onChange={(e) => set(key, e.target.value)} /></Field>
  );
  return (
    <form className="card grid gap-5 p-4 sm:grid-cols-2 md:p-8" onSubmit={(e) => { e.preventDefault(); run(() => saveSettings(s), t.settingsSaved); }}>
      <div className="sm:col-span-2">
        <h3 className="text-title-lg">{t.siteSeo}</h3>
        <p className="text-body-sm text-muted">{t.siteSeoSub}</p>
      </div>
      <div className="sm:col-span-2">{input("siteUrl", t.siteUrl, t.siteUrlHint, "https://www.example.co.uk")}</div>
      {input("googleVerification", t.googleVer, t.verHint)}
      {input("bingVerification", t.bingVer, t.verHint)}
      <div className="flex flex-col gap-1 sm:col-span-2">
        <span className="label">{t.defaultShare}</span>
        <ImagePicker label={t.defaultShare} value={s.ogImage} allowNone onChange={(v) => set("ogImage", v)} />
      </div>
      <div className="flex flex-wrap items-center justify-between gap-4 border-t border-line pt-4 sm:col-span-2">
        <div className="flex gap-6 text-label-lg">
          <a href="/sitemap.xml" target="_blank" className="underline">sitemap.xml</a>
          <a href="/robots.txt" target="_blank" className="underline">robots.txt</a>
        </div>
        <button disabled={busy} className="btn btn-dark">{t.saveSiteSeo}</button>
      </div>
    </form>
  );
}
