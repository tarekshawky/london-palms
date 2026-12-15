import { parseItems, waLink } from "./site.ts";
import type { Block, Lang, Settings } from "./types.ts";

/** One A4 page of the brochure. Its blocks are ordinary site blocks, laid out for print below. */
export type BrochurePage = { id: string; visible: boolean; blocks: Block[] };
export type Brochure = BrochurePage[];

/** What each block shows in the brochure, so the dashboard offers only that. */
export type BrochureField = "eyebrow" | "title" | "body" | "items" | "image";
export const BROCHURE_FIELDS: Record<string, BrochureField[]> = {
  cover: ["title", "body", "eyebrow", "image"],
  about: ["eyebrow", "title", "body", "image"],
  why: ["title", "items"],
  uses: ["title", "items"],
  keys: ["title", "body", "items", "image"],
  services: ["eyebrow", "title", "items", "image"],
  inspections: ["eyebrow", "title", "body", "image"],
  checks: ["title", "body", "items", "image"],
  homes: ["eyebrow", "title", "body", "items"],
  oversight: ["title", "body"],
  how: ["eyebrow", "title", "items"],
  contact: ["eyebrow", "title"],
};
/** The first and last pages are always there. */
export const FIXED_PAGES = ["cover", "contact"];

const esc = (s: string) => s.replaceAll("&", "&amp;").replaceAll("<", "&lt;").replaceAll(">", "&gt;").replaceAll('"', "&quot;");
const paras = (s: string) => s.split(/\n\s*\n/).filter((p) => p.trim()).map((p) => `<p>${esc(p)}</p>`);
const checks = (items: string) => `<ul class="checks">${parseItems(items).map((it) => `<li>${esc(it.title)}</li>`).join("")}</ul>`;
const head = (t: { eyebrow?: string; title: string }) => `<div>${t.eyebrow ? `<p class="eyebrow">${esc(t.eyebrow)}</p>` : ""}${t.title ? `<h2>${esc(t.title)}</h2>` : ""}</div>`;

