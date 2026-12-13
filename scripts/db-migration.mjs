#!/usr/bin/env node
/*
 * Creates the next SQL migration after you change prisma/schema.prisma:
 *   npm run db:migration -- add-something
 * It rebuilds a scratch SQLite file from the existing migrations, asks Prisma for the difference to the
 * schema, and writes it to migrations/NNNN_add-something.sql. The site applies it on its next start.
 */
import { execFileSync } from "node:child_process";
import { existsSync, readFileSync, readdirSync, rmSync } from "node:fs";
import { DatabaseSync } from "node:sqlite";

const name = (process.argv[2] ?? "").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
if (!name) throw new Error("Give the migration a name: npm run db:migration -- add-something");
const files = readdirSync("migrations").filter((f) => /^\d{4}_[\w-]+\.sql$/.test(f)).sort();
const scratch = "prisma/scratch.db";
if (existsSync(scratch)) rmSync(scratch);
const db = new DatabaseSync(scratch);
for (const f of files) db.exec(readFileSync(`migrations/${f}`, "utf8"));
db.close();
const out = `migrations/${String(files.length + 1).padStart(4, "0")}_${name}.sql`;
execFileSync("npx", ["prisma", "migrate", "diff", "--from-config-datasource", "--to-schema", "prisma/schema.prisma", "--script", "-o", out], { stdio: "inherit" });
rmSync(scratch);
const sql = existsSync(out) ? readFileSync(out, "utf8") : "";
if (!sql.trim() || /^-- This is an empty migration/.test(sql.trim())) {
  rmSync(out, { force: true });
  console.log("The schema already matches the migrations: nothing to do.");
} else console.log(`Created ${out}. Run npm run db:generate (or restart npm run dev) to use it.`);
