import { defineConfig } from "prisma/config";

// The site's database is Cloudflare D1, reached through the LP_DB binding (see src/lib/prisma.ts).
// The URL below is only a scratch SQLite file the Prisma CLI needs for commands like `migrate diff`.
// Migrations are plain SQL files in migrations/, which the site applies itself on startup.
export default defineConfig({
  schema: "prisma/schema.prisma",
  datasource: { url: "file:./prisma/scratch.db" },
});
