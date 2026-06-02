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

## Notes
- No custom app icon is set, so the default Electron icon is used. Drop an `icon.ico` in
  `build/` and rebuild to brand it.
- PDF.js (v3.11.174) is vendored under `renderer/vendor/` — no CDN, fully offline.
