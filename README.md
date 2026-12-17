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

The Worker must stay under 3 MB compressed on Cloudflare's free plan (it is about 2.8 MB).
`npx wrangler deploy --dry-run` shows the size.

Deploying from this computer (`npm run deploy`) works too, but Next.js bakes the values in `.env.local`
into the build; prefer the dashboard's Git deploys.

## Running on an ordinary Node.js server

`npm run build:node` writes `node-app/`: the whole site, dashboard included, for Linux (x64) with Node.js 22.16 or newer.

1. Upload `node-app/` outside the public web folder, copy `.env.example` to `.env` there and fill it in.
2. Run `node start.js` (set `PORT`, and `HOSTNAME=127.0.0.1` behind a proxy).

The database and uploaded photos are kept in `DATA_DIR`, by default `london-palms-data` beside `node-app/`; back that
folder up. Brochure PDFs cannot be made there, as the server has no browser; the rest of the dashboard works.

## The copy on PHP hosting (names.co.uk)

`npm run export -- <live address> <public address>` saves the live website as plain files in `names-upload/`.
`scripts/sync-static.mjs` keeps that copy up to date by itself: it runs on the hosting from a cron job, checks the
live address, and replaces the files only when something changed and the whole export succeeded.

## WordPress version (the live website)

`www.londonpalms.co.uk` runs WordPress with the theme in `wordpress/london-palms/`. It shares its design with this project:
the styles are built with Tailwind CSS from `src/app/globals.css`.

1. Run `npm run export -- <live address> <public address>` once: the fonts and brochures come from its output.
2. Run `npm run build:theme`. It writes `london-palms-theme.zip`, to upload under Appearance > Themes.

Pages, photos and settings are added the first time the theme is switched on. After that they are edited in WordPress, and
updating the theme leaves them alone. A change to a section has to be made twice: in `src/components/site/blocks.tsx` and in
`wordpress/london-palms/inc/render.php`.
