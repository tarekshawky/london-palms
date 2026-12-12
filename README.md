# London Palms

Bilingual (English / Arabic) website and CMS dashboard. Next.js 16, Tailwind 4, hosted on Cloudflare Workers.

    npm install
    cp .env.example .env.local   # set ADMIN_EMAIL and ADMIN_PASSWORD
    npm run dev

- Website: http://localhost:3000 (`/en`, `/ar`)
- Dashboard: http://localhost:3000/admin
- `npm run preview`: the production build in Cloudflare's local runtime (http://localhost:8787)

## Where the content is kept

Pages, settings, admins, client inquiries and uploaded images (see `src/lib/db.ts` and `src/lib/store.ts`):

- **On Cloudflare:** a D1 database `london-palms` (binding `LP_DB`), with uploaded images in a KV namespace
  (binding `LP_FILES`). Wrangler creates both on the first deploy. The first visit then creates the starting
  content, and the first admin from `ADMIN_EMAIL` / `ADMIN_PASSWORD`.
- **Anywhere else** (`npm run dev`, a server with a disk): files in `data/store` (set `DATA_DIR` to move it).
  Back this folder up.

## Deploying on Cloudflare

1. Cloudflare dashboard → Workers & Pages → Create → Import a repository → this repo.
   - Build command: `npx opennextjs-cloudflare build`
   - Deploy command: `npx opennextjs-cloudflare deploy`
   - The Worker name must be `london-palms` (as in `wrangler.jsonc`).
2. Worker → Settings → Variables and Secrets: add `ADMIN_EMAIL`, `ADMIN_PASSWORD`, `SITE_URL` and the
   `SMTP_*` values from `.env.example` (as secrets). Then redeploy.
3. Optional, to put your local content on the live site (replaces what is there):

       npx wrangler login
       node scripts/copy-data.mjs --cloudflare

Deploying from this computer instead (`npm run deploy`) works too, but note that Next.js bakes the values
in `.env.local` into the build; prefer the dashboard's Git deploys.

Upgrading a copy that still has the old SQLite database (`data/london-palms.db`)? Run
`node scripts/copy-data.mjs` once to convert it into `data/store`.
