# London Palms

Bilingual (English / Arabic) website and CMS dashboard. Next.js 16, Tailwind 4.

    npm install
    cp .env.example .env.local   # set ADMIN_EMAIL and ADMIN_PASSWORD
    npm run dev

- Website: http://localhost:3000 (`/en`, `/ar`)
- Dashboard: http://localhost:3000/admin

## Where the content is kept

Pages, settings, admins, client inquiries and uploaded images are a few JSON documents and files
(see `src/lib/db.ts`):

- **On Netlify** they are in Netlify Blobs (store `london-palms`), because Netlify's disk is read-only.
  Nothing to set up: the first visit creates the starting content, and the first admin from
  `ADMIN_EMAIL` / `ADMIN_PASSWORD`.
- **Anywhere else** (`npm run dev`, a server with a disk) they are files in `data/store`
  (set `DATA_DIR` to move it). Back this folder up.

## Deploying on Netlify

1. In Netlify → Site configuration → Environment variables, add `ADMIN_EMAIL`, `ADMIN_PASSWORD`,
   `SITE_URL`, and the `SMTP_*` values from `.env.example`. Then redeploy.
2. Optional, to put your local content on the live site (replaces what is there):
   create a personal access token (Netlify → User settings → Applications), find the Site ID
   (Site configuration → General), then run

       NETLIFY_SITE_ID=... NETLIFY_AUTH_TOKEN=... node scripts/copy-data.mjs --netlify

Upgrading a copy that still has the old SQLite database (`data/london-palms.db`)? Run
`node scripts/copy-data.mjs` once to convert it into `data/store`.
