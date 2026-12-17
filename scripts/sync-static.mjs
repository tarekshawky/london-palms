#!/usr/bin/env node
/*
 * Keeps the plain-file copy of the website up to date. Runs on the hosting, from a cron job:
 *
 *   node sync-static.mjs <live address> <public address> <web folder>
 *
 * Does nothing unless the live site has changed (or a day has passed). The web folder is touched only after a complete
 * export, and only files an earlier run put there are ever removed, so anything else in it is safe.
 */
import { execFileSync } from "node:child_process";
import { createHash } from "node:crypto";
import { copyFileSync, existsSync, mkdirSync, readFileSync, readdirSync, renameSync, rmSync, rmdirSync, statSync, writeFileSync } from "node:fs";
import path from "node:path";

const [live, site, web] = process.argv.slice(2);
if (!live || !site || !web || !existsSync(web)) throw new Error("Say the live address, the public address and an existing web folder.");
const HERE = import.meta.dirname;
const EXPORT = path.join(HERE, "../names-upload");
const STATE = path.join(HERE, "../sync-state.json");
const LOCK = path.join(HERE, "../sync.lock");
const DAY = 24 * 60 * 60 * 1000;
const log = (m) => console.log(`${new Date().toISOString()} ${m}`);

async function ask(url) {
  const res = await fetch(new URL(url, live), { signal: AbortSignal.timeout(60_000) });
  if (!res.ok) throw new Error(`${url}: ${res.status}`);
  return res;
}

/** Changes whenever a page, a brochure or the export tool itself does. */
async function fingerprint() {
  const hash = createHash("sha256");
  for (const f of ["export-static.mjs", "static/assets/site.js", "static/contact.php", "static/index.php", "static/.htaccess", "static/404.html"]) hash.update(readFileSync(path.join(HERE, f)));
  const sitemap = await (await ask("/sitemap.xml")).text();
  for (const [, loc] of sitemap.matchAll(/<loc>([^<]+)/g)) hash.update(loc).update(await (await ask(new URL(loc).pathname)).text());
  for (const l of ["en", "ar"]) hash.update(Buffer.from(await (await ask(`/brochure/${l}`)).arrayBuffer()));
  return hash.digest("hex");
}

async function sync() {
  const state = existsSync(STATE) ? JSON.parse(readFileSync(STATE, "utf8")) : { print: "", at: 0, files: [] };
  const print = await fingerprint();
  if (print === state.print && Date.now() - state.at < DAY) return;

  execFileSync(process.execPath, [path.join(HERE, "export-static.mjs"), live, site], { stdio: ["ignore", "ignore", "inherit"], timeout: 10 * 60_000 });
  const files = readdirSync(EXPORT, { recursive: true, withFileTypes: true }).filter((e) => e.isFile()).map((e) => path.relative(EXPORT, path.join(e.parentPath, e.name)));
  for (const f of ["en/index.html", "ar/index.html", "assets/site.css", "contact.php", ".htaccess"]) if (!files.includes(f)) throw new Error(`The export has no ${f}`);

  // Pages go last, so none is live before the photos and styles it needs.
  files.sort((a, b) => a.endsWith(".html") - b.endsWith(".html"));
  let changed = 0;
  for (const f of files) {
    const from = path.join(EXPORT, f), dest = path.join(web, f);
    if (existsSync(dest) && readFileSync(from).equals(readFileSync(dest))) continue;
    mkdirSync(path.dirname(dest), { recursive: true });
    copyFileSync(from, `${dest}.new`);
    renameSync(`${dest}.new`, dest);
    changed++;
  }
  const gone = state.files.filter((f) => !files.includes(f));
  for (const f of gone) {
    rmSync(path.join(web, f), { force: true });
    const dir = path.join(web, path.dirname(f));
    if (dir !== path.join(web) && existsSync(dir) && !readdirSync(dir).length) rmdirSync(dir);
  }
  writeFileSync(STATE, JSON.stringify({ print, at: Date.now(), files }));
  log(`updated ${changed} files, removed ${gone.length}`);
}

if (existsSync(LOCK) && Date.now() - statSync(LOCK).mtimeMs > DAY / 24) rmSync(LOCK, { recursive: true }); // left by a run that was cut off
try {
  mkdirSync(LOCK);
} catch {
  process.exit(0); // the previous run is still working
}
try {
  await sync();
} catch (e) {
  log(`not updated, the website was left as it was: ${e.message}`);
  process.exitCode = 1;
} finally {
  rmSync(LOCK, { recursive: true, force: true });
}
