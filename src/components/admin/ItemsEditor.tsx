"use client";

import { useState } from "react";
import { Icon } from "@/components/Icon";
import { parseItems } from "@/lib/site";
import { ITEM_ICONS, type Block, type BlockType, type Lang } from "@/lib/types";
import { Field, ImagePicker, useDash } from "./shared";

type Text = { title: string; text: string; points: string };
type Row = { key: number; en: Text; ar: Text; icon: string; image: string };
type ItemField = "text" | "points" | "icon" | "image";

// Besides a title, what one item of each block type shows on the website.
const FIELDS: Partial<Record<BlockType, ItemField[]>> = {
  cards: ["icon", "text"],
  services: ["icon", "text", "points"],
  steps: ["text"],
  testimonials: ["text"],
  faq: ["text"],
  gallery: ["image"],
  portfolio: ["text", "image"],
};

const blank = (): Text => ({ title: "", text: "", points: "" });

function toRows(b: Block): Row[] {
  const en = parseItems(b.en.items);
  const ar = parseItems(b.ar.items);
  const text = (it?: (typeof en)[number]): Text => (it ? { title: it.title, text: it.text, points: it.points.join("\n") } : blank());
  return Array.from({ length: Math.max(en.length, ar.length) }, (_, i) => ({
    key: i, en: text(en[i]), ar: text(ar[i]), icon: en[i]?.icon || ar[i]?.icon || "", image: b.images?.[i] ?? "",
  }));
}

/** Writes rows back to the stored `title | text | point; point | icon` lines. */
function toLines(rows: Row[], lang: Lang) {
  const clean = (s: string) => s.replace(/\|/g, "/").replace(/\s*\n\s*/g, " ").trim();
  return rows
    .map((r) => {
      const points = r[lang].points.split("\n").map((p) => clean(p).replace(/[;؛]/g, ",")).filter(Boolean).join("; ");
      return [clean(r[lang].title), clean(r[lang].text), points, r.icon].join(" | ");
    })
    .join("\n");
}

type Props = { block: Block; onChange: (patch: (cur: Block) => Partial<Block>) => void };

export function ItemsEditor({ block, onChange }: Props) {
  const { t } = useDash();
  const [rows, setRows] = useState(() => toRows(block));
  const fields = FIELDS[block.type] ?? [];

  function update(next: Row[]) {
    setRows(next);
    onChange((cur) => ({
      en: { ...cur.en, items: toLines(next, "en") },
      ar: { ...cur.ar, items: toLines(next, "ar") },
      ...((cur.type === "gallery" || cur.type === "portfolio") && { images: next.map((r) => r.image) }),
    }));
  }
  const edit = (key: number, patch: Partial<Row>) => update(rows.map((r) => (r.key === key ? { ...r, ...patch } : r)));
  function move(i: number, dir: -1 | 1) {
    const next = [...rows];
    [next[i], next[i + dir]] = [next[i + dir], next[i]];
    update(next);
  }

  return (
    <div className="flex flex-col gap-3 sm:col-span-2">
      <span className="label">{t.items}</span>
      {rows.map((row, i) => {
        const name = `${t.item} ${i + 1}`;
        const input = (key: keyof Text, label: string, l: Lang) => {
          const props = {
            className: "field", dir: l === "ar" ? "rtl" : "ltr", value: row[l][key],
            onChange: (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => edit(row.key, { [l]: { ...row[l], [key]: e.target.value } }),
          };
          return (
            <Field key={key + l} label={`${label} (${l.toUpperCase()})`}>
              {key === "title" || (key === "text" && block.type === "portfolio") ? <input required {...props} /> : <textarea rows={3} {...props} />}
            </Field>
          );
        };
        return (
          <fieldset key={row.key} aria-label={name} className="grid gap-3 rounded-base border border-line bg-white p-4 sm:grid-cols-2">
            <div className="flex items-center justify-between sm:col-span-2">
              <span className="flex items-center gap-2 text-title-md">{row.icon && <Icon name={row.icon} className="text-[20px] text-gold-text" />}{name}</span>
              <div className="flex gap-1">
                <button type="button" className="icon-btn" aria-label={`${t.up}: ${name}`} disabled={i === 0} onClick={() => move(i, -1)}><Icon name="arrow_upward" /></button>
                <button type="button" className="icon-btn" aria-label={`${t.down}: ${name}`} disabled={i === rows.length - 1} onClick={() => move(i, 1)}><Icon name="arrow_downward" /></button>
                <button type="button" className="icon-btn text-error" aria-label={`${t.remove}: ${name}`} onClick={() => update(rows.filter((r) => r.key !== row.key))}><Icon name="delete" /></button>
              </div>
            </div>
            {(["en", "ar"] as const).map((l) => input("title", t.itemTitle, l))}
            {fields.includes("text") && (["en", "ar"] as const).map((l) => input("text", block.type === "portfolio" ? t.area : t.itemText, l))}
            {fields.includes("points") && (["en", "ar"] as const).map((l) => input("points", t.points, l))}
            {fields.includes("icon") && (
              <Field label={t.icon}>
                <select className="field" value={row.icon} onChange={(e) => edit(row.key, { icon: e.target.value })}>
                  <option value="">{t.noIcon}</option>
                  {ITEM_ICONS.map((n) => <option key={n} value={n}>{n.replace(/_/g, " ")}</option>)}
                </select>
              </Field>
            )}
            {fields.includes("image") && (
              <div className="flex flex-col gap-1 sm:col-span-2">
                <span className="label">{t.photo}</span>
                <ImagePicker label={`${t.photo} ${i + 1}`} value={row.image} allowNone onChange={(image) => edit(row.key, { image })} />
              </div>
            )}
          </fieldset>
        );
      })}
      <button type="button" className="btn btn-line self-start px-4 py-2"
        onClick={() => update([...rows, { key: Math.max(-1, ...rows.map((r) => r.key)) + 1, en: blank(), ar: blank(), icon: "", image: "" }])}>
        <Icon name="add" className="text-[16px]" />{t.addItem}
      </button>
    </div>
  );
}
