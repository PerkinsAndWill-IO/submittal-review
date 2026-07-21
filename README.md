# AI Submittal Review — Web

A single-page web app for reviewing construction submittals against a project spec, powered by
**Anthropic Claude** or **Kimi (Moonshot)**, gated behind **Perkins&Will Mantle SSO**.

- **Auth:** Mantle OAuth (`/oauth/authorize` → code → token). The token exchange runs in one tiny
  serverless function (`api/sso.js`) so the **client secret stays in server env**, never in the
  browser or the repo. Sign-in/getUser/sign-out are client-side (ported from `first-pw-app`).
- **Storage:** each browser's own **IndexedDB** (specs, reviews, extractions, checklists live on
  that device; not synced or shared).
- **AI:** calls go **directly from the browser** to whichever provider you pick in **Settings**,
  using **your own API key** (stored only in that browser). Both providers support browser-direct
  calls — Anthropic via the `anthropic-dangerous-direct-browser-access` header, Kimi because
  `api.moonshot.ai` sends permissive CORS headers. Each provider's key and model are remembered
  separately, so switching back and forth doesn't lose either one.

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
2. **Settings** → pick a **provider**, paste that provider's **API key**, pick a **model** → Save
   (Test connection to verify). Keys: [console.anthropic.com](https://console.anthropic.com) for
   Claude, [platform.kimi.ai](https://platform.kimi.ai) for Kimi.
3. **Project Spec** → load the Project Manual PDF once (parsed into MasterFormat sections).
4. **Review** → drop a submittal PDF → Step 1 Extract → Step 2 Checklist → Step 3 Review.

## Deploy
On Vercel: framework preset *Other*, output directory `renderer` (set in `vercel.json`);
`api/sso.js` deploys automatically as a serverless function. Push the branch to deploy.

## Notes
- **Data is per-browser.** Clearing site data or using another device/browser starts fresh.
  "Erase all local data" lives in Settings → Data.
- **Your key is in the browser.** That's expected for a no-server app — it's your own key, billed
  to your own account with whichever provider you selected.
- **Vision matters.** Step 1 reads scanned drawings and photos as page images, so prefer a
  vision-capable model. Every Claude model qualifies, as do `kimi-k3` / `k2.6` / `k2.5`;
  `kimi-k2.7-code` is text-only and Settings warns you when it's selected.
- **PDFs** are read locally with the bundled PDF.js (`renderer/vendor/`); nothing is uploaded.

## Going multi-user later
A server version (accounts, shared projects, server-held key, Postgres storage) was built and
lives in git history if you want to revisit it — it needs a reachable database + env config.
This browser-only build is the zero-infrastructure option.
