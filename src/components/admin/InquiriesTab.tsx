"use client";

import { useState } from "react";
import { deleteInquiry, setInquiryStatus } from "@/app/admin/actions";
import { Icon } from "@/components/Icon";
import { waLink } from "@/lib/site";
import { SERVICE_LABELS, type Inquiry } from "@/lib/types";
import { SectionHead, useDash } from "./shared";

export function InquiriesTab({ inquiries }: { inquiries: Inquiry[] }) {
  const { t, lang, can, run, busy } = useDash();
  const [filter, setFilter] = useState<"all" | Inquiry["status"]>("all");
  const shown = inquiries.filter((i) => filter === "all" || i.status === filter);
  const date = new Intl.DateTimeFormat(lang === "ar" ? "ar-u-nu-latn" : "en-GB", { dateStyle: "medium", timeStyle: "short", timeZone: "Europe/London" });

  return (
    <>
      <SectionHead title={t.inqTitle} sub={t.inqSub}>
        <div className="flex gap-1 rounded-base border border-line bg-white p-1">
          {(["all", "pending", "replied"] as const).map((f) => (
            <button key={f} type="button" aria-pressed={filter === f} onClick={() => setFilter(f)} className={`rounded-base px-4 py-2.5 text-label-sm ${filter === f ? "bg-navy text-white" : ""}`}>{t[f]}</button>
          ))}
        </div>
      </SectionHead>

      {shown.length === 0 && <p className="card p-8 text-center text-muted">{t.noInq}</p>}
      <div className="flex flex-col gap-4">
        {shown.map((q) => {
          const isPending = q.status === "pending";
          return (
            <article key={q.id} className="card flex flex-col gap-4 p-4 md:p-6">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div className="flex flex-col gap-1">
                  <h3 className="flex items-center gap-2 text-title-lg">{q.name}<span className="rounded-base bg-navy px-2 font-mono text-mono-sm text-gold">{q.lang.toUpperCase()}</span></h3>
                  <p className="text-body-sm text-muted">{SERVICE_LABELS[q.service][lang]} · {date.format(new Date(q.createdAt))}</p>
                </div>
                <span className={`rounded-full px-2.5 py-1 text-label-sm ${isPending ? "bg-gold-soft text-on-gold-soft" : "bg-surface-high text-muted"}`}>{isPending ? t.pending : t.replied}</span>
              </div>
              {q.message && <p dir="auto" className="max-w-prose text-body-md whitespace-pre-wrap wrap-anywhere">{q.message}</p>}
              <div className="flex flex-wrap items-center justify-between gap-4 border-t border-line pt-4">
                <div className="flex flex-wrap gap-x-6 gap-y-1 font-mono text-mono-sm text-muted tabular-nums">
                  {q.phone && <bdi dir="ltr">{q.phone}</bdi>}
                  <bdi dir="ltr">{q.email}</bdi>
                </div>
                <div className="flex flex-wrap gap-2">
                  {q.phone.replace(/\D/g, "").length > 6 && <a href={waLink(q.phone)} target="_blank" rel="noopener noreferrer" className="btn btn-line btn-sm"><Icon name="chat" className="text-[16px]" />{lang === "ar" ? "واتساب" : "WhatsApp"}</a>}
                  <a href={`mailto:${encodeURIComponent(q.email)}`} className="btn btn-line btn-sm"><Icon name="mail" className="text-[16px]" />{t.email}</a>
                  <button type="button" disabled={busy} className={`btn btn-sm ${isPending ? "btn-dark" : "btn-line"}`} onClick={() => run(() => setInquiryStatus(q.id, isPending ? "replied" : "pending"), t.done)}>{isPending ? t.markReplied : t.markPending}</button>
                  {can("inquiries") && (
                    <button type="button" disabled={busy} className="icon-btn text-error" aria-label={t.remove} onClick={() => { if (confirm(`${q.name}\n${t.confirmDelete}`)) run(() => deleteInquiry(q.id), t.done); }}><Icon name="delete" /></button>
                  )}
                </div>
              </div>
            </article>
          );
        })}
      </div>
    </>
  );
}
