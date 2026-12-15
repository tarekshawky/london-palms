#!/usr/bin/env node
/*
 * Makes public/london-palms-brochure-{en,ar}.pdf, the brochures the website offers until someone makes new ones
 * in the dashboard (Brochure). Run it after changing the starting texts in src/lib/seed.ts:
 *
 *   npm run brochure
 *
 * Needs Google Chrome (or CHROME=/path/to/chrome), and the internet for the fonts.
 */
import { execFileSync } from "node:child_process";
import { mkdtempSync, readFileSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { pathToFileURL } from "node:url";
import { brochureHtml } from "../src/lib/brochure.ts";
import { defaultBrochure, defaultSettings } from "../src/lib/seed.ts";

const CHROME = process.env.CHROME || "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome";
const PUBLIC = path.join(import.meta.dirname, "../public");
const out = mkdtempSync(path.join(tmpdir(), "lp-brochure-"));

for (const lang of ["en", "ar"]) {
  const source = path.join(out, `${lang}.html`);
  const pdf = path.join(PUBLIC, `london-palms-brochure-${lang}.pdf`);
  writeFileSync(source, brochureHtml(defaultBrochure, defaultSettings, lang, pathToFileURL(PUBLIC).href));
  execFileSync(CHROME, [
    "--headless", "--disable-gpu", `--user-data-dir=${path.join(out, "profile")}`, "--no-pdf-header-footer", "--virtual-time-budget=20000",
    `--print-to-pdf=${pdf}`, pathToFileURL(source).href,
  ], { stdio: "pipe", timeout: 90_000 });
  console.log(`${path.relative(process.cwd(), pdf)}  ${Math.round(readFileSync(pdf).length / 1024)} KB  (layout: ${source})`);
}
