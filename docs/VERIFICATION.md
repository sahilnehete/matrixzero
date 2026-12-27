# Mark Zero 1.0.1 verification

Build with AI by Sahil

## Reference build

The reference build runs on Debian 13 x64 with Node 24.22.3, npm 11.19.1, Electron 45.8.2 and NSIS 3.11. It produces a 64-bit Windows installer. The MIT application license, runtime notices and model licenses travel with the installed program.

The source ZIP includes the lockfile and a pinned model archive. A clean build of the UI and desktop code from the ZIP matched the files inside the installer. The pinned model, tokenizer and Windows runtime archives were checked against expected digests. No keys or cloud accounts are required to run May offline.

## Automated coverage

- The TypeScript build and 18 unit tests cover local calendar boundaries, scheduled habits, repeat dates, spending totals, reminders, model tokenization, May drafts, planning gaps, backups and storage failures. The Ollama test uses simulated API responses.
- Ten browser tests exercise editing, undo, persistence, habits, custom areas, goals and linked steps, health, finances, relationships, reflection, both backup formats, focus timing, offline model inference, repeat plans, compact navigation and automated accessibility checks on the dashboard and task dialog.
- The Linux Electron smoke test exercises context isolation, a real in-app MiniLM response, a JSON export with a test file destination, and a restart with saved progress and cleared chat. The additional live test uses MARK_OLLAMA_MODEL to enable local chat, get a response and switch back to offline draft review.
- Run `node tests/package.mjs "path-to-the-win-folder" "out/Mark-Zero-1.0.1-Setup-x64.exe"` from the source root after building. This read-only check inspects the app executable's Windows architecture, metadata and Electron settings, verifies the application license and guide, and compares packaged desktop and UI files with the local build. It compares all ten sizes of the shortcut, executable and installer icons to the SVG source.

## Installation and local chat

### Version 1.0.1

The Windows x64 installer was tested under Wine 12.0-rc3 on Linux in an isolated Windows 10 profile. Version 1.0.0 had two completed tasks, one completed habit and a mood check-in. After the upgrade the workspace file matched the original byte for byte. The installed application files matched the staging directory and the uninstall entry reported 1.0.1. Both the desktop and Start menu shortcuts pointed to the new versioned icon.

The Finish button opened the upgraded app. Today showed the saved check-ins and completed tasks. May used the bundled MiniLM model to list just the two remaining tasks. The About dialog showed the new icon, version, license and branding. After saving a setting and closing the app, the desktop shortcut reopened the same workspace. Uninstall removed the program directory, shortcuts and registry entry and left the latest workspace file unchanged.

### Earlier checks

Version 1.0.0 was tested under Wine 12.0-rc3 on Linux in an isolated Windows 10 profile. The installer created both shortcuts and an uninstall entry for the current user. The installed files matched the build. An earlier launch in this environment reported a graphics process error that cleared after restarting Wine. The final 1.0.0 installer opened Mark Zero directly from Finish. The previous day's data survived reinstallation. May proposed new times for three overdue items and excluded the completed fourth item. Uninstall removed the program, shortcuts and entry while leaving the workspace file unchanged.

In 1.0.0 the Linux desktop app and the installed Windows app under Wine both found a local model and received a generated reply through Ollama 0.40.26 with cloud access disabled. The test used Qwen3 0.6B Q4_K_M on CPU. Ollama and its generative weights are separate from the Mark Zero download. Response speed and quality depend on the chosen model and PC.

## Checks to repeat on a native Windows PC

The build environment is Linux. Native Windows behavior, notification delivery, account protection, SmartScreen policy and integration with the Windows version of Ollama still require a Windows PC for full validation.

1. Verify the SHA-256 digest. Install under a standard account and launch from Start.
2. Create a task a few minutes ahead. Enable notifications in Settings, keep the app open and verify the Windows alert if the device permits it.
3. Check off a task and ask May to plan the day. Confirm the completed task is excluded. Restart and verify completion persists while chat is empty.
4. Export a protected backup to a private folder. Make a change, restore the file, and check that the previous record was restored.
5. If using Ollama, choose an installed local model and ask a general question. Switch back to May offline and create a reviewable task draft.
6. Close the app, uninstall through Windows Settings, then reinstall and verify the existing workspace opens.

A local checksum validates a file against a trusted copy of that checksum. It does not sign the installer. This build has no publisher signature.
