"use client";

import { useEffect, useState } from "react";
import { createPage, deletePage, movePage } from "@/app/admin/actions";
import { Icon } from "@/components/Icon";
import type { PageRow } from "@/lib/db";
import { BLOCK_TYPES, type Block, type BlockText, type BlockType, type Lang, type Page, type PageText } from "@/lib/types";
import { Field, ImagePicker, useDash } from "./shared";
import { ItemsEditor } from "./ItemsEditor";
import { MenuLinks } from "./MenuLinks";
import { blockNames } from "./strings";

type Props = {
  pages: PageRow[];
  page: Page;
  dirty: boolean;
  adding: boolean;
  setAdding: (v: boolean) => void;
  onEdit: (p: Page) => void;
  onCommit: (p: Page, message?: string) => Promise<boolean>;
  onOpen: (p: Page) => void;
  onDeleted: () => void;
  onSeo: () => void;
  editLang: Lang;
  setEditLang: (l: Lang) => void;
  openBlock: string | null;
  setOpenBlock: (id: string | null) => void;
};

export function ContentTab({ pages, page, dirty, adding, setAdding, onEdit, onCommit, onOpen, onDeleted, onSeo, editLang, setEditLang, openBlock, setOpenBlock }: Props) {
  const { t, lang, can, run, busy } = useDash();
  if (!can("edit")) return <p className="text-muted">{t.noPerm}</p>;

  async function remove(p: Page) {
    if (!confirm(`${name(p)}\n${t.confirmDelete}`)) return;
    if ((await run(() => deletePage(p.slug), t.done)) && p.slug === page.slug) onDeleted();
  }
  const name = (p: Page) => (lang === "ar" ? p.titleAr : p.titleEn);
  const text = page[editLang];
  const set = (key: keyof PageText, value: string) => onEdit({ ...page, [editLang]: { ...text, [key]: value } });
  const dir = editLang === "ar" ? "rtl" : "ltr";
  const input = (key: keyof PageText, label: string) => (
    <Field label={label}><input className="field" dir={dir} value={text[key]} onChange={(e) => set(key, e.target.value)} /></Field>
  );

  return (
    <div className="grid items-start gap-8 xl:grid-cols-12">
      {adding && can("create") && <NewPage onClose={() => setAdding(false)} onCreated={(p) => { setAdding(false); onOpen(p); }} />}

      <div className="flex flex-col gap-8 xl:col-span-4">
      <div className="card flex flex-col gap-4 p-4 md:p-6">
        <div className="flex items-start justify-between gap-2">
          <div>
            <h2 className="text-title-lg">{t.selectPage}</h2>
            <p className="text-body-sm text-muted">{t.selectPageSub}</p>
          </div>
          {can("create") && <button type="button" onClick={() => setAdding(true)} className="btn btn-dark btn-sm px-3"><Icon name="add" className="text-[16px]" />{t.add}</button>}
        </div>
        <div className="flex flex-col gap-1">
          {pages.map(({ draft: p, live }, i) => {
            const on = p.slug === page.slug;
            return (
              <div key={p.slug} className={`flex flex-col rounded-base border transition-colors ${on ? "border-navy bg-navy text-white" : "border-line bg-surface-low hover:border-gold"}`}>
                <button type="button" onClick={() => onOpen(p)} aria-current={on || undefined} className="flex items-center justify-between gap-2 p-4 text-start text-label-lg">
                  {name(p)}
                  <span className={`text-label-sm ${on ? "text-gold" : live ? "text-gold-text" : "text-muted"}`}>{live ? t.live : t.draft}</span>
                </button>
                {on && p.slug !== "home" && (
                  <div className="flex gap-1 px-4 pb-4 text-on-surface">
                    <IconButton icon="arrow_upward" label={t.up} disabled={busy || i <= 1} onClick={() => run(() => movePage(p.slug, -1))} />
                    <IconButton icon="arrow_downward" label={t.down} disabled={busy || i === pages.length - 1} onClick={() => run(() => movePage(p.slug, 1))} />
                    {can("delete") && <IconButton icon="delete" label={t.deletePage} danger disabled={busy} onClick={() => remove(p)} />}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>

      <MenuLinks pages={pages} page={page} onCommit={onCommit} />
      </div>

      <div className="flex min-w-0 flex-col gap-8 xl:col-span-8">
        <div className="card flex flex-col gap-6 p-4 md:p-8">
          <div className="flex flex-wrap items-center justify-between gap-4 border-b border-line pb-4">
            <div>
              <p className="text-label-sm uppercase tracking-wider text-gold-text">{t.editing}</p>
              <h2 className="font-display text-headline-md">{name(page)}</h2>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <a href={`/${editLang}${page.slug === "home" ? "" : `/${page.slug}`}?preview=1`} target="_blank" className="btn btn-line btn-sm">
                <Icon name="open_in_new" className="text-[16px] text-gold-text" />{t.preview}
              </a>
              <div className="flex gap-1 rounded-base border border-line bg-surface-low p-1">
                {(["en", "ar"] as const).map((l) => (
                  <button key={l} type="button" aria-pressed={editLang === l} onClick={() => setEditLang(l)}
                    className={`rounded-base px-4 py-2.5 text-label-sm ${editLang === l ? "bg-navy text-white" : ""}`}>{l === "en" ? "English (EN)" : "العربية (AR)"}</button>
                ))}
              </div>
            </div>
          </div>

          <form className="flex flex-col gap-4" onSubmit={(e) => { e.preventDefault(); onCommit(page); }}>
            {input("badge", t.badge)}
            {input("headline", t.headline)}
            <Field label={t.body}><textarea rows={4} className="field" dir={dir} value={text.body} onChange={(e) => set("body", e.target.value)} /></Field>
            <div className="grid gap-4 sm:grid-cols-2">
              {input("cta1", t.cta1)}
              {input("cta2", t.cta2)}
            </div>
            <button type="button" onClick={onSeo} className="btn btn-line self-start px-4 py-2"><Icon name="public" className="text-[16px] text-gold-text" />{t.seo}</button>
            {page.slug !== "home" && (
              <div className="flex flex-col gap-4 rounded-base bg-surface-low p-4">
                <div className="grid gap-4 sm:grid-cols-2">
                  <Field label={`${t.menuName} (EN)`}><input className="field" dir="ltr" required value={page.titleEn} onChange={(e) => onEdit({ ...page, titleEn: e.target.value })} /></Field>
                  <Field label={`${t.menuName} (AR)`}><input className="field" dir="rtl" required value={page.titleAr} onChange={(e) => onEdit({ ...page, titleAr: e.target.value })} /></Field>
                </div>
                <label className="flex items-center gap-3 text-label-lg">
                  <input type="checkbox" className="size-4 accent-navy" checked={page.published} onChange={(e) => onEdit({ ...page, published: e.target.checked })} />
                  {t.showOnSite}
                </label>
                <label className="flex items-center gap-3 text-label-lg">
                  <input type="checkbox" className="size-4 accent-navy" checked={page.nav === true} onChange={(e) => onEdit({ ...page, nav: e.target.checked })} />
                  {t.inMenu}
                </label>
                <label className="flex items-center gap-3 text-label-lg">
                  <input type="checkbox" className="size-4 accent-navy" checked={page.footer !== false} onChange={(e) => onEdit({ ...page, footer: e.target.checked })} />
                  {t.inFooter}
                </label>
              </div>
            )}
            <div className="flex flex-wrap items-center justify-end gap-4 border-t border-line pt-4">
              {page.slug !== "home" && can("delete") && (
                <button type="button" disabled={busy} className="me-auto text-label-lg text-error hover:underline"
                  onClick={() => remove(page)}>
                  {t.deletePage}
                </button>
              )}
              {dirty && <span className="text-body-sm text-gold-text">{t.unsaved}</span>}
              <button disabled={busy} className="btn btn-dark">{t.savePage}</button>
            </div>
          </form>
        </div>

        <Blocks key={page.slug} page={page} onCommit={onCommit} editing={openBlock} setEditing={setOpenBlock} />
      </div>
    </div>
  );
}

function NewPage({ onClose, onCreated }: { onClose: () => void; onCreated: (p: Page) => void }) {
  const { t, run, busy } = useDash();
  return (
    <form className="card rise flex flex-col gap-4 border-gold p-4 md:p-8 xl:col-span-12"
      onSubmit={async (e) => {
        e.preventDefault();
        const f = new FormData(e.currentTarget);
        const res = await run(() => createPage(String(f.get("en")), String(f.get("ar")), String(f.get("slug")), f.get("nav") === "on"), t.pageCreated);
        if (res) onCreated(res.page);
      }}>
      <div className="flex items-center justify-between">
        <h2 className="text-title-lg">{t.newPage}</h2>
        <button type="button" onClick={onClose} aria-label={t.close} className="text-[20px]"><Icon name="close" /></button>
      </div>
      <div className="grid gap-4 md:grid-cols-3">
        <Field label={t.titleEn}><input name="en" required maxLength={100} dir="ltr" className="field" placeholder="e.g. Case Studies" /></Field>
        <Field label={t.titleAr}><input name="ar" required maxLength={100} dir="rtl" className="field" placeholder="مثال: دراسات الحالة" /></Field>
        <Field label={t.slug}><input name="slug" required maxLength={60} dir="ltr" pattern=".*[A-Za-z0-9].*" className="field font-mono" placeholder="case-studies" /></Field>
      </div>
      <label className="flex items-center gap-3 text-label-lg"><input type="checkbox" name="nav" defaultChecked className="size-4 accent-navy" />{t.inMenu}</label>
      <button disabled={busy} className="btn btn-gold self-end">{t.createPage}</button>
    </form>
  );
}

function Blocks({ page, onCommit, editing, setEditing }: { page: Page; onCommit: Props["onCommit"]; editing: string | null; setEditing: (id: string | null) => void }) {
  const { t, lang, busy, can } = useDash();
  const [adding, setAdding] = useState(false);
  const [drag, setDrag] = useState<number | null>(null);
  const blocks = page.blocks;
  const commit = (next: Block[]) => onCommit({ ...page, blocks: next });

  // Coming back with a block already open (after a reload): bring it into view once.
  const [initialOpen] = useState(editing);
  useEffect(() => {
    if (initialOpen) document.getElementById(`block-${initialOpen}`)?.scrollIntoView({ block: "start" });
  }, [initialOpen]);

  function move(from: number, to: number) {
    if (from === to || to < 0 || to >= blocks.length) return;
    const next = [...blocks];
    next.splice(to, 0, ...next.splice(from, 1));
    commit(next);
  }

  async function add(form: FormData) {
    const blank = { eyebrow: "", body: "", cta: "", items: "" };
    const block: Block = {
      id: `b-${crypto.randomUUID().slice(0, 8)}`, type: form.get("type") as BlockType, visible: true, image: "",
      en: { ...blank, title: String(form.get("en")) }, ar: { ...blank, title: String(form.get("ar")) },
    };
    if (await commit(form.get("pos") === "top" ? [block, ...blocks] : [...blocks, block])) {
      setAdding(false);
      setEditing(block.id);
    }
  }

  return (
    <div className="card flex flex-col gap-4 p-4 md:p-8">
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-line pb-4">
        <div className="max-w-md">
          <h3 className="text-title-lg">{t.blocks}</h3>
          <p className="text-body-sm text-muted">{t.blocksSub}</p>
        </div>
        {can("create") && <button type="button" onClick={() => setAdding(!adding)} aria-expanded={adding} className="btn btn-gold px-4 py-2"><Icon name="add_box" className="text-[16px]" />{t.addBlock}</button>}
      </div>

      {adding && can("create") && (
        <form className="rise grid gap-4 rounded-base border border-gold bg-surface-low p-4 sm:grid-cols-2 md:p-6" onSubmit={(e) => { e.preventDefault(); add(new FormData(e.currentTarget)); }}>
          <Field label={t.blockType}>
            <select name="type" className="field">{BLOCK_TYPES.map((b) => <option key={b} value={b}>{blockNames[lang][b]}</option>)}</select>
          </Field>
          <Field label={t.position}>
            <select name="pos" className="field"><option value="bottom">{t.bottom}</option><option value="top">{t.top}</option></select>
          </Field>
          <Field label={t.blockTitleEn}><input name="en" required dir="ltr" className="field" /></Field>
          <Field label={t.blockTitleAr}><input name="ar" required dir="rtl" className="field" /></Field>
          <div className="flex justify-end gap-2 sm:col-span-2">
            <button type="button" onClick={() => setAdding(false)} className="btn btn-line">{t.cancel}</button>
            <button disabled={busy} className="btn btn-dark">{t.insertBlock}</button>
          </div>
        </form>
      )}

      <ol className="flex flex-col gap-2">
        {blocks.map((b, i) => (
          <li key={b.id} id={`block-${b.id}`} draggable={editing === null} onDragStart={() => setDrag(i)} onDragEnd={() => setDrag(null)} onDragOver={(e) => e.preventDefault()}
            onDrop={() => { if (drag !== null) move(drag, i); setDrag(null); }}
            className={`scroll-mt-4 rounded-base border transition-colors hover:border-gold lg:scroll-mt-28 ${editing === b.id ? "border-gold" : "border-line bg-surface-low"} ${drag === i ? "opacity-50" : ""}`}>
            <div className="flex flex-wrap items-center justify-between gap-3 p-3 md:p-4">
              <button type="button" onClick={() => setEditing(editing === b.id ? null : b.id)} aria-expanded={editing === b.id} className="flex min-w-48 flex-1 items-center gap-3 text-start">
                <Icon name="drag_indicator" className="cursor-move text-[16px] text-muted" />
                <span className="rounded-base bg-navy px-2 font-mono text-mono-sm text-gold">{i + 1}</span>
                {/* eslint-disable-next-line @next/next/no-img-element */}
                {b.image && <img src={b.image} alt="" className="h-8 w-10 shrink-0 rounded-sm object-cover" />}
                <span className="flex min-w-0 flex-col">
                  <span className={`text-title-md ${b.visible ? "" : "line-through opacity-50"}`}>{b.type === "hero" ? page[lang].headline : b[lang].title}</span>
                  <span className="text-label-sm text-muted">{blockNames[lang][b.type]}</span>
                </span>
              </button>
              <div className="flex gap-1">
                <IconButton icon="arrow_upward" label={t.up} disabled={busy || i === 0} onClick={() => move(i, i - 1)} />
                <IconButton icon="arrow_downward" label={t.down} disabled={busy || i === blocks.length - 1} onClick={() => move(i, i + 1)} />
                <IconButton icon={b.visible ? "visibility" : "visibility_off"} label={t.toggle} disabled={busy}
                  onClick={() => commit(blocks.map((x) => (x === b ? { ...b, visible: !b.visible } : x)))} />
                {can("delete") && (
                  <IconButton icon="delete" label={t.remove} disabled={busy} danger
                    onClick={() => { if (confirm(t.confirmDelete)) commit(blocks.filter((x) => x !== b)); }} />
                )}
              </div>
            </div>
            {editing === b.id && (
              <BlockEditor block={b} onCancel={() => setEditing(null)}
                onSave={async (next) => { if (await commit(blocks.map((x) => (x.id === b.id ? next : x)))) setEditing(null); }} />
            )}
          </li>
        ))}
      </ol>
    </div>
  );
}

function IconButton({ icon, label, onClick, disabled, danger }: { icon: string; label: string; onClick: () => void; disabled?: boolean; danger?: boolean }) {
  return (
    <button type="button" className={`icon-btn ${danger ? "text-error" : ""}`} aria-label={label} title={label} disabled={disabled} onClick={onClick}>
      <Icon name={icon} />
    </button>
  );
}

// Which fields each block type actually shows on the website.
const USES: Record<BlockType, (keyof BlockText | "image")[]> = {
  hero: ["body", "image"],
  gallery: ["eyebrow", "title", "items"],
  portfolio: ["eyebrow", "title", "body", "items"],
  portfolioTeaser: ["eyebrow", "title", "cta"],
  cards: ["eyebrow", "title", "body", "items"],
  imageText: ["eyebrow", "title", "body", "cta", "image"],
  textImage: ["eyebrow", "title", "body", "cta", "image"],
  services: ["eyebrow", "title", "body", "items", "cta"],
  steps: ["eyebrow", "title", "items"],
  features: ["eyebrow", "title", "body", "items", "image"],
  testimonials: ["eyebrow", "title", "items"],
  faq: ["eyebrow", "title", "items"],
  cta: ["eyebrow", "title", "body", "cta"],
  contact: ["eyebrow", "title", "body", "cta"],
};

function BlockEditor({ block, onSave, onCancel }: { block: Block; onSave: (b: Block) => void; onCancel: () => void }) {
  const { t, busy } = useDash();
  const [b, setB] = useState(block);
  const changed = JSON.stringify(b) !== JSON.stringify(block);

  // Typing in an open block is not saved yet: warn before a reload or close loses it.
  useEffect(() => {
    if (!changed) return;
    const warn = (e: BeforeUnloadEvent) => e.preventDefault();
    addEventListener("beforeunload", warn);
    return () => removeEventListener("beforeunload", warn);
  }, [changed]);
  const uses = USES[b.type];
  const labels = { eyebrow: t.eyebrow, title: t.title, body: t.copy, cta: t.button };
  return (
    <form className="rise grid gap-4 border-t border-line p-4 sm:grid-cols-2" onSubmit={(e) => { e.preventDefault(); onSave(b); }}>
      <h4 className="text-title-md sm:col-span-2">{t.editBlock}</h4>
      {b.type === "portfolioTeaser" && <p className="text-body-sm text-muted sm:col-span-2">{t.teaserHint}</p>}
      {b.type === "hero" && <p className="text-body-sm text-muted sm:col-span-2">{t.heroHint}</p>}
      {(["eyebrow", "title", "body", "cta"] as const).filter((k) => uses.includes(k)).flatMap((k) =>
        (["en", "ar"] as const).map((l) => {
          const props = {
            className: "field", dir: l === "ar" ? "rtl" : "ltr", value: b[l][k],
            onChange: (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => setB({ ...b, [l]: { ...b[l], [k]: e.target.value } }),
          };
          return (
            <Field key={k + l} label={`${labels[k]} (${l.toUpperCase()})`}>
              {k === "body" ? <textarea rows={4} {...props} /> : <input {...props} />}
            </Field>
          );
        }),
      )}
      {uses.includes("image") && (
        <div className="flex flex-col gap-1 sm:col-span-2">
          <span className="label">{t.image}</span>
          <ImagePicker label={t.image} value={b.image} allowNone onChange={(image) => setB((cur) => ({ ...cur, image }))} />
        </div>
      )}
      {uses.includes("items") && <ItemsEditor block={b} onChange={(patch) => setB((cur) => ({ ...cur, ...patch(cur) }))} />}
      <div className="flex justify-end gap-2 sm:col-span-2">
        <button type="button" onClick={onCancel} className="btn btn-line">{t.cancel}</button>
        <button disabled={busy} className="btn btn-dark"><Icon name="save" className="text-[16px]" />{t.saveBlock}</button>
      </div>
    </form>
  );
}
