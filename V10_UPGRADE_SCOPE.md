# OMNILIFE V10 Comprehensive Upgrade

Release boundary: **10.0.0 only**. Do not create V11 or change the package version.

## Architecture constraints
- GitHub Pages hosts static application assets only.
- Personal records, reflections, preferences, AI audit events and API configuration remain in the browser's IndexedDB.
- No cloud sync, server-side database, account login, analytics tracker or API key embedded in source.
- Gemini calls occur only after an explicit user action and the relevant approval.
- Sensitive or destructive actions require explicit approval. The current AI layer is advisory and does not execute trades, payments or destructive record changes.
- Preserve existing record IDs and backup compatibility. Avoid destructive migrations; make a backup before any future schema migration.
- Core screens must remain usable offline. AI analysis requires internet access.

## Implemented in this V10 upgrade branch
- Adaptive text-based life reflection on app opening: morning prompt on the first opening of the day; evening prompt during the user's 3:00–4:59 AM wind-down window, associated with the previous day.
- Reflection questions adapt to local tasks, due work, calendar events, meal logs, time journal entries, fitness goal and prior reflection answers. Responses are stored locally.
- Food Intelligence Studio: photo analysis, dish context naming, editable food names, quantity/serving adjustment, reanalysis with corrections, food search without a photo, separate macro/micronutrient panels, calories recalculated from 4/4/9 macro factors, and explicit meal logging.
- Per-analysis consent before sending the selected image or food query to Gemini. Existing locally saved Gemini key is reused.
- Cross-segment Command Centre observations across finance, productivity, nutrition and fitness. Optional Gemini analysis sends aggregate metrics only after explicit approval; generated insights and an audit entry are stored locally.
- Persisted AI preference: autonomous mode with approval for sensitive actions.
- Investment account type and brokerage cash classification, investment account association on investment records, realised P&L field and expanded income/expense categories.
- Service worker cache revision for this application shell.

## Existing capabilities retained
- Finance accounts, transaction types, transfers, budgets, loans, investment valuation and net-worth summary.
- Nutrition diary, saved foods, supplements, body measurements, BMI/body-fat estimates and weight goals.
- Tasks, calendar, hourly journal, habits, templates, smart inbox, daily and weekly reviews, Idea Vault, insights, local backups and restore.
- Version remains 10.0.0.

## Remaining V10 backlog before comprehensive sign-off
1. Full investment ledger: buys, sells, units/cost basis, realised and unrealised P&L reconciliation, dividends, fees, portfolio allocation and manual price updates. Never imply live market data without a connected source.
2. Dedicated fitness workspace: workout plans/logs, running and walking sessions, personal records, recovery and trends. Wearable integration is optional and must not be required for local use.
3. Unified goal execution: long-range goals, milestones, linked tasks, dependencies, deadline risk and progress history.
4. Time intelligence: planned-versus-actual analysis, time allocation heatmaps, focus and distraction trends.
5. Knowledge Vault: notes, resources, PDFs, bookmarks, tags, topic links and local search.
6. Local automation rules: scheduled/app-open routines, event triggers, previews, action permissions, audit history and undo where safe. Browser background scheduling is best-effort only.
7. Command Centre expansion: richer daily/weekly/monthly reports and connected insights across all modules.
8. Privacy and resilience: optional app lock, improved local backup verification, restore preview, export/import merge testing, AI usage tracking and clear data-sharing controls.

## Deployment acceptance
- TypeScript typecheck passes.
- All unit/regression tests pass.
- Production build succeeds using the relative GitHub Pages base path.
- Service-worker cache is incremented for changed application assets.
- Deploy only after the branch is verified; merge to main only after CI succeeds.
