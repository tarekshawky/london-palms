# London Palms

Bilingual (English / Arabic) website and CMS dashboard. Next.js 16, Tailwind 4, SQLite (built into Node).

Requires Node 22.13 or newer.

    npm install
    cp .env.example .env.local   # set ADMIN_EMAIL and ADMIN_PASSWORD
    npm run dev

- Website: http://localhost:3000 (`/en`, `/ar`)
- Dashboard: http://localhost:3000/admin

The database and uploaded images live in `data/` (set `DATA_DIR` to move them). Back this folder up.
Production needs a Node server with a persistent disk: `npm run build && npm start`.
