"use client";

import { createContext, useContext, useRef } from "react";
import { uploadMedia } from "@/app/admin/actions";
import { Icon } from "@/components/Icon";
import type { Lang, Media, Perm, Result } from "@/lib/types";
import type { Strings } from "./strings";

type Ctx = {
  t: Strings;
  lang: Lang;
  can: (p: Perm) => boolean;
  media: Media[];
  busy: boolean;
  toast: (message: string, isError?: boolean) => void;
  /** Runs a server action, reports errors, and returns its data on success. */
  run: <T>(action: () => Promise<Result<T>>, success?: string) => Promise<T | null>;
};
const DashContext = createContext<Ctx | null>(null);
export const DashProvider = DashContext.Provider;
export const useDash = () => useContext(DashContext)!;

export function Field({ label, hint, children, className = "" }: { label: string; hint?: string; children: React.ReactNode; className?: string }) {
  return (
    <label className={`flex flex-col gap-1 ${className}`}>
      <span className="label">{label}</span>
      {children}
      {hint && <span className="text-body-sm text-muted">{hint}</span>}
    </label>
  );
}

export function SectionHead({ title, sub, children }: { title: string; sub: string; children?: React.ReactNode }) {
  return (
    <div className="flex flex-wrap items-center justify-between gap-4">
      <div className="flex max-w-2xl flex-col gap-1">
        <h2 className="font-display text-headline-md">{title}</h2>
        <p className="text-body-sm text-muted">{sub}</p>
      </div>
      {children}
    </div>
  );
}

export function UploadButton({ label, onUploaded, className = "btn btn-line btn-sm" }: { label: string; onUploaded: (url: string) => void; className?: string }) {
  const { run, busy, t, can } = useDash();
  const input = useRef<HTMLInputElement>(null);
  if (!can("media")) return null;
  return (
    <>
      <button type="button" className={className} disabled={busy} onClick={() => input.current?.click()}>
        <Icon name="upload" className="text-[16px]" />
        {label}
      </button>
      <input
        ref={input} type="file" hidden accept="image/png,image/jpeg,image/webp,image/x-icon,.ico" aria-label={label}
        onChange={async (e) => {
          const file = e.target.files?.[0];
          e.target.value = "";
          if (!file) return;
          const form = new FormData();
          form.set("file", file);
          const res = await run(() => uploadMedia(form), t.uploaded);
          if (res) onUploaded(res.url);
        }}
      />
    </>
  );
}

/** Thumbnail, library picker and upload for one image value. */
export function ImagePicker({ value, onChange, allowNone, label }: { value: string; onChange: (url: string) => void; allowNone?: boolean; label: string }) {
  const { media, t } = useDash();
  return (
    <div className="flex flex-wrap items-center gap-4">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      {value && <img src={value} alt="" className="h-16 w-24 rounded-base border border-line bg-navy object-contain" />}
      <select aria-label={label} className="field min-w-40 flex-1" value={value} onChange={(e) => onChange(e.target.value)}>
        {allowNone && <option value="">{t.noImage}</option>}
        {value && !media.some((m) => m.url === value) && <option value={value}>{value}</option>}
        {media.map((m) => <option key={m.id} value={m.url}>{m.name}</option>)}
      </select>
      <UploadButton label={t.upload} onUploaded={onChange} />
    </div>
  );
}
