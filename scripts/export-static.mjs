#!/usr/bin/env node
/*
 * Saves the live website as plain files for ordinary PHP web hosting (such as names.co.uk), in names-upload/:
 *
 *   npm run export -- https://the-live-address https://www.londonpalms.co.uk
 *
 * The dashboard is not part of the copy. Edit on the live address, run this again and upload the new files.
 * The contact form is sent by static/contact.php.
 */
import { createHash } from "node:crypto";
import { cpSync, mkdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import path from "node:path";

const [from, to] = process.argv.slice(2).map((u) => new URL(u).origin);
if (!from || !to) throw new Error("Say the live address, then the address the copy will have.");
const OUT = path.join(import.meta.dirname, "../names-upload");
const MAX_WIDTH = 1920;

const write = (file, data) => {
  const full = path.join(OUT, file);
  mkdirSync(path.dirname(full), { recursive: true });
  writeFileSync(full, data);
};
async function get(url, headers = {}) {
  for (let attempt = 1; ; attempt++) {
    try {
      const res = await fetch(new URL(url, from), { headers, signal: AbortSignal.timeout(60_000) });
      if (!res.ok) throw new Error(`${res.status}`);
      return res;
    } catch (e) {
      if (attempt === 4) throw new Error(`${url}: ${e.message}`);
      await new Promise((r) => setTimeout(r, attempt * 1500));
    }
  }
}
// Once the dashboard's "Website address" is set, the live pages already name the copy's address. Start from one form.
const text = async (url) => (await (await get(url)).text()).replaceAll(to, from);
const decode = (s) => s.replaceAll("&amp;", "&");

rmSync(OUT, { recursive: true, force: true });

/* ---------- files the pages refer to, each saved once ---------- */

const saved = new Map();
const once = (key, make) => saved.get(key) ?? saved.set(key, make()).get(key);

const asset = (url) => once(url, async () => {
  const file = url.startsWith("/_next/static/media/") ? `/assets/fonts/${path.basename(url)}` : url;
  write(file, Buffer.from(await (await get(url)).arrayBuffer()));
  return file;
});

/** A resized photo: /_next/image?url=…&w=… becomes /images/sized/name-640.webp. */
const photo = (url) => once(url, async () => {
  const q = new URL(url, from).searchParams;
  const res = await get(url, { Accept: "image/webp" });
  const type = { "image/webp": "webp", "image/jpeg": "jpg", "image/png": "png" }[res.headers.get("content-type")];
  if (!type) throw new Error(`${url}: unexpected ${res.headers.get("content-type")}`);
  const file = `/images/sized/${path.parse(q.get("url")).name}-${q.get("w")}.${type}`;
  write(file, Buffer.from(await res.arrayBuffer()));
  return file;
});

async function replaceAsync(s, pattern, make) {
  const found = await Promise.all([...s.matchAll(pattern)].map((m) => make(...m)));
  return s.replace(pattern, () => found.shift());
}

async function srcset(value) {
  const all = decode(value).split(/,\s+/).map((v) => v.split(" "));
  const fits = all.filter(([url]) => Number(new URL(url, from).searchParams.get("w")) <= MAX_WIDTH);
  return (await Promise.all(fits.map(async ([url, size]) => `${await photo(url)} ${size}`))).join(", ");
}

/* ---------- pages ---------- */

const sitemap = await text("/sitemap.xml");
const paths = [...new Set([...sitemap.matchAll(/<loc>([^<]+)/g)].map((m) => new URL(m[1]).pathname))];
// Pages hidden from Google are not in the sitemap but may be linked; they are added as they are found.
const isPage = (p) => /^\/(en|ar)(\/[a-z0-9-]+)?$/.test(p);
let css = "";

async function page(p) {
  let h = await text(p);
  const lang = p.slice(1, 3);

  // Next.js itself is not needed: assets/site.js opens the menu and sends the form.
  h = h.replace(/<script(?![^>]*application\/ld\+json)[^>]*>[\s\S]*?<\/script>/g, "")
    .replace(/<link rel="preload" as="script"[^>]*>/g, "").replace(/<meta name="next-size-adjust"[^>]*>/, "").replace(/<!--[\s\S]*?-->/g, "")
    .replace('<div hidden=""></div>', "");
  h = h.replace(/<style data-precedence[^>]*>([\s\S]*?)<\/style>/g, (_, text) => {
    if (!css.includes(text)) css += text;
    return "";
  });

  h = await replaceAsync(h, /(srcSet|imageSrcSet)="([^"]+)"/g, async (_, name, value) => `${name}="${await srcset(value)}"`);
  h = await replaceAsync(h, /src="(\/_next\/image[^"]+)"/g, async (_, url) => `src="${await photo(decode(url).replace(/w=\d+/, (w) => `w=${Math.min(Number(w.slice(2)), 1080)}`))}"`);
  h = await replaceAsync(h, /(href|src)="(\/_next\/static\/media\/[^"]+|\/(?:images\/(?!sized\/)|media\/)[^"]+)"/g, async (_, name, url) => `${name}="${await asset(url)}"`);
  await Promise.all([...h.matchAll(new RegExp(`${from}(/(?:images|media)/[\\w.-]+)`, "g"))].map((m) => asset(m[1])));

  // Folder-style addresses (/en/about/) work on any server without rewrite rules.
  h = h.replace(/href="(\/(?:en|ar)(?:\/[a-z0-9-]+)?)(#[^"]*)?"/g, (_, url, hash = "") => {
    if (isPage(url) && !paths.includes(url)) paths.push(url);
    return `href="${url}/${hash}"`;
  });
  h = h.replace(new RegExp(`${from}(/(?:en|ar)(?:/[a-z0-9-]+)?)(?=["<])`, "g"), `${to}$1/`).replaceAll(from, to);
  h = h.replace(/href="\/brochure\/(en|ar)"/g, 'href="/brochure/london-palms-brochure-$1.pdf"');

  // The phone menu, which the live site builds in the browser.
  const links = [...(h.match(/<nav class="hidden[\s\S]*?<\/nav>/)?.[0] ?? "").matchAll(/<a [\s\S]*?<\/a>/g)].map(([a]) => a.replace('class="', 'class="py-3 '));
  const book = h.match(/<a class="btn btn-gold max-md:hidden"[\s\S]*?<\/a>/)?.[0].replace("max-md:hidden", "my-3 md:hidden") ?? "";
  if (!links.length || !book) throw new Error(`${p}: the menu was not found`);
  h = h.replace("</header>", `<nav id="mobile-nav" hidden class="rise max-h-[calc(100dvh-76px)] overflow-y-auto border-t border-white/10 xl:hidden" aria-label="${lang === "ar" ? "قائمة الجوال" : "Mobile navigation"}"><div class="shell flex flex-col py-3">${links.join("")}${book}</div></nav></header>`);

  h = h.replace(/<form class="grid[^>]*>/, '<form class="grid gap-4 sm:grid-cols-2" action="/contact.php" method="post" data-contact>')
    .replace(/<input type="hidden" name="\$ACTION[^>]*>/g, "");
  h = h.replace("</head>", '<link rel="stylesheet" href="/assets/site.css"/><script src="/assets/site.js" defer></script></head>');

  const left = h.match(/\/_next\/[^"' ]*|\$ACTION[^"]*|workers\.dev/);
  if (left) throw new Error(`${p}: still refers to ${left[0]}`);
  return h;
}
const pages = new Map();
for (let i = 0; i < paths.length; i++) pages.set(paths[i], await page(paths[i]));

css = await replaceAsync(css, /url\((\/_next\/static\/media\/[^)]+)\)/g, async (_, url) => `url(${await asset(url)})`);
write("assets/site.css", css);
// The address changes with the contents, so browsers never keep old styles or scripts.
const script = readFileSync(path.join(import.meta.dirname, "static/assets/site.js"));
const v = createHash("sha256").update(css).update(script).digest("hex").slice(0, 8);
for (const [p, h] of pages) write(`${p.slice(1)}/index.html`, h.replace(/\/assets\/site\.(css|js)/g, `$&?v=${v}`));

for (const l of ["en", "ar"]) write(`brochure/london-palms-brochure-${l}.pdf`, Buffer.from(await (await get(`/brochure/${l}`)).arrayBuffer()));

write("sitemap.xml", sitemap.replace(new RegExp(`${from}(/(?:en|ar)(?:/[a-z0-9-]+)?)(?=["<])`, "g"), `${to}$1/`).replaceAll(from, to));
write("robots.txt", `User-Agent: *\nAllow: /\n\nSitemap: ${to}/sitemap.xml\n`);
cpSync(path.join(import.meta.dirname, "static"), OUT, { recursive: true });
console.log(`${paths.length} pages and ${saved.size} files saved in names-upload/.`);
