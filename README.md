# London Palms

Bilingual (English / Arabic) website and CMS dashboard. Next.js 16, Tailwind 4, Prisma with Cloudflare D1,
hosted on Cloudflare Workers.

    npm install
    cp .env.example .env.local   # set ADMIN_EMAIL and ADMIN_PASSWORD
    npm run dev

- Website: http://localhost:3000 (`/en`, `/ar`)
- Dashboard: http://localhost:3000/admin
- `npm run preview`: the production build in Cloudflare's local runtime (http://localhost:8787)

## Database

- **Prisma** (`prisma/schema.prisma`) over a **Cloudflare D1** database `london-palms` (binding `LP_DB`).
  Tables: Page, Setting, Media, Inquiry, Admin, Session. Uploaded images are in a KV namespace (binding `LP_FILES`).
- `npm run dev` and `npm run preview` use a local copy of both, under `.wrangler/`.
- The first visit creates the starting content, and the first admin from `ADMIN_EMAIL` / `ADMIN_PASSWORD`.

### Changing the schema

1. Edit `prisma/schema.prisma`.
2. `npm run db:migration -- short-name` writes the SQL to `migrations/NNNN_short-name.sql`.
3. Restart `npm run dev`. The site applies new migrations itself on startup, locally and on Cloudflare,
   so deploys need no extra step.

## Deploying on Cloudflare

1. Cloudflare dashboard → Workers & Pages → the `london-palms` Worker (connected to this repo):
   - Build command: `npx opennextjs-cloudflare build`
   - Deploy command: `npx opennextjs-cloudflare deploy`
   - The Worker name must be `london-palms` (as in `wrangler.jsonc`). Wrangler creates the D1 database and
     KV namespace on the first deploy.
2. Worker → Settings → Variables and Secrets: add `ADMIN_EMAIL`, `ADMIN_PASSWORD`, `SITE_URL` and the
   `SMTP_*` values from `.env.example` (as secrets). Then redeploy.
3. Optional, to put the content saved in `data/store` on the live site (replaces what is there):

       npx wrangler login
       node scripts/copy-data.mjs --remote

The Worker must stay under 3 MB compressed on Cloudflare's free plan (it is about 2.8 MB).
`npx wrangler deploy --dry-run` shows the size.

Deploying from this computer (`npm run deploy`) works too, but Next.js bakes the values in `.env.local`
into the build; prefer the dashboard's Git deploys.
