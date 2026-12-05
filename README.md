# OMNILIFE — Personal Command Center

OMNILIFE is an Android-first, local-first Progressive Web App (PWA). GitHub Pages hosts the application files; personal records are stored in IndexedDB in the browser on the device.

## What is included in this build

- **Command Center:** live summary of manually entered finances, today's tasks and events, nutrition totals, ideas and hourly journal records.
- **Finance:** accounts, income, expenses, account-to-account transfers (not counted as income/expense), optional transfer fees, investments with manual valuations, loans/liabilities, savings goals, budgets, account balance calculation and statement-balance reconciliation comparison.
- **Recurring records:** recurring transaction, task and event templates. Use **Generate due recurring** to create due occurrences. Generation is manual and duplicate-protected; it does not run in the background.
- **Calendar:** year, month, week, day and 24-hour agenda views. Tasks and events remain linked to their original records.
- **Tasks:** due dates, scheduled time, status, priority, estimate/actual minutes, recurrence, subtasks and checklists.
- **Idea Vault:** categories, tags, status and conversion into a linked task.
- **Nutrition:** saved foods, food diary, manual macros and water entries, daily target settings and totals. Nutrition values are never fetched or invented.
- **Hourly Journal:** planned and actual activity details, separate start/end times, status, category, focus/productivity ratings, interruptions, 24-hour view and daily reflection prompts.
- **Insights:** income/expense trends, category spending, task completion, journal totals and nutrition trends based on records entered.
- **Data management:** JSON backup and merge/replace restore, transaction CSV export, local privacy information and manual backup reminder.
- **PWA:** manifest, PNG app icons, service worker, offline shell caching and GitHub Actions deployment workflow.

## Run locally

1. Install Node.js 20 or newer.
2. Extract the ZIP.
3. Open a terminal in the `omnilife` folder.
4. Run `npm install`.
5. Run `npm run dev`.
6. Open the local URL printed by Vite.

To check the production build locally, run `npm run build`. The output is written to `dist/`.

## Publish using GitHub Pages

1. Create a GitHub repository named `omnilife` (Public is simplest for free GitHub Pages).
2. Upload the **contents** of this folder to the repository root. Include the hidden `.github` folder.
3. Commit to the `main` branch.
4. Open **Settings → Pages** and choose **GitHub Actions** as the build/deployment source.
5. Open **Actions** and wait for **Deploy OMNILIFE to GitHub Pages** to complete successfully.
6. Your site will be `https://YOUR-USERNAME.github.io/omnilife/`.

The workflow builds the site and deploys `dist/`. Vite uses relative asset paths, so the repository can be named differently if the project is renamed consistently.

## Install on Android

1. Open the GitHub Pages URL in Chrome while online.
2. Wait for the page to finish loading once.
3. Open Chrome's three-dot menu and select **Install app** or **Add to Home screen**.
4. Launch OMNILIFE from the new home-screen icon.
5. After the app shell and assets have been cached, core local features are designed to work offline.

## Privacy and data safety

- No login, backend, cloud sync, analytics tracker, advertising SDK or API key is required.
- The app does not send personal records to GitHub. GitHub hosts only the static application code.
- IndexedDB is **not encrypted by default**. Anyone with access to the browser profile/device may be able to access its records.
- Clearing browser/site data, uninstalling the app or losing the device can erase records. Export JSON backups regularly and keep copies somewhere private.
- Do not put personal backup files, passwords, PINs, OTPs or banking credentials in the GitHub repository.
- Data is browser/device-specific. Use backup export/import to move records to another device.

## Scope and verification status

This is an expanded functional v2 foundation, not a claim that every item in the full master specification has reached production-grade completion. The implemented flows are described above. Remaining deeper work includes a full double-entry accounting ledger and reconciliation workflow, robust automated recurrence scheduling, recurring task/event exception handling, loan repayment amortization and histories, investment transaction/valuation history, composed multi-food meal templates, full cross-module time-block linkage, comprehensive weekly/monthly review reports, automated browser/device offline tests and broader data migration tests.

The source files received a TypeScript/JSX syntax-transpilation check. A full `npm install` and production build could not be completed in this environment because the npm registry was unreachable. GitHub Actions will perform the dependency installation and build when you push the repository; check the Actions result before relying on the deployed app. Back up any important data before updates.
