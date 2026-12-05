# OMNILIFE — Personal Command Center

OMNILIFE is an Android-first, local-first Progressive Web App. GitHub Pages hosts the static application; personal records are stored in IndexedDB in the browser on the device.

## Navigation

The mobile workspace has six primary destinations: **Home, Finance, Plan, Tasks, Nutrition and More**. The More workspace contains the Idea Vault, Hourly Journal, Insights and Settings, keeping the main navigation short while retaining the specialist modules.

## Included features

- **Home:** net worth estimate, current-month spending, task progress, today's priorities and schedule, nutrition snapshot, ideas to process and recent activity.
- **Finance:** accounts, income, expenses, account-to-account transfers, transfer fees, manual investment valuations, loans/liabilities, savings goals, budgets, account balances, reconciliation comparison, CSV export and recurring record generation.
- **Finance integrity:** transfer principal moves between accounts and is not treated as income or spending; transfer fees are treated as expenses. Account references use stable IDs for new records, with cautious support for older account-name references. Amounts are converted to integer paise for calculations.
- **Plan:** year, month, week, day and hourly views. Multi-day events and scheduled task ranges appear on the dates they cover. Recurring templates can be generated with duplicate protection.
- **Tasks:** due dates, scheduled times, status, priority, estimated/actual minutes, subtasks, checklists, task completion/reopening, filters, overdue counts and completion progress excluding cancelled tasks.
- **Idea Vault:** capture, search, categorize, prioritize, archive and convert an idea into a linked task. Converted ideas are protected from duplicate conversion.
- **Nutrition:** custom food library, manual food diary, calories/macros/fiber/sugar, water entries in glasses/ml/litres, daily targets and progress. Saved foods can be logged from their record card. Nutrition data is not fetched or invented.
- **Hourly Journal:** separate planned and actual intervals, ratings, categories, daily reflections, interval overlap handling and planned-versus-actual duration summaries.
- **Insights:** current-month category spending, six-month income/expense trends, savings rate, task completion, journal counts and nutrition trends. Values use only records entered locally.
- **Settings:** nutrition targets, validated JSON backup export/import, merge or replace, transaction CSV export and local privacy information.
- **PWA:** app manifest, icons, service worker, cache versioning, offline app shell and GitHub Actions deployment.

## Run locally

1. Install Node.js 20 or newer.
2. Extract the project.
3. In the project folder, run `npm install`.
4. Run `npm test` for regression tests.
5. Run `npm run build` for the TypeScript and production build.
6. Run `npm run dev` to start the local development server.

## Publish using GitHub Pages

The repository includes GitHub Actions workflows for regression checks and build/deploy. Keep the repository name and app URL aligned. Configure **Settings → Pages → Build and deployment → Source: GitHub Actions**. The deployment workflow runs tests, runs the Vite production build, then publishes `dist/`.

For this repository, the published URL is:

`https://saisharmac.github.io/OMNILIFE/`

## Install on Android

1. Open the site in Chrome while online.
2. Wait for the application to load.
3. Open Chrome's three-dot menu and choose **Install app** or **Add to Home screen**.
4. Launch OMNILIFE using the home-screen icon.
5. After the app shell and local assets are cached, core record-management features are designed to work offline.

## Privacy and data safety

- No login, backend, cloud sync, advertising SDK, analytics tracker or API key is required.
- Personal records are not uploaded to GitHub. GitHub hosts the static app files.
- IndexedDB is **not encrypted by default**.
- Clearing browser/site data, uninstalling the PWA or losing the device may erase local records. Export backups regularly and keep a private copy.
- A backup is needed to move records between devices or browsers.
- Never put passwords, PINs, OTPs, banking credentials or private backup JSON files in the public repository.

## Verification and known limits

The repository includes automated regression tests for money rounding, account transfers, legacy account references, budget usage, net worth, savings rate, task progress, multi-day events, scheduled/due tasks, month navigation, overnight time ranges, journal overlap/duration, nutrition water conversion, recurrence and backup validation. IndexedDB tests verify read/write, schema versioning and merge/replace behavior. A UI contract test checks that rendered buttons and editable form controls have handlers.

Automated build/test results verify code compilation and tested calculation contracts; they do **not** replace a full real-device Android usability pass or guarantee every sequence of interactions has been manually exercised. Further development can include loan amortization/payment histories, investment trade histories, full meal templates, deeper weekly/monthly reviews, more complete task-to-journal linkage and automated browser/device end-to-end tests. Investment valuations remain manual; there are no live prices.