/** The pages as HTML. `base` goes before image addresses: the website's address, or nothing inside the dashboard. */
export function brochureBody(brochure: Brochure, site: Settings, lang: Lang, base = "") {
  const ar = lang === "ar";
  const name = ar ? "لندن بالمز للخدمات" : "London Palms Services Ltd";
  const L = ar
    ? { phone: "الهاتف", wa: "واتساب", mail: "البريد الإلكتروني", address: "العنوان", reg: "رقم الشركة", in: "مسجلة في إنجلترا وويلز" }
    : { phone: "Call", wa: "WhatsApp", mail: "Email", address: "Address", reg: "Company No.", in: "Registered in England & Wales" };
  const img = (src: string, cls: string) => (src ? `<div class="photo ${cls}"><img src="${esc(base + src)}" alt=""></div>` : "");
  const pages = brochure.filter((p) => p.visible);

  return pages.map((page, n) => {
    const block = (id: string) => {
      const b = page.blocks.find((x) => x.id === id);
      const t = b?.[lang];
      return { eyebrow: t?.eyebrow ?? "", title: t?.title ?? "", body: t?.body ?? "", items: t?.items ?? "", image: b?.image ?? "", images: b?.images ?? [] };
    };
    const sheet = (body: string, cls = "", numbered = true) =>
      `<section class="sheet ${cls}" data-page="${page.id}">${body}${numbered ? `<footer><span>${name}</span><span>${n + 1}</span></footer>` : ""}</section>`;

    switch (page.id) {
      case "cover": {
        const t = block("cover");
        return sheet(`${img(t.image, "bleed cover")}
          <div class="brand"><img src="${esc(base + site.logo)}" alt=""><h3>${name}</h3></div>
          <h1>${esc(t.title)}</h1><div class="lead">${paras(t.body).join("")}</div><p class="push gold">${esc(t.eyebrow)}</p>`, "navy", false);
      }
      case "about": {
        const [t, why] = [block("about"), block("why")];
        return sheet(`${img(t.image, "bleed grow")}${head(t)}<div class="two">${paras(t.body).join("")}</div><div><h3 class="gap">${esc(why.title)}</h3>${checks(why.items)}</div>`);
      }
      case "uses": {
        const [t, keys] = [block("uses"), block("keys")];
        return sheet(`${head({ title: t.title })}<div class="three">${parseItems(t.items).map((it, i) => `<div>${img(t.images[i] ?? "", "use")}<p>${esc(it.title)}</p></div>`).join("")}</div>
          ${head({ title: keys.title })}<div>${paras(keys.body).join("")}</div>${checks(keys.items)}${img(keys.image, "grow")}`);
      }
      case "services": {
        const t = block("services");
        return sheet(`${head(t)}<div class="two">${parseItems(t.items).map((it) =>
          `<div class="service"><h3>${esc(it.title)}</h3><p>${esc(it.text)}</p><ul>${it.points.map((x) => `<li>${esc(x)}</li>`).join("")}</ul></div>`).join("")}</div>${img(t.image, "grow")}`);
      }
      case "inspections": {
        const t = block("inspections");
        return sheet(`${img(t.image, "bleed grow")}${head(t)}<div>${paras(t.body).join("")}</div>`);
      }
      case "checks": {
        const t = block("checks");
        return sheet(`${head({ title: t.title })}<div>${paras(t.body).join("")}</div>${checks(t.items)}${img(t.image, "grow")}`);
      }
      case "homes": {
        const t = block("homes");
        return sheet(`${head(t)}<div>${paras(t.body).join("")}</div>${parseItems(t.items).map((it, i) =>
          `<div class="home">${img(t.images[i] ?? "", "case") || "<div></div>"}<div><p class="eyebrow">${esc(it.text)}</p><h3>${esc(it.title)}</h3></div></div>`).join("")}`);
      }
      case "contact": {
        const [oversight, how, t] = ["oversight", "how", "contact"].map(block);
        const row = (label: string, value: string, href = "") =>
          value && `<${href ? `a href="${esc(href)}"` : "div"}><span>${label}</span><bdi dir="ltr">${esc(value)}</bdi></${href ? "a" : "div"}>`;
        return sheet(`${head({ title: oversight.title })}<div>${paras(oversight.body).join("")}</div>${head(how)}
          <div class="steps">${parseItems(how.items).map((it, i) => `<div class="step"><b>${i + 1}</b><div><h3>${esc(it.title)}</h3><p>${esc(it.text)}</p></div></div>`).join("")}</div>
          <div class="push">${head(t)}<div class="contact">
            ${row(L.phone, site.phone, `tel:${site.phone.replace(/[^\d+]/g, "")}`)}${row(L.wa, site.whatsapp, waLink(site.whatsapp))}
            ${row(L.mail, site.email, `mailto:${site.email}`)}${row(L.address, site.address)}</div>
            <p class="legal">${name}${site.companyNo ? ` · ${L.reg} <bdi dir="ltr">${esc(site.companyNo)}</bdi> · ${L.in}` : ""}</p></div>`, "navy", false);
      }
      default: return "";
    }
  }).join("\n");
}

/** The whole brochure as one printable page. */
export function brochureHtml(brochure: Brochure, site: Settings, lang: Lang, base = "") {
  const ar = lang === "ar";
  return `<!doctype html><html lang="${lang}" dir="${ar ? "rtl" : "ltr"}"><head><meta charset="utf-8"><title>${ar ? "كتيّب لندن بالمز للخدمات" : "London Palms Services Ltd brochure"}</title>
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Cairo:wght@400;600;700&family=Cormorant+Garamond:wght@500;600&family=Lato:wght@400;700&display=block">
<style>${CSS}</style></head><body>${brochureBody(brochure, site, lang, base)}</body></html>`;
}

