#!/usr/bin/env node
/*
 * Builds the whole site, dashboard included, for an ordinary Linux server with Node.js 22.16 or newer:
 *   npm run build:node
 * Writes node-app/. On the server: copy .env.example to .env, fill it in, then `node start.js`.
 */
import { execFileSync } from "node:child_process";
import { cpSync, existsSync, mkdirSync, readFileSync, readdirSync, realpathSync, rmSync, writeFileSync } from "node:fs";
import { join, relative } from "node:path";

const OUT = "node-app";
const run = (cmd, args, env = {}) => execFileSync(cmd, args, { stdio: "inherit", env: { ...process.env, ...env } });

run("npm", ["run", "build"], { BUILD_NODE: "1" });
if (!existsSync(".next/standalone/server.js")) throw new Error("The build did not produce .next/standalone/server.js");
rmSync(OUT, { recursive: true, force: true });
mkdirSync(OUT);
for (const f of ["server.js", "package.json", ".next"]) cpSync(`.next/standalone/${f}`, `${OUT}/${f}`, { recursive: true, verbatimSymlinks: true });

// Next.js copies every installed package, because it cannot tell what Prisma's WebAssembly loader may open.
// Take only its server's own files, all of Next.js, and the packages the site loads by name with what those depend on.
for (const f of JSON.parse(readFileSync(".next/next-server.js.nft.json", "utf8")).files) {
  const from = join(".next", f);
  if (from.startsWith("node_modules/") && !/^node_modules\/(sharp|@img)\//.test(from)) cpSync(from, join(OUT, from), { recursive: true, verbatimSymlinks: true });
}
cpSync("node_modules/next", `${OUT}/node_modules/next`, { recursive: true, verbatimSymlinks: true, filter: (f) => !/\.map$|next\/dist\/docs|next\/dist\/esm\//.test(f) });
const taken = new Set();
const take = (dir) => {
  if (taken.has(dir)) return;
  taken.add(dir);
  cpSync(dir, join(OUT, dir), { recursive: true, verbatimSymlinks: true });
  for (const dep of Object.keys(JSON.parse(readFileSync(join(dir, "package.json"), "utf8")).dependencies ?? {})) take(`node_modules/${dep}`);
};
for (const e of readdirSync(".next/node_modules", { recursive: true, withFileTypes: true }))
  if (e.isSymbolicLink()) take(relative(process.cwd(), realpathSync(join(e.parentPath, e.name))));

cpSync("public", `${OUT}/public`, { recursive: true });
cpSync(".next/static", `${OUT}/.next/static`, { recursive: true });
// The image resizer is compiled per system: swap this computer's copy for the Linux one.
const { version } = JSON.parse(readFileSync("node_modules/sharp/package.json", "utf8"));
const tmp = `${OUT}/.sharp`;
mkdirSync(tmp, { recursive: true });
writeFileSync(`${tmp}/package.json`, "{}");
run("npm", ["install", "--prefix", tmp, "--no-save", "--ignore-scripts", "--no-audit", "--no-fund", "--os=linux", "--cpu=x64", "--libc=glibc",
  `sharp@${version}`]);
cpSync(`${tmp}/node_modules`, `${OUT}/node_modules`, { recursive: true });
rmSync(tmp, { recursive: true, force: true });

cpSync(".env.example", `${OUT}/.env.example`);
writeFileSync(`${OUT}/start.js`, `// Starts the site. Settings come from .env beside this file; the database and uploads are kept in DATA_DIR.
const fs = require("node:fs");
const path = require("node:path");
const env = path.join(__dirname, ".env");
if (fs.existsSync(env)) process.loadEnvFile(env);
process.env.NODE_ENV = "production";
process.env.DATA_DIR ||= path.join(__dirname, "..", "london-palms-data");
require("./server.js");
`);
console.log(`\nReady: ${OUT}/`);
