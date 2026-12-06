# OMNILIFE — Personal Command Center

**Release 50.0.0 — Commercial completion milestone.**

OMNILIFE is an Android-first, local-first Progressive Web App. GitHub Pages hosts the static application; personal records are stored in IndexedDB in the browser on the device.

## Navigation

The mobile workspace has six primary destinations: **Home, Finance, Plan, Tasks, Nutrition and More**. The More workspace contains the Idea Vault, Hourly Journal, Insights and Settings, keeping the main navigation short while retaining the specialist modules.

## Included features

- **Home:** net worth estimate, current-month spending, task progress, today's priorities and schedule, nutrition snapshot, ideas to process and recent activity.
- **Finance:** savings and investment accounts, income, expenses, account-to-account transfers, transfer fees, manual investment valuations, loans/liabilities, savings goals, budgets, account balances, reconciliation comparison, CSV export and recurring record generation.
- **Finance integrity:** transfer principal moves between accounts and is not treated as income or spending; transfer fees are treated as expenses. Account references use stable IDs for new records, with cautious support for older account-name references. Amounts are converted to integer paise for calculations.
- **Plan:** year, month, week, day and hourly views. Multi-day events and scheduled task ranges appear on the dates they cover. Recurring templates can be generated with duplicate protection.
- **Tasks:** due dates, scheduled times, status, priority, estimated/actual minutes, subtasks, checklists, task completion/reopening, filters, overdue counts and completion progress excluding cancelled tasks.
- **Idea Vault:** capture, search, categorize, prioritize, archive and convert an idea into a linked task. Converted ideas are protected from duplicate conversion.
- **Nutrition:** a five-workspace Food, Library, Supplements, Activity and Progress flow; searchable pinned food catalogue; repeat logging; macros, fiber/sugar, hydration, supplements, body measurements and goals. Food Intelligence Studio supports photo and food-name analysis with editable portions, nutrient details and save-to-library. Gemini calls require the user's local API key and per-analysis approval. Estimates are not laboratory values or medical measurements.
- **Life Reflection:** adaptive text-based morning and evening conversations, triggered on app opening (morning on the first opening of the day; evening during the user's 3–4 AM wind-down window). Prompts adapt to local tasks, calendar, meals, time journal and previous reflections. Answers are stored as local setting records; browser limitations mean this is an app-open trigger, not a guaranteed background alarm.
- **Cross-segment AI:** command-centre observations combine finance, productivity, nutrition and fitness aggregates. Optional Gemini analysis requires an explicit approval each time and sends aggregate figures only; names, notes, journal answers and individual transactions are excluded. Generated insight and an audit record are saved locally.
- **AI governance:** the user's selected default is autonomous mode with approval for sensitive actions. Current V10 AI functionality is insight generation and reflection support; it does not execute trades, payments, or destructive record changes.
- **Hourly Journal:** separate planned and actual intervals, ratings, categories, daily reflections, interval overlap handling and planned-versus-actual duration summaries.
- **Insights:** current-month category spending, six-month income/expense trends, savings rate, task completion, journal counts and nutrition trends. Values use only records entered locally.
- **Settings:** nutrition targets, validated JSON backup export/import, merge or replace, eight-snapshot local history with restore/delete, Sunday catch-up snapshots, transaction CSV export, compact layout and reduced-motion controls.
- **PWA:** installable Android-first app, scoped service worker, network-first page updates, cache-first hashed assets and offline app shell after the first successful online load.

## OMNILIFE 3.0 and mobile-app shell

- The six primary destinations live in a fixed bottom navigation bar on phones and a fixed navigation rail on larger screens. The navigation stays outside the screen scroll container; only the active screen scrolls.
- Android/browser Back closes an open editor, quick-capture sheet or search panel first, then returns through the in-app screen stack. Back on Home keeps OMNILIFE open instead of navigating away.
- The interface respects phone safe areas and has a restrained motion system with compact-layout and reduced-motion settings.

## OMNILIFE 3.0 additions

- Offline shell uses network-first navigation so new deployments are picked up when online, and cache-first same-origin assets for offline launches.
- Scheduled weekly snapshots are stored inside this browser while OMNILIFE is open and catch up on the next app launch if the scheduled time was missed. Browsers do not guarantee exact background execution while the app is closed.
- A local snapshot is not portable. Use **Backup now** or **Export JSON** to save a separate file in Downloads, then copy it to a private location.
- Deleting all local data clears both records and internal snapshots. Restoring a snapshot replaces records but retains the snapshot history.
- Loan payoff forecasts are estimates based on manually entered outstanding principal, annual interest and monthly EMI. They are not lender payoff quotes.
- Focus sessions are saved as Hourly Journal entries and continue to be timed across app reloads until stopped.

## OMNILIFE 4.0 mobile experience

- Rebuilt the app viewport as a fixed full-screen shell with a dedicated, momentum-scrolling content pane.
- Pinned the primary navigation above the Android gesture/navigation area; the tab bar no longer moves with page content.
- Added a native-style Back stack and a history guard so Back closes overlays and returns to prior app screens without accidentally leaving OMNILIFE from Home.
- Refined the visual system with layered midnight surfaces, cyan/violet accents, stronger hierarchy, touch feedback, safe-area spacing and reduced-motion support.

## OMNILIFE 5.0 command center

- Open the command palette with the search icon or **Ctrl/⌘ + K** on a keyboard.
- Navigate to any workspace, create common records, open Quick Capture, toggle the focus session, or create a backup from one searchable surface.
- Search local record titles, descriptions, notes, categories, dates and statuses. Selecting a record opens its owning workspace.
- Use **↑ / ↓** and **Enter** to operate the palette without a mouse. Android users can use the same searchable actions with touch.
- The palette reads the existing IndexedDB records and delegates writes to existing app functions. No database migration, cloud service or external API is introduced.

## OMNILIFE 5.1 task board

- Switch Tasks between the existing priority-sorted list and a six-lane workflow board.
- Board lanes show Inbox, Not started, In progress, Completed, Deferred and Cancelled tasks so no status is hidden.
- Move a task between lanes using the touch-friendly status control; opening a task still uses the existing editor.
- The board groups the current filtered task results and preserves task IDs, checklist details, dates, priority and existing IndexedDB records.

## OMNILIFE 6.0 daily review

- The Daily Review workspace provides a morning plan and an evening close-out for any selected date.
- Save the top three outcomes, a protected focus block and a distraction to avoid; finish with wins, lessons and tomorrow’s first action.
- Date-specific task and event counts are calculated from existing local records.
- Daily reviews are stored as existing local `setting` records. No new database table, migration or cloud service is introduced.
- Open Daily Review from **More** or the command palette.

## OMNILIFE 7.0 habit tracker

- Create daily habits and mark them complete for the selected date.
- View current streaks, seven-day completion history and consistency percentages.
- Archive habits without deleting their history.
- Habit definitions and check-ins use existing local `setting` records, so backups remain compatible and no new database store is required.
- Open Habit Tracker from **More** or the command palette.

## OMNILIFE 8.0 task templates

- Save repeatable task templates with a default title, description, priority, category, estimate and checklist.
- Launch a template as a fresh task for the selected due date. New checklist items start unchecked.
- Archive templates without affecting tasks already created from them.
- Templates are local `setting` records and launched work uses ordinary `task` records, preserving existing backups and task workflows.

## OMNILIFE 9.0 Smart Inbox

- Triage overdue open tasks, tasks waiting in Inbox, and unconverted ideas from one screen.
- Search the queue and filter between all items, tasks, or ideas.
- Open an item in the existing editor, complete a task, or convert an idea using the existing idea-to-task link flow.
- The inbox is a derived view of existing records; it creates no duplicate queue entries and adds no storage schema.

## Nutrition & Fitness workspace

The V50 ten-pass commercial audit is documented in `docs/V50-COMMERCIAL-AUDIT.md`.

- Quick-log coffee, tea, water and drinks; snack capture saves a reusable pinned food profile and a diary entry. Custom foods require label calories or at least one macro so energy can be calculated rather than silently recorded as zero.
- Search, pin, inspect, edit and re-log personal food-library items. Reviewed AI foods preserve serving basis, source, confidence, assumptions and available micronutrients. Multi-item AI analyses also create pinned meal blocks with linked ingredients for repeat logging.
- Supplement profiles capture label calories and per-dose protein/carbohydrate/fat. Label calories take priority; missing calories are estimated from available macros using 4/4/9 kcal per gram. Unknown values remain unknown, not zero. OMNI-approved supplement logging shares the same calculation.
- Scan a food photo using Gemini after adding an API key in the scanner. The key is saved in local IndexedDB; the selected photo is sent to Google's API only after the user taps Analyse. Review estimated food items, portions, macros and available micronutrients before saving. Estimates can be inaccurate for hidden ingredients, cooking oil and portion sizes.
- Save height, age, sex and optional waist/neck/hip measurements. BMI is calculated from height and weight; body-fat percentage uses circumference-based US Navy equations when measurements permit, otherwise a rough age/BMI equation. Both are estimates.
- Set a weight goal and target date, save dated measurements and follow progress locally.
- These additions use existing local setting and food-entry records; no new IndexedDB store or cloud database is introduced. The Gemini key remains in the browser's local database and is not encrypted by default.

## OMNILIFE 10.0 Weekly Review

- Review a Monday-to-Sunday summary for dated tasks, completion, events, journaled actual time and habit check-ins.
- Inspect daily task completion counts and a weekly task/habit pulse.
- Save a four-part reflection covering the biggest win, biggest challenge, lesson and next-week focus.
- Statistics are derived from current local records; the reflection is stored as an existing local setting record. No schema migration.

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

- No login, backend, cloud sync, advertising SDK or analytics tracker is required. Core features need no API key; the optional AI Food Scanner requires a Gemini API key configured locally in Nutrition.
- Personal records are not uploaded to GitHub. GitHub hosts the static app files.
- IndexedDB is **not encrypted by default**.
- Clearing browser/site data, uninstalling the PWA or losing the device may erase local records. Export backups regularly and keep a private copy.
- A backup is needed to move records between devices or browsers.
- Never put passwords, PINs, OTPs, banking credentials or private backup JSON files in the public repository.

## Verification and known limits

The repository includes automated regression tests for money rounding, account transfers, legacy account references, budget usage, net worth, savings rate, task progress, multi-day events, scheduled/due tasks, month navigation, overnight time ranges, journal overlap/duration, nutrition water conversion, recurrence and backup validation. IndexedDB tests verify read/write, schema versioning and merge/replace behavior. A UI contract test checks that rendered buttons and editable form controls have handlers.

Automated build/test results verify code compilation and tested calculation contracts; they do **not** replace a full real-device Android usability pass or guarantee every sequence of interactions has been manually exercised. The current suite verifies domain calculations, backup scheduling and validation, IndexedDB operations, interactive-control wiring and the TypeScript production build. A real Android Chrome/PWA offline launch and touch-flow pass should still be performed on the target phone after installation; CI cannot prove device-specific behavior. Investment valuations remain manual; there are no live prices.
