# AI Submittal Review — Web

A single-page web app for reviewing construction submittals against a project spec, powered by
**Anthropic Claude**, gated behind **Perkins&Will Mantle SSO**.

- **Auth:** Mantle OAuth (`/oauth/authorize` → code → token). The token exchange runs in one tiny
  serverless function (`api/sso.js`) so the **client secret stays in server env**, never in the
  browser or the repo. Sign-in/getUser/sign-out are client-side (ported from `first-pw-app`).
- **Storage:** each browser's own **IndexedDB** (specs, reviews, extractions, checklists live on
  that device; not synced or shared).
- **AI:** calls go **directly from the browser to Anthropic** using **your own API key**, pasted in
  **Settings** (stored only in that browser).

## SSO setup (Vercel env vars — scope: All)
Create/inspect the Mantle app credentials per `first-pw-app`'s README, then set:
- `MANTLE_API_URL` — e.g. `https://mantle.pwdevs.net`
- `MANTLE_CLIENT_ID`
- `MANTLE_CLIENT_SECRET`
- `MANTLE_REDIRECT_URI` — the app's URL, and it **must exactly match** a redirect URI registered on
  the Mantle app (register the production domain, e.g. `https://submittal-review.vercel.app`).

Until these are set, the sign-in button shows "SSO isn't configured on the server yet."

## Use it
1. Open the site → **Sign in with Perkins&Will**.
2. **Settings** → paste your **Anthropic API key** → Save (Test connection to verify).
3. **Project Spec** → load the Project Manual PDF once (parsed into MasterFormat sections).
4. **Review** → drop a submittal PDF → Step 1 Extract → Step 2 Checklist → Step 3 Review.

## Deploy
On Vercel: framework preset *Other*, output directory `renderer` (set in `vercel.json`);
`api/sso.js` deploys automatically as a serverless function. Push the branch to deploy.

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
