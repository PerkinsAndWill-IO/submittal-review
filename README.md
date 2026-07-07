# AI Submittal Review — Web (Vercel)

Multi-tenant web app: an **admin** creates **projects** and adds **users**; everyone in a
project shares the same specs, reviews, extractions, and checklists. Reviews run on
**Anthropic Claude** through a **server-side proxy** (the API key never reaches the browser).

- Frontend: static SPA at `renderer/index.html` (+ bundled PDF.js in `renderer/vendor/`).
- Backend: Vercel serverless functions in `api/` (auth, Anthropic proxy, project-scoped CRUD, admin).
- Storage: **AWS RDS / Aurora Postgres** (records), via the standard `pg` driver (`api/_lib/db.js`).
  Large binaries (submittal PDFs) will go to **S3** later — not persisted in v1.
- Auth: email + password with a signed HttpOnly session cookie (SSO can be added later by
  swapping only `api/_lib/auth.js` `getSession()` and the login screen).

## Architecture at a glance
```
browser (renderer/index.html)
  ├─ /api/auth/login|logout|me        session cookie (JWT)
  ├─ /api/anthropic                   proxy → api.anthropic.com  (ANTHROPIC_API_KEY, server-only)
  ├─ /api/data/{specs|reviews|…}      project-scoped CRUD → Postgres
  └─ /api/admin/projects|users        admin-only
```

## One-time setup (Vercel app + AWS RDS Postgres)
1. **Provision an AWS RDS/Aurora Postgres** database.
   - Make it **reachable from Vercel**: either enable *Public accessibility* with a security
     group that allows inbound 5432, or front it with **RDS Proxy**. Vercel's serverless
     functions run outside your VPC, so a VPC-private RDS with no public path won't be reachable.
   - Grab the connection string (`postgres://user:pass@host:5432/dbname`).
2. **Create the Vercel project** and connect this git repo (framework preset: *Other*).
   `vercel.json` already sets the static output to `renderer/` and functions in `api/`.
3. **Environment variables** (Project → Settings → Environment Variables, scope: *All*):
   - `DATABASE_URL` — the RDS connection string (required).
   - `SESSION_SECRET` — a long random string (required).
   - `ADMIN_EMAIL`, `ADMIN_PASSWORD` — used once to seed the first admin (required).
   - `ANTHROPIC_API_KEY` — **optional**. If set, it's a firm-managed shared key and users
     don't enter their own. If **not** set, each signed-in user adds their own key in
     **Settings** (stored only in their browser, sent per-request). Set this env var later
     when your firm approves a shared key — the per-user key field then disappears automatically.
4. **Create tables and seed the admin** against the RDS database:
   ```bash
   npm install
   # put DATABASE_URL, ADMIN_EMAIL, ADMIN_PASSWORD in .env.local (see .env.local.example)
   node --env-file=.env.local scripts/migrate.js      # creates tables
   node --env-file=.env.local scripts/seed-admin.js   # creates the first admin
   ```
   (Or paste `schema.sql` into any Postgres client connected to the RDS DB, then run the seed script.)
5. **Deploy**: push the connected branch (or `vercel --prod`).

## First run
1. Open the site → **Sign in** with `ADMIN_EMAIL` / `ADMIN_PASSWORD`.
2. Go to the **Admin** tab → **Create project** → **Create user** (assign them to the project;
   copy the generated temporary password and share it).
3. That user signs in and works normally: load the Project Manual on **Project Spec**, then on
   **Review** drop a submittal → Step 1 Extract → Step 2 Checklist → Step 3 Review.

## Local development
```bash
npm install
# .env.local with DATABASE_URL (RDS, or a local Postgres), SESSION_SECRET, ADMIN_*
vercel dev                      # serves the SPA + /api on http://localhost:3000
```
Because storage is now standard Postgres, you can point `DATABASE_URL` at a **local Postgres**
for offline testing (add `PGSSL=disable`) instead of RDS.

## Notes / current limitations (v1)
- **PDFs are not persisted server-side yet.** The side-by-side viewer works during the session
  (from the file you dropped), but reopening an old review/spec from another device shows
  "PDF not stored". Persisting them means uploading to **S3** and storing the URL on the record —
  that's the planned next step.
- **Local models (Ollama/LM Studio) were removed** — a hosted HTTPS site can't call
  `http://localhost`. The app is Anthropic-only.
- **Function duration**: long reviews can be slow; `vercel.json` sets `maxDuration: 60`
  (Pro plan). On Hobby, very long reviews may time out — lower "Max review output tokens" or
  use a faster model.
- **Request size**: the extract-first flow keeps each Anthropic request small (per-page image
  or text), staying under Vercel's ~4.5 MB function body limit.

## What changed from the Electron app
- `main.js` (Electron shell) and the local-model provider code were removed.
- The IndexedDB layer became project-scoped REST (`/api/data/{store}`), preserving the
  `getAll/put/del` signatures so the UI logic was largely untouched. Record IDs are now UUID strings.
- All Anthropic calls go through `/api/anthropic`; the key lives only in the server env.
