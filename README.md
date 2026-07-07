# AI Submittal Review — Web (Vercel)

Multi-tenant web app: an **admin** creates **projects** and adds **users**; everyone in a
project shares the same specs, reviews, extractions, and checklists. Reviews run on
**Anthropic Claude** through a **server-side proxy** (the API key never reaches the browser).

- Frontend: static SPA at `renderer/index.html` (+ bundled PDF.js in `renderer/vendor/`).
- Backend: Vercel serverless functions in `api/` (auth, Anthropic proxy, project-scoped CRUD, admin).
- Storage: **Vercel Postgres** (records) + **Vercel Blob** (reserved for large binaries).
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

## One-time setup on Vercel
1. **Create the Vercel project** and connect this git repo (framework preset: *Other*).
   `vercel.json` already sets the static output to `renderer/` and functions in `api/`.
2. **Add integrations** (Vercel dashboard → Storage): create a **Postgres** database and a
   **Blob** store, and link both to the project. This injects `POSTGRES_URL` and
   `BLOB_READ_WRITE_TOKEN` automatically.
3. **Environment variables** (Project → Settings → Environment Variables):
   - `SESSION_SECRET` — a long random string (required).
   - `ADMIN_EMAIL`, `ADMIN_PASSWORD` — used once to seed the first admin (required).
   - `ANTHROPIC_API_KEY` — **optional**. If set, it's a firm-managed shared key and users
     don't enter their own. If **not** set, each signed-in user adds their own key in
     **Settings** (stored only in their browser, sent per-request). Set this env var later
     when your firm approves a shared key — the per-user key field then disappears automatically.
4. **Create tables and seed the admin.** Locally with the project linked:
   ```bash
   npm install
   vercel link            # link this folder to the Vercel project
   vercel env pull .env.local
   node --env-file=.env.local scripts/migrate.js      # creates tables
   node --env-file=.env.local scripts/seed-admin.js   # creates the first admin
   ```
   (Or paste `schema.sql` into the Vercel Postgres query console, then seed via the script.)
5. **Deploy**: `vercel --prod` (or push to the connected branch).

## First run
1. Open the site → **Sign in** with `ADMIN_EMAIL` / `ADMIN_PASSWORD`.
2. Go to the **Admin** tab → **Create project** → **Create user** (assign them to the project;
   copy the generated temporary password and share it).
3. That user signs in and works normally: load the Project Manual on **Project Spec**, then on
   **Review** drop a submittal → Step 1 Extract → Step 2 Checklist → Step 3 Review.

## Local development
```bash
vercel env pull .env.local      # ANTHROPIC_API_KEY, POSTGRES_URL, SESSION_SECRET, BLOB_*
vercel dev                      # serves the SPA + /api on http://localhost:3000
```

## Notes / current limitations (v1)
- **PDFs are not persisted server-side yet.** The side-by-side viewer works during the session
  (from the file you dropped), but reopening an old review/spec from another device shows
  "PDF not stored". A `POST /api/blob/upload-url` client-upload endpoint is already in place;
  wiring the browser upload (submittal + spec PDF → Blob URL on the record) is the next step.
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
