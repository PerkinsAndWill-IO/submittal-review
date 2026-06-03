# AI Submittal Review — Desktop App

An offline Electron wrapper around the AI Submittal Review tool. Everything needed to run
is bundled (Electron runtime + app + PDF.js). The only external piece is your **local model
server** (LM Studio or Ollama), which you run separately — the app talks to it on `localhost`.

## What's in `dist/`

| File | What it is | How to use |
|---|---|---|
| `AI-Submittal-Review-Portable-1.0.0.exe` | **Portable single exe** (~71 MB). No install. | Double-click to run. Copy/share the one file. |
| `AI-Submittal-Review-1.0.0-win-folder.zip` | The unpacked app folder (~110 MB). | Unzip anywhere, run `AI Submittal Review.exe`. |

Both are fully offline and self-contained. Data (loaded spec, review log, settings) lives in
the app's local storage per machine.

## First-run setup for the user (local model)

The app defaults to **Local · OpenAI-compatible**, `http://localhost:1234`, model
`google/gemma-4-e4b`. To make a review run:

1. Install **LM Studio**, download a Gemma model.
2. Start the server **with a large context** (a spec section is ~15–20k tokens):
   ```
   lms server start --cors        (the Electron app also works without --cors)
   lms load google/gemma-4-e4b -c 32768
   ```
3. In the app **Settings**, set the Model name to whatever `lms ps` shows, then **Save**.
4. On the **Project Spec** tab, load the Project Manual PDF once.
5. Drop a submittal on the **Review** tab → **Run AI review**.

> The Electron build sets `webSecurity:false` for the local window, so it can reach the
> localhost model server even without LM Studio's `--cors` flag, and run the bundled PDF.js
> worker from disk. It loads no remote content.

## Building

```
npm install
npm run dist          # NSIS installer  -> dist/AI-Submittal-Review-Setup-<ver>.exe
npx electron-builder --win portable    # portable exe (used here)
```

### Known issue: NSIS installer on locked-down Windows

`npm run dist` (the real click-through **installer**) failed on the build machine with
`spawn EPERM`. Cause: electron-builder builds an uninstaller and **executes it** to finalize
the package. On Windows 11 **Enterprise** with Defender real-time protection on (and no admin
rights), Defender removes/locks the freshly-built, unsigned uninstaller exe mid-build, so the
spawn fails.

It is **not** an app problem — the app packages and runs fine (the portable exe is proof).

To produce the NSIS installer, build on a machine where the uninstaller can execute:
- add a Defender exclusion for the build folder (needs admin):
  `Add-MpPreference -ExclusionPath "<path>\desktop-app\dist"`, then `npm run dist`; or
- build on a non-Enterprise machine / CI runner; or
- code-sign the app (a trusted cert makes Defender/SmartScreen stop flagging it).

## Automated releases (CI)

`.github/workflows/release.yml` builds and **code-signs** the Windows installer on a clean
`windows-latest` runner (which also sidesteps the local `spawn EPERM` issue above), then
publishes a **GitHub Release** with the signed `.exe` attached.

**Versioning is automatic via [semantic-release](https://semantic-release.gitbook.io/).** Every
push to `master` is analyzed: the next version, the changelog, the git tag, and the release are
all derived from your commit messages — so commits **must** follow
[Conventional Commits](https://www.conventionalcommits.org/):

| Commit prefix | Effect | Example |
|---|---|---|
| `fix:` | patch release (1.0.0 → 1.0.1) | `fix: handle empty spec PDF` |
| `feat:` | minor release (1.0.0 → 1.1.0) | `feat: add Ollama backend` |
| `feat!:` / `BREAKING CHANGE:` footer | major release (1.0.0 → 2.0.0) | `feat!: drop Windows 10 support` |
| `chore:`, `docs:`, `refactor:`, etc. | no release | `docs: update README` |

If no release-worthy commits are present, the workflow runs but publishes nothing.

### Required secrets (gated Environment)

The signing cert is the crown jewel here, so it is **not** stored as a plain repo secret.
Create a GitHub **Environment** named `release` (**Settings → Environments → New environment**),
add **required reviewers**, then add these as *Environment* secrets:

| Secret | What it is |
|---|---|
| `WIN_CSC_BASE64` | Your code-signing certificate (`.pfx`) **base64-encoded**. The workflow decodes it back to a `.pfx` file on the runner and points `CSC_LINK` at that file. |
| `WIN_CSC_KEY_PASSWORD` | The password for the `.pfx`. Read via `CSC_KEY_PASSWORD`. |

The workflow references `environment: release` and is guarded with `if: github.ref ==
'refs/heads/master'`, so a `workflow_dispatch` run launched from a feature branch can neither
reach the secrets nor run without an approver. `GITHUB_TOKEN` is provided automatically.

To produce the base64 string from your `.pfx`:

```powershell
# Windows / PowerShell
[Convert]::ToBase64String([IO.File]::ReadAllBytes("certificate.pfx")) | Set-Clipboard
```
```bash
# macOS / Linux
base64 -w0 certificate.pfx   # paste the output as the WIN_CSC_BASE64 secret
```

> Triggering: pushes to `master` (and a manual **Run workflow** button via `workflow_dispatch`).
> The signing secrets are not exposed to PRs from forks, so signed builds only run on `master`.

## Notes
- No custom app icon is set, so the default Electron icon is used. Drop an `icon.ico` in
  `build/` and rebuild to brand it. Note `build/` is git-ignored, so to ship a custom icon via
  CI you must commit it (e.g. `git add -f build/icon.ico`) or remove `build/` from `.gitignore`.
- PDF.js (v3.11.174) is vendored under `renderer/vendor/` — no CDN, fully offline.
