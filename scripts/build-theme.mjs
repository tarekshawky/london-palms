#!/usr/bin/env node
/*
 * Builds the WordPress version of the website from wordpress/london-palms/: `npm run build:theme`.
 * Writes london-palms-theme.zip, to upload under Appearance > Themes, and theme-build/london-palms/ with the same files.
 *
 * The styles are made with Tailwind CSS from src/app/globals.css, so both versions share one design. The fonts and
 * brochures come from names-upload/ (`npm run export`), and the starting content from src/lib/seed.ts with the changes
 * in wordpress/content-changes.json on top.
 */
import { execFileSync } from "node:child_process";
import { cpSync, existsSync, mkdirSync, readFileSync, readdirSync, rmSync, writeFileSync } from "node:fs";
import { registerHooks } from "node:module";
import path from "node:path";
import { compile, optimize } from "@tailwindcss/node";
import { Scanner } from "@tailwindcss/oxide";

const ROOT = path.join(import.meta.dirname, "..");
const SRC = path.join(ROOT, "wordpress/london-palms");
const OUT = path.join(ROOT, "theme-build/london-palms");
const EXPORT = path.join(ROOT, "names-upload");
if (!existsSync(path.join(EXPORT, "assets/site.css"))) throw new Error("Run `npm run export` first: the fonts and brochures come from names-upload/.");
rmSync(path.dirname(OUT), { recursive: true, force: true });
mkdirSync(path.join(OUT, "assets/fonts"), { recursive: true });
cpSync(SRC, OUT, { recursive: true });

/* ---------- styles and fonts ---------- */

const exported = readFileSync(path.join(EXPORT, "assets/site.css"), "utf8");
const faces = exported.match(/@font-face\{[^}]*\}/g);
for (const [, file] of faces.join("").matchAll(/url\(\/assets\/fonts\/([^)]+)\)/g)) cpSync(path.join(EXPORT, "assets/fonts", file), path.join(OUT, "assets/fonts", file));
for (const f of readdirSync(path.join(OUT, "assets/fonts"))) if (f.startsWith("icons.")) cpSync(path.join(ROOT, "src/app/fonts/icons.woff2"), path.join(OUT, "assets/fonts", f));
const families = [...exported.matchAll(/\.[\w-]+_variable\{(--font-[^}]+)\}/g)].map((m) => m[1]).join(";");
const input = `${readFileSync(path.join(ROOT, "src/app/globals.css"), "utf8")}
:root { ${families} }
.admin-bar .lp-header { top: 32px; }
@media (max-width: 782px) { .admin-bar .lp-header { top: 46px; } }
@media (max-width: 600px) { .admin-bar .lp-header { top: 0; } }
[hidden] { display: none !important; }
[data-loading] .lp-header::after { content: ""; position: absolute; inset-inline: 0; bottom: 0; height: 2px; background: var(--color-gold); animation: lp-loading 1s ease-in-out infinite alternate; }
@keyframes lp-loading { from { opacity: 0.2; } to { opacity: 1; } }`;
const tailwind = await compile(input, { base: path.join(ROOT, "src/app"), onDependency() {} });
const classes = new Scanner({ sources: [{ base: SRC, pattern: "**/*.{php,js}", negated: false }] }).scan();
const css = optimize(tailwind.build(classes), { minify: true }).code;
writeFileSync(path.join(OUT, "assets/site.css"), faces.join("").replaceAll("/assets/fonts/", "fonts/") + css);

/* ---------- pictures, brochures, content ---------- */

cpSync(path.join(ROOT, "public/images"), path.join(OUT, "images"), { recursive: true });
cpSync(path.join(EXPORT, "brochure"), path.join(OUT, "brochure"), { recursive: true });
registerHooks({ resolve: (s, c, next) => next(/^\.\.?\//.test(s) && !path.extname(s) ? `${s}.ts` : s, c) });
const { defaultSettings, seedMedia, seedPages } = await import("../src/lib/seed.ts");
const { parseItems } = await import("../src/lib/site.ts");
const changes = path.join(ROOT, "wordpress/content-changes.json");
const { settings = {}, headings = {}, pages: edits = {} } = existsSync(changes) ? JSON.parse(readFileSync(changes, "utf8")) : {};
const pages = seedPages.map((p) => ({
  ...p, published: edits[p.slug]?.published ?? p.published, nav: edits[p.slug]?.nav ?? p.nav,
  blocks: p.blocks.map(({ images, ...b }) => {
    const [en, ar] = ["en", "ar"].map((l) => parseItems(b[l].items));
    const text = (it) => ({ title: it?.title ?? "", text: it?.text ?? "", points: (it?.points ?? []).join("\n") });
    const strip = ({ eyebrow, title, body, cta }) => ({ eyebrow, title, body, cta });
    return { ...b, visible: b.visible && !edits[p.slug]?.hide?.includes(b.id), en: strip(b.en), ar: strip(b.ar), items: Array.from({ length: Math.max(en.length, ar.length) }, (_, i) => ({ icon: en[i]?.icon || ar[i]?.icon || "", image: images?.[i] ?? "", en: text(en[i]), ar: text(ar[i]) })) };
  }),
}));
const content = { settings: { ...defaultSettings, ...settings }, headings, media: [...seedMedia, ["/images/favicon.png", "Browser tab icon"]].map(([url, name]) => [path.basename(url), name]), pages };
content.alts = JSON.parse(readFileSync(path.join(ROOT, "wordpress/photo-descriptions.json"), "utf8"));
const missing = [...JSON.stringify(content).matchAll(/"\/images\/([^"]+)"/g)].filter(([, f]) => !existsSync(path.join(OUT, "images", f)) || !content.media.some(([m]) => m === f));
if (missing.length) throw new Error(`Photos missing from the media list: ${missing.map((m) => m[1])}`);
writeFileSync(path.join(OUT, "content.json"), JSON.stringify(content, null, 1));

const zip = path.join(ROOT, "london-palms-theme.zip");
rmSync(zip, { force: true });
execFileSync("zip", ["-qrX", zip, "london-palms", "-x", "*.DS_Store"], { cwd: path.dirname(OUT) });
console.log(`Ready: london-palms-theme.zip, ${readdirSync(OUT, { recursive: true }).length} files, styles ${Math.round(css.length / 1024)} KB.`);