const CSS = `
@page { size: A4; margin: 0 }
* { box-sizing: border-box; margin: 0; padding: 0 }
html { -webkit-print-color-adjust: exact; print-color-adjust: exact }
body { font: 10.5pt/1.55 Lato, Cairo, sans-serif; color: #4a463f }
h1, h2, .step b { font-feature-settings: "lnum" }
.sheet { position: relative; width: 210mm; height: 297mm; overflow: hidden; background: #f7f2ea; padding: 22mm 18mm 24mm; break-after: page; display: flex; flex-direction: column; gap: 9mm; overflow-wrap: anywhere }
.sheet > * { flex: none }
.sheet:last-child { break-after: auto }
.sheet > footer { position: absolute; inset: auto 18mm 10mm; display: flex; justify-content: space-between; font-size: 8pt; color: #795900 }
.navy { background: #0a1e42; color: #d9e2ff }
h1, h2 { font-family: "Cormorant Garamond", Cairo, serif; font-weight: 500; color: #00061a; text-wrap: balance }
h1 { font-size: 46pt; line-height: 1.04 } h2 { font-size: 30pt; line-height: 1.1 }
h3 { font-size: 12pt; line-height: 1.35; color: #00061a }
.navy h1, .navy h2, .navy h3 { color: #fff }
.eyebrow { font-size: 8.5pt; letter-spacing: .2em; text-transform: uppercase; color: #795900; margin-bottom: 3mm }
.navy .eyebrow, .gold { color: #c89d3c }
p + p { margin-top: 3.2mm }
.photo { overflow: hidden } .photo img { width: 100%; height: 100%; object-fit: cover; display: block }
.sheet > .grow { flex: 1 0 0; min-height: 30mm }
.bleed { margin: -22mm -18mm 0 } .sheet > .cover { height: 150mm }
.brand { display: flex; align-items: center; gap: 5mm } .brand img { height: 17mm } .brand h3 { font-size: 14pt }
.lead { font-size: 12pt; max-width: 150mm }
.gap { margin-bottom: 4mm } .push { margin-top: auto !important }
.two { display: grid; grid-template-columns: 1fr 1fr; gap: 11mm 10mm } .two > p { margin: 0 }
.three { display: grid; grid-template-columns: repeat(3, 1fr); gap: 5mm; margin-bottom: 6mm } .three p { margin-top: 3mm; color: #00061a } .use { height: 44mm }
.checks { list-style: none; display: grid; grid-template-columns: 1fr 1fr; gap: 0 10mm }
.checks li { border-top: .3mm solid #c89d3c; padding: 3mm 0; font-weight: 700; color: #00061a }
.service { border-top: .4mm solid #c89d3c; padding-top: 4mm }
.service p { margin: 1.5mm 0 2.5mm }
.service ul { list-style: none } .service li { padding-inline-start: 4mm; position: relative; color: #00061a }
.service li::before { content: ""; position: absolute; inset-inline-start: 0; top: 2.3mm; width: 1.4mm; height: 1.4mm; border-radius: 50%; background: #c89d3c }
.sheet > .home { display: grid; grid-template: 100% / 100mm 1fr; gap: 9mm; align-items: center; flex: 1 0 0; min-height: 35mm; max-height: 80mm }
.home .eyebrow { margin-bottom: 1mm } .home h3 { font-size: 15pt } .case { height: 100% }
.steps { display: grid; gap: 6mm }
.step { display: grid; grid-template-columns: 12mm 1fr } .step b { font-family: "Cormorant Garamond", Cairo, serif; font-weight: 500; font-size: 30pt; line-height: 1; color: #c89d3c }
.contact { display: grid; grid-template-columns: 1fr 1fr; gap: 0 10mm; margin-top: 6mm }
.contact > * { display: block; border-top: .3mm solid rgb(217 226 255 / .25); padding: 3.5mm 0; color: #fff; text-decoration: none; font-size: 12pt }
.contact span { display: block; font-size: 8.5pt; font-weight: 700; color: #c89d3c }
.legal { margin-top: 5mm; font-size: 8.5pt }
[lang=ar] body { font-family: Cairo, sans-serif; font-size: 10pt; line-height: 1.75 }
[lang=ar] h1, [lang=ar] h2 { font-family: Cairo, sans-serif; font-weight: 700; line-height: 1.4 }
[lang=ar] h1 { font-size: 31pt } [lang=ar] h2 { font-size: 22pt } [lang=ar] .eyebrow { letter-spacing: 0; font-weight: 700; font-size: 9.5pt }
[lang=ar] .step b { font-family: Cairo, sans-serif; font-size: 24pt }
`;
