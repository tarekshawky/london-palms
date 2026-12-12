"use client";

import { useState } from "react";
import { saveSettings } from "@/app/admin/actions";
import type { Settings } from "@/lib/types";
import { Field, ImagePicker, SectionHead, useDash } from "./shared";

export function SettingsTab({ settings }: { settings: Settings }) {
  const { t, can, run, busy } = useDash();
  const [s, setS] = useState(settings);
  if (!can("publish")) return <p className="text-muted">{t.noPerm}</p>;

  const set = (key: keyof Settings, value: string) => setS((cur) => ({ ...cur, [key]: value }));
  const input = (key: keyof Settings, label: string, type = "text", required = false) => (
    <Field label={label}><input className="field" dir="ltr" type={type} required={required} value={s[key]} onChange={(e) => set(key, e.target.value)} /></Field>
  );
  const asset = (key: "logo" | "favicon", title: string, sub: string) => (
    <div className="card flex flex-col gap-4 p-4 md:p-6">
      <div><h3 className="text-title-md">{title}</h3><p className="text-body-sm text-muted">{sub}</p></div>
      <ImagePicker label={title} value={s[key]} onChange={(v) => set(key, v)} />
    </div>
  );

  return (
    <form className="flex max-w-5xl flex-col gap-8" onSubmit={(e) => { e.preventDefault(); run(() => saveSettings(s), t.settingsSaved); }}>
      <SectionHead title={t.setTitle} sub={t.setSub} />
      <div className="grid gap-6 lg:grid-cols-2">
        {asset("logo", t.logo, t.logoSub)}
        {asset("favicon", t.favicon, t.faviconSub)}
      </div>
      <div className="card grid gap-4 p-4 sm:grid-cols-2 md:p-8">
        {input("phone", t.phone, "tel", true)}
        {input("whatsapp", t.whatsapp, "tel")}
        {input("email", t.contactEmail, "email", true)}
        {input("address", t.address)}
        {input("companyNo", t.companyNo)}
        <p className="border-t border-line pt-4 text-label-sm uppercase tracking-wider text-gold-text sm:col-span-2">{t.social}</p>
        {input("instagram", "Instagram", "url")}
        {input("linkedin", "LinkedIn", "url")}
        {input("x", "X (Twitter)", "url")}
        {input("youtube", "YouTube", "url")}
        <div className="flex justify-end pt-2 sm:col-span-2"><button disabled={busy} className="btn btn-dark">{t.saveSettings}</button></div>
      </div>
    </form>
  );
}
