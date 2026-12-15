"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { saveHeadings } from "@/app/admin/actions";
import { contrast, defaultHeadings, HEADING_LEVELS, headingVars, SCALE, SCREENS, type HeadingLevel, type Headings, type Screen } from "@/lib/headings";
import { SectionHead, useDash } from "./shared";

/** The design's sizes in pixels, to show what a percentage comes to. Match .title-main and .title-section in globals.css. */
const BASE = {
  en: { main: { phone: 42, tablet: 68, desktop: 68 }, section: { phone: 34, tablet: 46, desktop: 46 } },
  ar: { main: { phone: 34, tablet: 48, desktop: 48 }, section: { phone: 30, tablet: 38, desktop: 38 } },
};
const WIDTH: Record<Screen, number> = { phone: 390, tablet: 820, desktop: 1280 };
/** The grounds a heading colour sits on, and the suggested colours for them. */
const COLORS = {
  onLight: { grounds: ["#efe7d8", "#ffffff"], swatches: ["#00061a", "#0a1e42", "#795900", "#4a463f"] },
  onDark: { grounds: ["#0a1e42"], swatches: ["#ffffff", "#c89d3c", "#fece67", "#d9e2ff"] },
};

export function HeadingsTab({ headings }: { headings: Headings }) {
  const { t, lang, can, run, busy } = useDash();
  const [h, setH] = useState(headings);
  const [screen, setScreen] = useState<Screen>("desktop");
  const changed = JSON.stringify(h) !== JSON.stringify(headings);

  useEffect(() => {
    if (!changed) return;
    const warn = (e: BeforeUnloadEvent) => e.preventDefault();
    addEventListener("beforeunload", warn);
    return () => removeEventListener("beforeunload", warn);
  }, [changed]);

  if (!can("publish")) return <p className="text-muted">{t.noPerm}</p>;

  const screens: Record<Screen, string> = { phone: t.phoneScreen, tablet: t.tabletScreen, desktop: t.desktopScreen };
  const levels: Record<HeadingLevel, string> = { main: t.mainHeading, section: t.sectionHeading };
  const colors = { onLight: t.colorOnLight, onDark: t.colorOnDark };
  const setSize = (level: HeadingLevel, s: Screen, value: number) => {
    setH((cur) => ({ ...cur, [level]: { ...cur[level], [s]: value } }));
    setScreen(s);
  };

  return (
    <form className="flex max-w-5xl flex-col gap-8" onSubmit={(e) => { e.preventDefault(); run(() => saveHeadings(h), t.headingsSaved); }}>
      <SectionHead title={t.headingsTitle} sub={t.headingsSub} />

      <div className="grid gap-4 md:grid-cols-3">
        {SCREENS.map((s) => (
          <fieldset key={s} className="card flex flex-col gap-5 p-4 md:p-6">
            <legend className="sr-only">{screens[s]}</legend>
            <p className="text-title-md" aria-hidden="true">{screens[s]}</p>
            {HEADING_LEVELS.map((level) => (
              <label key={level} className="flex flex-col gap-2">
                <span className="flex flex-wrap items-baseline justify-between gap-x-2">
                  <span className="label">{levels[level]}</span>
                  <bdi dir="ltr" className="text-body-sm text-muted tabular-nums">{h[level][s]}% · {Math.round((BASE[lang][level][s] * h[level][s]) / 100)}px</bdi>
                </span>
                <input type="range" className="w-full cursor-pointer accent-gold" {...SCALE} value={h[level][s]} onChange={(e) => setSize(level, s, Number(e.target.value))} />
              </label>
            ))}
          </fieldset>
        ))}
      </div>

      <div className="grid gap-4 md:grid-cols-2">
        {(["onLight", "onDark"] as const).map((key) => (
          <div key={key} className="card flex flex-col gap-3 p-4 md:p-6">
            <p className="text-title-md">{colors[key]}</p>
            <div className="flex flex-wrap items-center gap-2">
              {COLORS[key].swatches.map((c) => (
                <button key={c} type="button" aria-label={`${colors[key]}: ${c}`} aria-pressed={h[key] === c} onClick={() => setH((cur) => ({ ...cur, [key]: c }))}
                  style={{ backgroundColor: c }} className={`size-10 rounded-base border border-outline ${h[key] === c ? "ring-2 ring-gold ring-offset-2" : ""}`} />
              ))}
              <label className="flex items-center gap-2 ps-2 text-body-sm">
                <input type="color" className="h-10 w-12 cursor-pointer rounded-base border border-line bg-white p-1" value={h[key]} onChange={(e) => setH((cur) => ({ ...cur, [key]: e.target.value }))} />
                {t.otherColor} <bdi dir="ltr" className="font-mono text-mono-sm text-muted">{h[key]}</bdi>
              </label>
            </div>
            {COLORS[key].grounds.some((g) => contrast(h[key], g) < 3) && <p role="status" className="text-body-sm text-error">{t.lowContrast}</p>}
          </div>
        ))}
      </div>

      <div className="flex flex-wrap items-center justify-end gap-2">
        {changed && <span className="me-auto text-body-sm text-muted">{t.unsaved}</span>}
        <button type="button" className="btn btn-line" disabled={busy || JSON.stringify(h) === JSON.stringify(defaultHeadings)} onClick={() => setH(defaultHeadings)}>{t.resetHeadings}</button>
        <button disabled={busy || !changed} className="btn btn-dark">{t.saveHeadings}</button>
      </div>

      <div className="card flex flex-col gap-4 p-4 md:p-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div><h3 className="text-title-md">{t.livePreview}</h3><p className="text-body-sm text-muted">{t.livePreviewSub}</p></div>
          <div className="flex flex-wrap gap-2" role="group" aria-label={t.livePreview}>
            {SCREENS.map((s) => (
              <button key={s} type="button" aria-pressed={screen === s} onClick={() => setScreen(s)} className={`btn btn-sm ${screen === s ? "btn-dark" : "btn-line"}`}>{screens[s]}</button>
            ))}
          </div>
        </div>
        <SitePreview headings={h} width={WIDTH[screen]} src={`/${lang}`} title={t.livePreview} />
      </div>
    </form>
  );
}

const HEIGHT = 560;

/** The real home page at a device's width, shrunk to fit, wearing the unsaved headings. */
function SitePreview({ headings, width, src, title }: { headings: Headings; width: number; src: string; title: string }) {
  const box = useRef<HTMLDivElement>(null);
  const frame = useRef<HTMLIFrameElement>(null);
  const [space, setSpace] = useState(0);
  const scale = Math.min(1, space / width);

  useEffect(() => {
    const watch = new ResizeObserver(([e]) => setSpace(e.contentRect.width));
    watch.observe(box.current!);
    return () => watch.disconnect();
  }, []);

  const apply = useCallback(() => {
    const root = frame.current?.contentDocument?.documentElement;
    for (const [name, value] of Object.entries(headingVars(headings))) root?.style.setProperty(name, value);
  }, [headings]);
  useEffect(apply, [apply]);

  return (
    <div ref={box} dir="ltr" className="flex justify-center overflow-hidden rounded-base bg-surface-high" style={{ height: HEIGHT }}>
      {space > 0 && (
        <div style={{ width: width * scale, height: HEIGHT }} className="shrink-0">
          <iframe ref={frame} src={src} title={title} onLoad={apply} className="origin-top-left bg-white"
            style={{ width, maxWidth: "none", height: HEIGHT / scale, transform: `scale(${scale})` }} />
        </div>
      )}
    </div>
  );
}
