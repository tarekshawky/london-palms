"use client";

import { deleteMedia } from "@/app/admin/actions";
import { Icon } from "@/components/Icon";
import { SectionHead, UploadButton, useDash } from "./shared";

export function MediaTab() {
  const { t, media, can, run, busy } = useDash();
  return (
    <>
      <SectionHead title={t.mediaTitle} sub={t.mediaSub}>
        <UploadButton label={t.uploadImg} onUploaded={() => {}} className="btn btn-gold" />
      </SectionHead>
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {media.map((m) => (
          <figure key={m.id} className="card overflow-hidden">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={m.url} alt="" loading="lazy" className="h-40 w-full bg-navy object-cover" />
            <figcaption className="flex items-center justify-between gap-2 p-4">
              <span className="min-w-0 truncate text-title-md">{m.name}</span>
              {m.uploaded && can("media") && (
                <button type="button" className="icon-btn text-error" disabled={busy} aria-label={`${t.remove}: ${m.name}`}
                  onClick={() => { if (confirm(t.confirmDelete)) run(() => deleteMedia(m.id), t.done); }}>
                  <Icon name="delete" />
                </button>
              )}
            </figcaption>
          </figure>
        ))}
      </div>
    </>
  );
}
