# Mark Zero 1.0.1 for Windows

Build with AI by Sahil

## What you need

- A Windows 10 or Windows 11 PC with a 64-bit Intel or AMD processor. Use an up-to-date Windows installation and allow 1 GB of free disk space.
- The file Mark-Zero-1.0.1-Setup-x64.exe. It includes the desktop runtime, May's offline model, fonts and artwork.
- No separate Node.js, Python, browser, cloud account, subscription or API key is needed. You can use the core app offline.

## Install

1. Download Mark-Zero-1.0.1-Setup-x64.exe and SHA256SUMS.txt from the release. If you received a ZIP archive, use Extract All first.
2. This release is unsigned. Windows may display an unknown publisher or SmartScreen warning. Check that you trust the source. In PowerShell, open the folder containing the file, then run this command.

       Get-FileHash .\Mark-Zero-1.0.1-Setup-x64.exe -Algorithm SHA256

   Compare all 64 characters of the hash with the installer line in SHA256SUMS.txt. Letter case does not matter. A match checks file integrity. It cannot establish publisher identity. Stop if the file is unexpected or the checksum differs. Keep Windows protection enabled. Follow your device policy if the file is blocked.

3. Close Mark Zero if it is already running. Double-click the installer, select Next, review the MIT license and select I Agree. Setup installs for your Windows account in %LOCALAPPDATA%\Programs\Mark Zero.
4. Leave Open Mark Zero selected and choose Finish. Later, launch Mark Zero from Start or the desktop.

## First five minutes

1. Open Settings. Set your name, choose the display currency and select a theme. Currency changes relabel amounts without converting them. Enable notifications only if you want task titles to appear on your screen.
2. Today includes four starter tasks and four habits. Edit them or choose Remove starter items at the bottom of Today. This removes the original starter records including edits and habit check-ins.
3. Choose New or press N to create a record. A repeating task or event creates separate copies including the first date. Pick the number of occurrences, up to 52. The Undo button immediately after creation reverses the whole batch.
4. Review tasks in Planner, track habits, and link tasks to goals. Update measurable goal progress separately. Use Life areas to organize work, study, health, relationships, finances, home, travel and more. Add custom areas as needed.
5. Use the mood faces for a quick check-in. Health records daily totals for sleep, water and movement. A blank or zero measurement is treated as unrecorded in averages. Finances is a manual ledger. People helps you remember when to get in touch and never sends messages.

Keep the app running for timed alerts and the focus timer. Alerts depend on Windows notification settings. Missed desktop notifications are not replayed. The bell shows scheduled items, overdue tasks and check-ins. Focus time is recorded only when the timer finishes while the app is open.

Use Ctrl+K to search, M to open May, ? for shortcuts, and Esc to close a dialog. Letter shortcuts work outside text fields.

## Ask May

May offline uses a bundled English MiniLM model for intent matching and related records, plus local planning and summary tools. Try these requests.

- Plan my day
- Remind me to call Dad tomorrow at 6 pm
- Set a goal to read 12 books
- I slept 7.5 hours yesterday
- I spent 19.95 on lunch
- How much did I spend on food this month?
- Find meditation
- Review my week

Check dates, titles and amounts before saving. May suggests free times between 8 AM and 9 PM for untimed items and overdue tasks. Review the proposed times before applying them. Search uses text across your records and semantic matching on a recent subset. May can misunderstand requests. Use the editor to correct details. Use qualified help for medical or financial decisions.

## Optional open-ended chat

For generative conversation, install Ollama from https://ollama.com/download/windows and check its current Windows and hardware requirements. With Ollama running, install a local model in PowerShell. An example is shown below.

    ollama pull qwen3:4b

This is an optional multi-GB download with separate terms. In Mark Zero, open Settings, select Find models and choose your installed model. In Ask May, switch modes below the message box. Select May offline for planner actions.

Use a trusted local Ollama service and a local model. Mark Zero only sends your current message and up to four recent exchanges for that model to 127.0.0.1 on port 11434, along with instructions for May. It does not attach your workspace. Content you type is shared with that service and subject to its settings. Mark Zero keeps chat in memory until you clear the chat or quit.

## Back up or move your data

- Settings > Protected backup saves an encrypted .mzero file. Choose a unique passphrase of 12 or more characters and keep it somewhere safe. A lost passphrase cannot be recovered.
- Settings > Export JSON creates a readable, unencrypted copy. Keep it private.
- To move to another PC or Windows account, install the app there and choose Settings > Restore backup. Select your .mzero or .json file and unlock it if asked. Review the record counts. Restoring replaces your workspace and settings. It also clears the chat and active timer. Export the current workspace first if you might need it.

Records are stored in %APPDATA%\Mark Zero\workspace.mz with Windows account protection. This does not stop someone using your signed-in session. The app does not sync your records to a cloud service. Keep separate backups, especially before changing Windows accounts or reinstalling Windows. The workspace limit is 20 MB of JSON data, excluding the bundled app and model.

## Troubleshooting and removal

- If the app is missing, search for Mark Zero in Start. If setup cannot update a file, quit the running copy before opening the installer again.
- If a workspace cannot open, close Mark Zero, check disk space and sign in to the original Windows account. Copy the entire %APPDATA%\Mark Zero folder to a safe private location. If you have a known good backup, rename the original folder to Mark Zero.previous, reopen Mark Zero and restore your backup. Preserve the original files while investigating.
- To uninstall, close Mark Zero. In Windows Settings > Apps choose Mark Zero and Uninstall. Personal data is retained for reinstallation. To clear records first, choose Settings > Erase all data inside Mark Zero. Manage separate backup files yourself.

Copyright (c) 2026 Sahil Nehete. The MIT license is in LICENSE.txt. Third-party notices are installed with the application.
