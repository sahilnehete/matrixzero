# <img src="./public/mark.svg" width="46" alt="" align="center"> Mark Zero

**Build with AI by Sahil**

Mark Zero is a personal life operating system for Windows 10 and 11 x64. It brings a daily plan, routines, goals, journal, health log, finances and relationships together on one PC. May helps turn plain English into drafts and reviews patterns from your records.

## Install Mark Zero 1.0.1

**[Download the Windows installer](https://github.com/sahilnehete/matrixzero/raw/refs/heads/downloads/v1.0.1/Mark-Zero-1.0.1-Setup-x64.exe)** · Windows 10 or 11 x64 · 128 MiB

The [complete Windows ZIP](https://github.com/sahilnehete/matrixzero/raw/refs/heads/downloads/v1.0.1/Mark-Zero-1.0.1-Windows-x64.zip) includes the same installer, the [PDF guide](https://github.com/sahilnehete/matrixzero/raw/refs/heads/downloads/v1.0.1/Mark-Zero-Guide.pdf), the [source with May’s offline model](https://github.com/sahilnehete/matrixzero/raw/refs/heads/downloads/v1.0.1/Mark-Zero-1.0.1-Source.zip), the license and icons.

1. Save the installer or the complete ZIP to your PC. If you chose the ZIP, use **Extract All** in File Explorer.
2. Follow the [installation and recovery guide](docs/INSTALL.md) to verify the [SHA-256 checksum](https://github.com/sahilnehete/matrixzero/raw/refs/heads/downloads/v1.0.1/SHA256SUMS.txt). This build is unsigned. Keep Windows protection enabled.
3. Back up any existing workspace, close Mark Zero, then double-click **Mark-Zero-1.0.1-Setup-x64.exe**. Follow the prompts and choose **Finish**.

If the browser opens a GitHub file page, select **Download raw file**. The [downloads folder](https://github.com/sahilnehete/matrixzero/tree/downloads/v1.0.1) uses Git LFS for the installer and kit. Download those files individually. GitHub’s automatic source archives are for developers. The Windows installer includes the runtime and offline model, so no developer tools or API key are needed.

![Mark Zero showing Today, a morning plan, daily habits and the May assistant](docs/dashboard.png)

## Using Mark Zero

- **Today** combines scheduled work, habits, a mood check-in and a focus timer. Four initial tasks and four habits are optional. Remove them together from the bottom of Today.
- **Planner** supports tasks, events, priorities, week and month calendars, and repeating plans. Repeats create up to 52 independent records. Select a row to edit or delete it. Overdue tasks remain visible.
- **Habits and Goals** track scheduled days, current streaks, progress units and linked steps. A completed step and a measured outcome are tracked separately.
- **Journal and Life areas** organize your entries and commitments across 12 built-in areas and your own categories.
- **Health, Finances and People** record daily totals, income, expenses, budgets and check-in dates. All integrations here are manual. No bank login, health device or address book access is required.
- **Insights** summarizes seven days of plans, habits, mood and focus. **Settings** includes light, dark and system themes, time format, notifications, currency and backup options.

### May

The offline assistant combines a local quantized MiniLM encoder, semantic retrieval, date and amount parsing, and deterministic scheduling and reporting. It recognizes English requests such as “Plan my day”, “Remind me to book a dentist appointment Friday at 2 pm”, “I slept 7 hours” and “Find meditation”. It proposes changes for review. Free-time suggestions respect scheduled open items and use the local 8 AM to 9 PM window. The offline model classifies and matches text. It has no live web knowledge.

For generative chat, a user can choose an installed local Ollama model. This opt-in mode sends a system instruction, the current message and up to four recent exchanges for that model to a fixed loopback API. It does not attach the planner database or execute changes. See [the guide](docs/INSTALL.md) for setup.

## Build from source

Use Node.js 24 LTS and npm 11, plus curl and tar on PATH. The Windows installer build also needs an NSIS installation with amd64-unicode support. Windows 10 version 1803 and newer include curl and tar. On Debian 13 the additional tools are available from the curl, tar, unzip and nsis packages. Use the existing checkout or extract the source ZIP to a writable directory.

Run from the source root containing package.json.

```sh
npm ci --ignore-scripts
npm run build
npm test
```

The locked dependencies install from the npm registry. The first build fetches the pinned MiniLM data archive from registry.npmjs.org if it isn't already in .cache/model.tgz. The source ZIP includes this archive. The build verifies SHA-256 checksums on the archive, model and tokenizer, copies the local ONNX WebAssembly assets, and generates embeddings for the example phrases. It then checks TypeScript and writes the UI to dist.

| Command | Purpose |
| --- | --- |
| npm run dev | Vite development server on loopback. The browser uses localStorage. |
| npm start | Build and run Electron. The first run downloads the matching runtime from GitHub. |
| npm run typecheck | Check TypeScript without emitting files. |
| npm test | Run domain, backup, vault and Ollama adapter tests. |
| npm run test:e2e | Run Playwright against the production build on port 4173, including automated accessibility checks. |
| npm run test:desktop | Test the built Electron UI, IPC, model, JSON export and data persistence with an isolated Linux desktop profile. |
| npm run package:win | Build and package the per-user Windows x64 installer. |
| npm run guide -- out/Mark-Zero-1.0.1-Setup-x64.exe | Generate the PDF with the installer digest and a clean screenshot in release. |
| python tools/bundle.py | Assemble the source and Windows ZIPs and verify the release file checksums after generating the guide. Requires Python 3 for this packaging step. |

Run **npm run build** before the browser, desktop or guide commands. Install Chromium for tests with **npx playwright install chromium**, or set CHROMIUM_PATH to an installed Chromium browser. Stop any existing preview on port 4173 before running the browser suite. The desktop test uses an existing display or Xvfb on Linux. MARK_ELECTRON can point to a matching Electron executable. A desktop development run uses your normal Mark Zero profile, so keep a backup.

To include live local chat in the Linux desktop test, start a trusted Ollama server on 127.0.0.1 port 11434. Set MARK_OLLAMA_MODEL to the exact local name from `ollama list` before running `npm run test:desktop`. The test sends a sample question, verifies the response in May and switches back to the offline planner to check a reminder draft. Leave the variable unset for the standard offline run.

### Windows packaging

The reference build used Debian 13, Node 24, Electron 45.8.2 and NSIS 3.11. On Windows, add the NSIS folder to PATH or set MAKENSIS to the full path of makensis.exe. On Linux, make sure unzip and makensis are on PATH. The packaging script checks the Windows runtime ZIP against the digest in the pinned Electron npm package. It can use a cached official ZIP via MARK_ELECTRON_ZIP. If this is unset, it downloads the runtime from the corresponding GitHub Electron release. Do not disable verification to work around a download error.

The script creates a fresh staging directory under out, embeds the generated UI and desktop bridge as resources/app.asar, sets the app icon and metadata, configures Electron fuses, includes the licenses and guide, and invokes NSIS. The result is **out/Mark-Zero-1.0.1-Setup-x64.exe**. Signing requires a separate publisher certificate and is outside this build. Recompute the SHA-256 digest after any signing step. Do not distribute the internal staging folder in place of the installer.

## Data and privacy

The desktop renderer is sandboxed and context isolated. A custom local protocol serves the UI and bundled model. Files are saved through a limited preload bridge. On Windows, Electron safeStorage uses Windows account protection. Browser development storage and non-Windows development profiles are unencrypted. Backups may contain very sensitive information.

A protected .mzero backup uses Web Crypto AES-256-GCM with an independent random salt and IV and a PBKDF2-HMAC-SHA256 derived key. A plain .json export is readable. Imports are validated before replacement. Keep independent backups. The workspace has a 20 MB JSON limit. The app does not support simultaneous editing across multiple browser tabs, automatic synchronization or background reminders while closed.

## Source layout

- src/model.ts and src/dates.ts contain validation, calendar arithmetic and summaries.
- src/may contains the local encoder, inference worker, examples, routing, and action drafts.
- src/App.tsx and the other React modules implement the views, dialogs and keyboard controls.
- desktop contains the Electron window, vault, preload bridge and optional Ollama adapter.
- tools contains model preparation, Windows packaging and PDF rendering.
- tests contains the automated suites. See [release verification](docs/VERIFICATION.md).

## License and credits

Copyright © 2026 Sahil Nehete. [MIT License](LICENSE). **Build with AI by Sahil**.

The MiniLM data is licensed under Apache 2.0 and distributed with its [notice](licenses/model-notice.txt). The Windows distribution includes the Electron, Chromium, ONNX Runtime, React, DM Sans, Lucide, Zod and other applicable notices. The landscape was generated for Mark Zero. The app mark is in public/mark.svg.
