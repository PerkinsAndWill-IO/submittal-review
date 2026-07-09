# AI Submittal Review — Web (browser-only)

A static single-page web app for reviewing construction submittals against a project spec,
powered by **Anthropic Claude**. No server, no login, no database — everything runs in the
browser:

- **Storage:** each browser's own **IndexedDB** (specs, reviews, extractions, checklists live
  on that device; not synced or shared).
- **AI:** calls go **directly from the browser to Anthropic** using **your own API key**, which
  you paste in **Settings** (stored only in that browser, never sent anywhere else).
- **Hosting:** deploys as pure static files on Vercel (or any static host) — `vercel.json` points
  the output at `renderer/`.

## Use it
1. Open the site → **Settings** → paste your **Anthropic API key** → Save (Test connection to verify).
2. **Project Spec** → load the Project Manual PDF once (parsed into MasterFormat sections).
3. **Review** → drop a submittal PDF → Step 1 Extract → Step 2 Checklist → Step 3 Review.
4. Saved reviews/extractions/checklists appear in their tabs; export to Word/Markdown.

## Deploy
Static site — no build. On Vercel: framework preset *Other*, output directory `renderer` (already
set in `vercel.json`). Push the branch and it deploys.

## Notes
- **Data is per-browser.** Clearing site data or using another device/browser starts fresh.
  "Erase all local data" lives in Settings → Data.
- **Your key is in the browser.** That's expected for a no-server app — it's your own key, billed
  to your own Anthropic account. Anthropic supports direct browser calls via the
  `anthropic-dangerous-direct-browser-access` header.
- **PDFs** are read locally with the bundled PDF.js (`renderer/vendor/`); nothing is uploaded.

## Going multi-user later
A server version (accounts, shared projects, server-held key, Postgres storage) was built and
lives in git history if you want to revisit it — it needs a reachable database + env config.
This browser-only build is the zero-infrastructure option.
