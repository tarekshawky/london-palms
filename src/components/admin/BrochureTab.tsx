"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { makeBrochure, saveBrochure } from "@/app/admin/actions";
import { Icon } from "@/components/Icon";
import { BROCHURE_FIELDS, brochureBody, brochureHtml, FIXED_PAGES, type Brochure } from "@/lib/brochure";
import { brochure as download } from "@/lib/site";
import type { Block, ErrorCode, Lang, Settings } from "@/lib/types";
import { ItemsEditor } from "./ItemsEditor";
import { Field, ImagePicker, SectionHead, useDash } from "./shared";
import { errors } from "./strings";

const LANGS = ["en", "ar"] as const;
/** Cloudflare's free plan makes one PDF every 10 seconds. */
const PAUSE = 11_000;
const wait = (ms: number) => new Promise((r) => setTimeout(r, ms));

export function BrochureTab({ saved, settings }: { saved: Brochure; settings: Settings }) {
  const { t, lang, can, run, toast, busy } = useDash();
  const [b, setB] = useState(saved);
  const [open, setOpen] = useState<string | null>(null);
  const [show, setShow] = useState<Lang>(lang);
  const [making, setMaking] = useState<Lang | null>(null);
  // Pages whose text does not fit, as measured in the two previews.
  const [tooLong, setTooLong] = useState<Record<Lang, string[]>>({ en: [], ar: [] });
  const changed = JSON.stringify(b) !== JSON.stringify(saved);
  const unsafe = changed || making !== null;

  useEffect(() => {
    if (!unsafe) return;
    const warn = (e: BeforeUnloadEvent) => e.preventDefault();
    addEventListener("beforeunload", warn);
    return () => removeEventListener("beforeunload", warn);
  }, [unsafe]);

  const measured = useCallback((l: Lang, pages: string[]) => setTooLong((cur) => (cur[l].join() === pages.join() ? cur : { ...cur, [l]: pages })), []);

  if (!can("publish")) return <p className="text-muted">{t.noPerm}</p>;

  const names: Record<string, string> = {
    cover: t.brCover, about: t.brAbout, uses: t.brUses, services: t.brServices, inspections: t.brInspections, checks: t.brChecks, homes: t.brHomes, contact: t.brContact,
  };
  const setBlock = (page: string, id: string, patch: (cur: Block) => Partial<Block>) =>
    setB((cur) => cur.map((p) => (p.id !== page ? p : { ...p, blocks: p.blocks.map((x) => (x.id === id ? { ...x, ...patch(x) } : x)) })));
  const blocked = [...new Set([...tooLong.en, ...tooLong.ar])];

  async function publish() {
    if (changed && !(await run(() => saveBrochure(b)))) return;
    let last = 0;
    for (const l of LANGS) {
      setMaking(l);
      let error: ErrorCode | null = "pdf";
      for (let attempt = 0; attempt < 3 && error === "pdf"; attempt++) {
        await wait(Math.max(0, last + PAUSE - Date.now()));
        try {
          const res = await makeBrochure(l);
          error = res.ok ? null : res.error;
        } catch { /* a dropped connection counts as a failed attempt */ }
        last = Date.now();
      }
      if (error) {
        setMaking(null);
        toast(errors[lang][error], true);
        return;
      }
    }
    setMaking(null);
    toast(t.brDone);
  }

  return (
    <div className="flex flex-col gap-8">
      <SectionHead title={t.brochure} sub={t.brSub}>
        <div className="flex flex-wrap gap-4 text-label-lg">
          {LANGS.map((l) => <a key={l} href={download(l).href} download className="underline decoration-gold underline-offset-4">{l === "en" ? t.brGetEn : t.brGetAr}</a>)}
        </div>
      </SectionHead>

      <div className="grid grid-cols-1 items-start gap-6 xl:grid-cols-[minmax(0,1fr)_minmax(0,480px)]">
        <div className="flex flex-col gap-3">
          {b.map((page, i) => {
            const expanded = open === page.id;
            return (
              <section key={page.id} className="card" aria-label={names[page.id]}>
                <div className="flex items-center gap-2 p-3 md:px-4">
                  <button type="button" aria-expanded={expanded} onClick={() => setOpen(expanded ? null : page.id)} className="flex min-w-0 flex-1 items-center gap-3 py-1 text-start">
                    <span className="font-mono text-mono-sm text-muted tabular-nums">{i + 1}</span>
                    <span className={`text-title-md ${page.visible ? "" : "line-through opacity-50"}`}>{names[page.id]}</span>
                    {blocked.includes(page.id) && <span className="text-label-sm text-error">{t.brLong}</span>}
                    <Icon name="expand_more" className={`ms-auto text-[20px] transition-transform ${expanded ? "rotate-180" : ""}`} />
                  </button>
                  {!FIXED_PAGES.includes(page.id) && (
                    <label className="flex items-center gap-2 text-body-sm">
                      <input type="checkbox" className="size-4 accent-gold" checked={page.visible} onChange={(e) => setB((cur) => cur.map((p) => (p.id === page.id ? { ...p, visible: e.target.checked } : p)))} />
                      {t.brShow}
                    </label>
                  )}
                </div>
                {expanded && page.blocks.map((block) => {
                  const fields = BROCHURE_FIELDS[block.id] ?? [];
                  const labels = { eyebrow: block.id === "cover" ? t.brBottomLine : t.eyebrow, title: t.title, body: t.copy };
                  return (
                    <div key={block.id} className="grid gap-4 border-t border-line p-4 sm:grid-cols-2">
                      {(["eyebrow", "title", "body"] as const).filter((k) => fields.includes(k)).flatMap((k) => LANGS.map((l) => {
                        const props = {
                          className: "field", dir: l === "ar" ? "rtl" : "ltr", value: block[l][k],
                          onChange: (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
                            const { value } = e.target;
                            setBlock(page.id, block.id, (cur) => ({ [l]: { ...cur[l], [k]: value } }));
                          },
                        };
                        return <Field key={k + l} label={`${labels[k]} (${l.toUpperCase()})`}>{k === "body" ? <textarea rows={5} {...props} /> : <input {...props} />}</Field>;
                      }))}
                      {fields.includes("image") && (
                        <div className="flex flex-col gap-1 sm:col-span-2">
                          <span className="label">{t.photo}</span>
                          <ImagePicker label={`${t.photo}: ${names[page.id]}`} value={block.image} allowNone onChange={(image) => setBlock(page.id, block.id, () => ({ image }))} />
                        </div>
                      )}
                      {fields.includes("items") && <ItemsEditor block={block} onChange={(patch) => setBlock(page.id, block.id, patch)} />}
                      {block.id === "contact" && <p className="text-body-sm text-muted sm:col-span-2">{t.brContactHint}</p>}
                    </div>
                  );
                })}
              </section>
            );
          })}
        </div>

        <div className="flex flex-col gap-4 xl:sticky xl:top-28">
          <div className="card flex flex-col gap-3 p-4">
            {blocked.length > 0 && <p role="alert" className="text-body-sm text-error">{t.brTooLong} {blocked.map((id) => names[id]).join(lang === "ar" ? "، " : ", ")}</p>}
            <div className="flex flex-wrap items-center gap-2">
              <button type="button" onClick={publish} disabled={busy || making !== null || blocked.length > 0} className="btn btn-dark">{t.brSave}</button>
              <button type="button" onClick={() => run(() => saveBrochure(b), t.brSaved)} disabled={busy || making !== null || !changed} className="btn btn-line">{t.brSaveOnly}</button>
            </div>
            <p role="status" className="text-body-sm text-muted">{making === "en" ? t.brMakingEn : making === "ar" ? t.brMakingAr : changed ? t.unsaved : t.brHint}</p>
          </div>
          <div className="card flex flex-col gap-3 p-4">
            <div className="flex items-center justify-between gap-3">
              <h3 className="text-title-md">{t.livePreview}</h3>
              <div className="flex gap-2" role="group" aria-label={t.livePreview}>
                {LANGS.map((l) => <button key={l} type="button" aria-pressed={show === l} onClick={() => setShow(l)} className={`btn btn-sm ${show === l ? "btn-dark" : "btn-line"}`}>{l === "en" ? "English" : "العربية"}</button>)}
              </div>
            </div>
            <div className="relative overflow-hidden">
              {LANGS.map((l) => <Preview key={l} brochure={b} settings={settings} lang={l} page={open} shown={show === l} onMeasure={measured} title={`${t.livePreview} (${l.toUpperCase()})`} />)}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

// An A4 page at 96 dots per inch.
const W = 794;
const H = 1122.52;

/** The brochure exactly as it will print, shrunk to fit. Also reports the pages whose text runs past the bottom. */
function Preview({ brochure, settings, lang, page, shown, onMeasure, title }: {
  brochure: Brochure; settings: Settings; lang: Lang; page: string | null; shown: boolean; onMeasure: (l: Lang, pages: string[]) => void; title: string;
}) {
  const box = useRef<HTMLDivElement>(null);
  const frame = useRef<HTMLIFrameElement>(null);
  const [first] = useState(() => brochureHtml(brochure, settings, lang));
  const [space, setSpace] = useState(0);
  const visible = brochure.filter((p) => p.visible);
  const at = visible.findIndex((p) => p.id === page);
  const scale = space / W;

  useEffect(() => {
    const watch = new ResizeObserver(([e]) => setSpace(e.contentRect.width));
    watch.observe(box.current!);
    return () => watch.disconnect();
  }, []);

  const measure = useCallback(() => {
    const sheets = [...(frame.current?.contentDocument?.querySelectorAll<HTMLElement>(".sheet") ?? [])];
    onMeasure(lang, sheets.filter((s) => {
      const limit = s.getBoundingClientRect().bottom - parseFloat(getComputedStyle(s).paddingBottom) + 2;
      return [...s.children].some((c) => c.tagName !== "FOOTER" && c.getBoundingClientRect().bottom > limit);
    }).map((s) => s.dataset.page!));
  }, [lang, onMeasure]);

  const draw = useCallback(() => {
    const doc = frame.current?.contentDocument;
    if (!doc?.querySelector("style")) return; // not loaded yet; onLoad draws
    doc.body.replaceChildren();
    doc.body.insertAdjacentHTML("beforeend", brochureBody(brochure, settings, lang));
    measure();
    doc.fonts.ready.then(measure);
  }, [brochure, settings, lang, measure]);
  useEffect(draw, [draw]);

  useEffect(() => {
    if (at >= 0) box.current?.scrollTo({ top: at * H * scale, behavior: "smooth" });
  }, [at, scale]);

  return (
    <div ref={box} aria-hidden={!shown} className={`h-[70dvh] max-h-[680px] overflow-y-auto rounded-base bg-surface-high ${shown ? "" : "invisible absolute inset-0"}`}>
      <div style={{ height: visible.length * H * scale }} className="overflow-hidden" dir="ltr">
        <iframe ref={frame} srcDoc={first} sandbox="allow-same-origin" tabIndex={-1} title={title} onLoad={draw} className="pointer-events-none origin-top-left"
          style={{ width: W, maxWidth: "none", height: visible.length * H, transform: `scale(${scale})` }} />
      </div>
    </div>
  );
}
