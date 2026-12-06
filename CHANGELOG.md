## 50.0.0 — OMNILIFE commercial completion milestone
- Consolidated NutritionPlus from seven overlapping tabs to five focused workspaces: Food, Library, Supplements, Activity and Progress. Removed its duplicate scanner surface; the separate Food Intelligence Studio remains the single AI analysis workflow.
- Added a searchable personal food library with pinned items, serving details, nutrient/micronutrient metadata, source/confidence notes, nutrition editing and one-tap repeat logging.
- Manual snack capture now saves a reusable pinned food and a diary entry together. Reviewed AI search/photo foods can be saved to the library; logging a reviewed meal also promotes its foods for reuse.
- Corrected nutrition energy handling: explicit product/food label calories win; otherwise available protein/carbohydrate/fat values estimate kcal using 4/4/9. Missing energy remains unknown instead of becoming a false zero. Sugar is not added a second time to total carbohydrates.
- Supplement definitions now capture label calories and per-dose macros. A logged supplement contributes to food totals only when label energy or enough macro data is known; protein-containing powders are no longer forcibly marked zero-calorie.
- Routed OMNI's approved supplement logging through the same nutrition energy calculation and diary accounting as the Nutrition workspace.
- Fixed AI food search quantity scaling for grams/millilitres and stores the correct reusable 100 g/100 ml serving basis.
- Replaced inline workspace sorting with deterministic shared comparators; missing dates remain last in both date directions and stable tie-breaks prevent records jumping unpredictably.
- Aligned Home's cross-life task insights with canonical task summaries so daily allocations and recurrence templates do not inflate obligation counts.
- Added focused regression coverage for nutrition energy, unknown values, serving scaling and stable sorting. Existing local IndexedDB stores remain unchanged; no schema migration.
- Added the ten-pass commercial audit and documented realistic future gaps: verified external food databases, barcode capture, encrypted local vault, external calendar sync, background notification guarantees and bank feeds.
- Bumped app version to 50.0.0 and service-worker cache to v66.

## 49.0.0 — Multi-day task planning and daily execution
- Added optional inclusive plan start/end dates, daily effort and daily start time to task records; due dates remain independent deadlines.
- Multi-day plans generate one independently editable allocation per date, with daily status and actual minutes.
- Editing a plan is idempotent: existing allocations retain IDs, completion state and logged time; newly covered dates are added and removed dates are archived rather than deleted.
- Added a Tasks workspace panel with per-day status controls, actual-minute tracking, progress summaries and archived-day review.
- Archived allocations are excluded from active workload metrics and calendar views while remaining stored for recovery.
- Added regression tests for date validation, inclusive generation, progress preservation, reactivation and safe archiving. No IndexedDB schema migration.
- Updated app version to 49.0.0 and service-worker cache to v65.

## 48.0.0 — Global data organizer and legacy workspace controls
- Added a persistent Arrange data action across every app section, plus contextual Arrange and sorting controls on record workspaces.
- Added global sorting by recent/oldest creation, record date, title, status and task priority without mutating stored data.
- Added a preview-first local Data Organizer that scans older and newer records, proposes conservative repairs and reports record counts by type.
- Repairs include whitespace normalization, known legacy task/event/transaction date fields, recognized legacy task statuses and unique exact account-name links. Unknown custom statuses and ambiguous links are preserved.
- Invalid and impossible dates are rejected; deadlines are never inferred from creation timestamps.
- Duplicate candidates are surfaced for manual review; no automatic deletion or merging occurs.
- Applying repairs creates a local pre-change snapshot and updates only records with approved patches. A rollback action restores the snapshot while preserving local credentials.
- Fixed planned-today accounting so completed daily allocations count as planned work without hiding the master task.
- Added regression tests for legacy repair safety, ambiguous links, duplicate review, date validation and record identity preservation.
- No IndexedDB schema migration. Updated the app version to 48.0.0 and service-worker cache to v64.

## 47.0.0 — Task data clarity and accurate completion accounting
- Separated reusable recurrence rules from task occurrences. The original dated task is the first occurrence and is counted once; each generated future date is a separate work item. An unanchored rule is not counted as a task.
- Rebuilt task summary metrics: Completed is an absolute count; Open includes unfinished and deferred instances; Upcoming shows future active instances; Overdue uses only an explicit Due date; and the completion rate excludes future-dated instances so the 90-day recurrence forecast does not dilute today's progress.
- Added a dedicated recurring schedules panel showing cadence, anchor date, generated instance count and the next unfinished occurrence. Paused schedules remain visible for reference but stop generating new occurrences.
- Clarified task editing and cards: Due date (deadline), Scheduled start/end, Estimated effort, Time spent, Steps, Checklist and Notes are separately labelled and surfaced. Form validation rejects negative effort/time and an end time earlier than the start.
- Recurring instances start as Not started, with checklist progress and actual time reset so work does not carry over from one date to another. Task Status and the independent Active/Paused Schedule state are separate; pausing stops new generation but preserves existing future instances. Recurrences can anchor from Scheduled start even when no deadline is set; relative due-date offsets and scheduled wall-clock times are preserved.
- Task search includes descriptions, steps and checklist text; legacy string checklist entries remain readable and editable.
- Clarified board sorting and overdue logic: deadlines take precedence for ordering, scheduled date is the fallback, and a past scheduled start alone is not an overdue deadline.
- No IndexedDB schema migration or record deletion. Existing task records, recurrence links, checklist progress and backups are preserved.
- Added regression coverage for recurring master classification, progress denominator, future occurrences, due-date semantics, status normalization and empty task sets.
- Updated app version to 47.0.0 and service-worker cache to v63.

## 46.1.0 — Task board date scopes and due-date ordering
- Changed Task Board's default date scope to Today so future recurring instances do not crowd today's workflow lanes.
- Today shows tasks whose scheduled start date is today; future-start tasks remain hidden until their scheduled day.
- Added Overdue, Upcoming and All dates scopes so future and past tasks remain accessible.
- Sorted task lists and every board status lane by due date, then scheduled start time, priority and title; undated tasks appear last.
- Kept task records and recurrence generation unchanged; this is a view/filter improvement only.
- Added tests for date scoping, future recurring tasks, start-date handling, overdue visibility and due-date sorting.
- Updated app version to 46.1.0 and service-worker cache to v62.

## 46.0.0 — Notes, reliable recurring schedules and live home time
- Added a dedicated Notes workspace with searchable standalone notes, a title, long-form content and tags; notes are available from the main navigation, More and Quick Capture.
- Added a proper note record kind to local IndexedDB validation and version-4 JSON backups. Existing IndexedDB stores are unchanged; no destructive database migration is required.
- Fixed recurring task generation: recurring tasks and events are populated automatically on app startup and after saving, for the next 90 days. Generation is idempotent and avoids duplicate occurrences.
- Added explicit weekly weekday selection. A Sunday master task now creates Sunday occurrences; scheduled start/end wall-clock times are preserved on every generated task.
- Added a Tasks control to refresh the next 90 days and visible recurrence/time details on task cards. Recurring transactions remain manually generated to avoid pre-booking future money movements.
- Added the live HH:mm:ss clock to the Home date panel while retaining the header clock.
- Added tests for Sunday recurrence windows, daily windows, scheduled-time rebasing and Notes persistence/backup restore.
- Updated app version to 46.0.0 and service-worker cache to v61.

## 45.0.0 — OMNI Anywhere and accessibility
- Added the global Alt + Shift + O keyboard shortcut to open OMNI from any workspace, with automatic focus on its message box.
- Added a visible desktop shortcut hint and an in-assistant skip link directly to the command field.
- Added saved, OMNI-scoped larger-text and high-contrast display modes.
- Upgraded conversation output to an accessible screen-reader log with polite announcements, explicit busy state and assertive error announcements.
- Added descriptive voice-control labels and pressed states for assistive technology.
- Increased the assistant command field touch target and preserved strong keyboard focus rings; reduced-motion system preferences are honoured inside OMNI.
- No IndexedDB schema migration.
- Updated app version to 45.0.0 and service-worker cache to v60.

## 44.0.0 — OMNI read-only agent tools
- Added Gemini function calling for bounded local record search across productivity, Finance, Nutrition and explicitly approved memories.
- Local lookup remains disabled by default and requires a separate per-request permission plus the existing one-message Gemini approval.
- Only the categories selected by the user are searchable; each lookup returns at most five field-whitelisted summaries and never exposes record IDs, account IDs, private notes, credentials or arbitrary settings.
- The only registered AI tool is read-only search. Gemini cannot create, edit, delete, transfer or pay; existing task proposals still require explicit review and approval.
- Added tests for category scoping, memory privacy, field redaction, tool validation and result limits.
- No IndexedDB schema migration.
- Updated app version to 44.0.0 and service-worker cache to v59.

## 43.0.0 — Adaptive OMNI intelligence core
- Added a capability catalogue that ranks relevant OMNI workflows and supplies runnable examples instead of a generic unsupported-action message.
- Reworked Gemini's system prompt around grounded reasoning, relative-date handling, transparent uncertainty, privacy boundaries and explicit action limits.
- Added opt-in recent-conversation context (last eight messages), separately controlled from the existing local-data categories and included only after request approval.
- Added robust parsing for fenced or plain-text Gemini responses and regression tests for capability ranking, prompt grounding and response recovery.
- No IndexedDB schema migration; all personal records and API credentials remain local.
- Updated app version to 43.0.0 and service-worker cache to v58.

## 42.2.1 — Banana reference logging and UPI bank parsing
- Makes `I ate 1 banana` work even with an empty personal food catalogue, using a clearly labelled USDA FoodData Central medium-banana reference (118 g, FDC 173944).
- On the user's explicit food statement, the shared `nutrition.food.log` action verifies the live serving and macros, stores the reference food in the local catalogue, writes the matching Nutrition diary entry and action audit atomically, and returns an undo token. The five-minute undo removes only the diary entry, not the catalogue food.
- Uses the canonical food reference ID for idempotency so repeating the same sentence within the one-minute duplicate window is suppressed even after the reference item has been added to the catalogue.
- Parses `I spent 10rs on food from UPI Indus Bank` by separating UPI as payment method from the source bank account. Matches a unique saved Indus/IndusInd account, requests disambiguation when multiple saved accounts match, and stores UPI with the confirmed transaction.
- Keeps financial writes review-and-confirm; the food log is an immediate, local, reversible action with five-minute undo.
- Added regression coverage for empty-catalogue banana logging, linked catalogue/diary/audit records, repeat suppression, the exact UPI expense phrasing and payment-method persistence. No IndexedDB schema migration.
- Updated app version to 42.2.1 and service-worker cache to v57.

## 42.2.0 — Immediate verified food logging with undo
- Natural-language food statements with a unique local catalogue match, one verified countable serving basis and complete nutrition values now save immediately to Nutrition; no second approval tap is required for this reversible add.
- Ambiguous matches, missing foods, plural statements without quantity, non-countable servings and incomplete nutrient values continue to ask or stop without writing.
- Routes food writes through shared OMNI action `nutrition.food.log` with live catalogue revalidation, integer/local data validation, a 60-second duplicate guard, atomic food-entry plus audit persistence, and read-back verification.
- Shows the saved food, quantity and nutrition summary with a five-minute undo action. Undo is separately explicit, only applies to recent OMNI-created food entries, and leaves the saved food catalogue unchanged.
- Added action tests for immediate save without explicit confirmation, duplicate suppression, live catalogue changes, undo and rejection of arbitrary/manual records. No IndexedDB schema migration.
- Updated app version to 42.2.0 and service-worker cache to v56. Physical Android QA remains separate.

## 42.1.0 — Action history and editable local memories
- Added a read-only OMNI action-history panel covering finance transactions, budgets, loans, nutrition/training, journal, tasks and preference changes with timestamps, source commands and record references where available.
- Added direct navigation from relevant audit entries to the owning workspace; opening a workspace never replays an action.
- Expanded local OMNI memory management to list all saved memories and edit or delete individual items. Memory creation, updates and deletion now write local audit receipts.
- Kept Gemini context categories off by default and per-request only; the current disclosure/approval gate remains required for every Gemini send. No change to data-sharing defaults.
- No IndexedDB schema migration. Updated app version to 42.1.0 and service-worker cache to v55.
- Full Android device QA remains separate from GitHub CI.

## 42.0.0 — User-approved local aliases
- Added proposal and explicit approval flow for Finance account and Nutrition food aliases; aliases resolve only to exact existing records in their own module.
- Finance uses exact saved account titles before approved aliases; Nutrition uses exact catalogue food titles before approved aliases and still validates countable serving and complete nutrition values.
- Missing, stale, inactive, ambiguous or conflicting targets do not resolve. OMNI never creates an alias from an unapproved suggestion or silently repoints an existing alias.
- Added a local Approved aliases manager with remove confirmation and an action-audit receipt; removing an alias never deletes or edits the underlying account or food.
- Alias mappings remain in IndexedDB on this device, are not sent to Gemini and do not require a schema migration.
- Added parser, resolver and action-registry tests for exact targets, module separation, ambiguity, confirmation, stale-target handling, duplicate mappings and alias-based search/capture.
- Updated app version to 42.0.0 and service-worker cache to v54. Physical Android acceptance testing remains a separate device check.

## 41.2.0 — Explicit loan and liability capture
- Added deterministic natural-language loan capture for original principal, current outstanding principal, annual interest rate and EMI, including INR lakh/crore amounts.
- Captures a loan type/name and lender only when stated; defaults unstated payment frequency to Monthly and displays that default in the review.
- Requires all four financial terms, rejects outstanding principal above original principal and rejects rates outside 0–100%. No amortisation schedule or missing amount is invented.
- Routes loan creation through shared OMNI action `finance.loan.create` with explicit confirmation, validation, five-minute idempotency, atomic loan-plus-audit persistence and read-back verification.
- Clearly labels the result as a local liability record only; it does not apply for credit, contact lenders, disburse funds or make repayments. No IndexedDB schema migration.
- Added parser and registry integration tests for lakh amounts, commas, named loan types, missing terms, invalid balance/rate, explicit approval and duplicate execution.
- Updated app version to 41.2.0 and service-worker cache to v53.

## 41.1.0 — Natural-language budget capture
- Added deterministic budget parsing for category, monthly rupee limit and month, including named months and ISO year-month values.
- Defaults an unstated month to the current local month and shows that default clearly in the proposal.
- Requires a recognized category and explicit positive amount; rejects malformed months and existing category/month budgets instead of silently overwriting or duplicating them.
- Routes budget creation through shared OMNI action `finance.budget.create` with explicit confirmation, positive amount/paise validation, atomic budget-plus-audit writes, idempotency and read-back verification.
- Budget actions update only the local tracking ledger; they do not move, reserve or spend money. No IndexedDB schema migration.
- Added parser and registry integration tests for named/default months, missing amount/category, invalid month, existing budget, confirmation and audit persistence.
- Updated app version to 41.1.0 and service-worker cache to v52.

## 41.0.0 — Account-aware OMNI Finance foundation
- Added deterministic natural-language parsing for local income, expense and internal-transfer proposals using existing saved account records only.
- Captures a concise transaction description, amount in integer paise, category, local date, and exact saved account IDs; recognizes selected categories and supports local “yesterday”/ISO dates.
- Requires an explicit amount and saved account matches; shortened shared account names produce choices, while missing/ambiguous values request clarification. Invalid calendar dates are rejected.
- Routes every financial write through the shared `OmniActionRegistry` action `finance.transaction.create` with explicit confirmation, field validation, live account-name checks, and a no-write-until-confirmed policy.
- Creates the transaction and local action audit atomically, performs a five-minute idempotency check, and verifies both records before reporting success. Internal transfers update only the OMNILIFE ledger, never a real bank account.
- Added local read-only finance summaries for monthly income/expenses, cash flow, estimated net worth, account balances, outstanding loans, EMI totals and current-month budgets.
- Added parser and registry integration tests for income, expenses, transfers, missing/ambiguous accounts, malformed dates, explicit confirmation, stale accounts, duplicates and verified audit writes. No IndexedDB schema migration.
- Updated app version to 41.0.0 and service-worker cache to v51.

## 40.1.0 — Natural-language singular food capture hotfix
- Fixed the OMNI food-command dispatcher so ordinary statements such as “I ate banana” reach the Nutrition capture workflow instead of falling through to generic conversation.
- Treats a singular food phrase (including “a banana”) as one saved catalogue serving only when the catalogue confirms a countable serving.
- Asks for a quantity when an unquantified plural is supplied; preserves ambiguity and serving-basis safeguards.
- Verifies a single countable catalogue serving (not gram/cup or multi-piece bases), rejects incomplete nutrition values, and prevents non-food “I had …” phrases from being incorrectly classified as missing foods.
- Saves the nutrition record and audit receipt in one IndexedDB transaction, then reads both back before reporting success. Duplicate checks run inside the transaction.
- Keeps the review-before-save and source sentence behaviour.
- Added regression tests for singular/article/plural phrasing, countable-serving units, unit mismatch, incomplete values, and plural-food normalization. No IndexedDB schema migration.
- Updated app version to 40.1.0 and service-worker cache to v50.

## 40.0.0 — OMNI food catalogue capture
- Added natural-language food logging for explicit quantity statements such as “I ate 2 bananas”.
- Resolves foods only against the local saved food catalogue and scales stored nutrition values.
- Refuses to guess when no match exists, multiple matches exist, or serving basis cannot be safely interpreted as a countable serving.
- Presents a preview and requires approval before writing a foodEntry; preserves the source sentence and adds a local action audit.
- Adds recent duplicate protection and regression tests. No IndexedDB schema migration.
- Updated service-worker cache to v47.

## 39.0.0 — OMNI journal capture
- Added deterministic natural-language journal capture for common activity statements with explicit minute/hour durations.
- Captures original sentence, date, category and duration, then presents a review-before-save proposal.
- Does not fabricate start/end times or infer an exact schedule from a duration-only sentence.
- Approved entries are saved to Hourly Journal and receive a local action-audit record.
- Added tests for study, work and duration validation; no IndexedDB schema migration.
- Updated service-worker cache to v46.

## 38.0.0 — Deterministic task intent parsing
- Replaced the limited task title/date/time extraction with a deterministic parser for task names, Low/Medium/High/Urgent priority, ISO and natural-language dates, 12-hour start times and durations.
- Supports explicit ordinal dates such as “7th Dec 2026” and morning time phrasing such as “starting at morning 5 am”.
- Keeps the existing review-before-save task proposal and schedule-conflict gate; task writes remain user-approved.
- Added parser regression tests for the requested Book list example, date/time formats, defaults, empty input and durations.
- No IndexedDB schema migration; updated service-worker cache to v45.

## 37.0.0 — Whole-app guide and local record search
- Added a page-aware OMNI help catalogue grounded in existing workspaces.
- Added cross-module local record search; generic search excludes settings and credential-bearing records.
- Search results identify record type/date and route a unique match to its owning workspace.
- Help and local search work without Gemini; no IndexedDB schema migration.
- Updated service-worker cache to v44.

## 36.0.0 — OMNI foundation and live clock
- Renamed visible assistant navigation and presentation to OMNI while retaining legacy page IDs, IndexedDB setting keys, message records and audit identifiers for backwards compatibility.
- Added an isolated live local clock with seconds to the application header; one-second updates are contained in a dedicated component rather than the dashboard tree.
- Added a typed, policy-aware action registry foundation with required-field validation, confirmation levels, idempotency metadata and explicit handler registration.
- Updated product metadata and service-worker cache to v43.
- No IndexedDB schema migration; existing local records and Gemini settings remain in place.
- Cosmic source artwork integration is deferred until the supplied image can be added as a verified repository asset; no substitute is presented as the user's canonical logo.

## 35.1.0 — Commercial trust and feedback foundations
- Added a user-facing privacy policy covering IndexedDB storage, backups, optional Gemini processing, browser speech recognition, notifications and data deletion.
- Added an in-app feedback capture flow that stores feedback locally and clearly states that it is not automatically transmitted.
- Added a direct issue-tracker link for users who choose to share a report, plus a privacy-policy link in Settings.
- No telemetry or analytics were introduced; a remote analytics service is intentionally deferred until a consented backend exists.
- No IndexedDB schema migration.
- Updated service-worker cache to v42.

## 35.0.0 — First-run onboarding and privacy tour
- Added a three-step first-run guide covering the product model, local data storage, backups, optional AI, voice permissions and estimate limitations.
- Onboarding appears only for a genuinely fresh installation; existing users and existing records/preferences are not interrupted.
- Added skip and replay controls; completion state is stored locally and can be updated without duplicate markers.
- No IndexedDB schema migration; onboarding uses the existing settings record store.
- Added regression tests for first-run detection and returning-user protection.
- Updated service-worker cache to v41.

## 34.0.0 — Mobile interaction and motion refinement
- Improved keyboard focus visibility and touch ergonomics for primary actions, navigation, record controls and form fields.
- Added coarse-pointer and hoverless-device interaction fallbacks so 3D hover effects do not interfere with touch use.
- Added Android safe-area spacing for floating actions, quick capture and notifications.
- Shortened workspace entrance motion and reduced stagger delays to improve perceived responsiveness.
- Preserved reduced-motion preference and system-level reduced-motion behaviour.
- No data or IndexedDB schema changes.
- Updated service-worker cache to v40.

## 33.0.0 — Calendar-aware life orchestration
- Extended JARVIS tomorrow queries and planning context to include recurring tasks, calendar events and overdue commitments.
- Added a shared schedule-conflict engine that checks proposed tasks against saved timed tasks and calendar events, including datetime-local task blocks and recurring commitments.
- Added deterministic regression tests for event overlap, saved-task overlap, draft overlap, completed items and adjacent blocks.
- Corrected quiet-window evaluation for schedules that cross midnight.
- Updated JARVIS AI setup guidance to point to central Settings.
- No IndexedDB schema migration; planning and schedule analysis are read-only until the user approves a proposal.
- Updated service-worker cache to v39.

## 32.0.0 — Central AI provider settings
- Moved Gemini key and model configuration into one global Settings section shared by JARVIS and Food Intelligence.
- Removed duplicate credential entry and persistence logic from the nutrition workspace.
- Added clear local-storage, privacy, key restriction and usage-quota guidance.
- Kept AI optional; local records, manual nutrition logging and non-AI JARVIS commands remain usable without a key.
- No IndexedDB schema migration; existing Gemini configuration is reused in place.
- Updated service-worker cache to v38.

## 31.0.0 — Commercial data-safety hardening
- Excluded credential-bearing settings from manual JSON exports and scheduled local snapshots.
- Preserved locally configured credentials during explicit backup replacement; imported backup credentials are ignored.
- Added regression coverage for secret exclusion, local-key preservation and backup restore behaviour.
- Clarified export scope in Settings and corrected the displayed application version.
- No IndexedDB schema migration; existing user records and local credentials are preserved.
- Updated service-worker cache to v37.

# Changelog

## 30.0.0 — Unified JARVIS Life & Recovery briefing
- Expanded the daily JARVIS briefing to combine productivity, nutrition, hydration, supplement compliance, training history and modelled recovery/readiness.
- Added voice command “daily briefing” / “brief me” to speak the integrated summary.
- Added direct navigation from the briefing to Nutrition & Recovery.
- Added timestamped supplement dose events, including repeated doses per day, dose amount/unit and local time-of-day.
- Updated supplement compliance, streaks, stack logging and recovery cross-links to recognize both legacy daily logs and new dose events.
- Added duplicate-tap protection for rapid repeat logging; no automatic dose recommendations.
- No IndexedDB schema migration; legacy supplement logs remain readable.
- Updated app version to 30.0.0 and service-worker cache to v36.

## 29.0.0 — Training analytics & progression intelligence
- Added 28-day session count, training days, resistance volume, muscle-group exposure and seven-day volume comparison.
- Added exercise-specific progression summaries and deterministic tests.
- Analytics are descriptive, not injury predictions.
- No schema migration; updated service-worker cache to v35.

## 28.0.0 — Workout templates & progression assistant
- Added built-in and custom workout templates with review-before-log, transactional multi-exercise sessions and audit receipts.
- Added advisory progression hints without automatic load changes.
- No schema migration; updated service-worker cache to v34.

## 27.0.0 — Hydration & co-factor planner
- Added local hydration tracker, configurable target, water quick-add and opt-in app-open reminder times.
- Added contextual supplement co-factor guidance.
- No schema migration; updated service-worker cache to v33.

## 26.0.0 — JARVIS health & training voice workflows
- Added approval-gated voice/text supplement and workout logging.
- Added local recovery/readiness and supplement-log queries.
- No schema migration; updated service-worker cache to v32.

## 25.0.0 — Recovery journal & seven-day trend
- Added local sleep, sleep-quality, soreness and energy check-ins.
- Added seven-day readiness/stress trend from daily local logs.
- Missing values remain unknown; no sensor data is fabricated.
- No schema migration; updated service-worker cache to v31.

## 24.0.0 — Destruction vs. Construction recovery model
- Added transparent training-load heuristics, muscle-group estimates, MPS context window and nutrition/supplement cross-links.
- Added pathway explanations and deterministic model tests.
- No biomarkers are measured; outputs are labelled estimates.
- No schema migration; updated service-worker cache to v30.

## 23.0.0 — Exercise & training log
- Added structured resistance, cardio, endurance, mobility, sport and recovery session logging.
- Captures muscle groups, sets, reps, load, RPE, duration, optional heart rate, intensity and notes.
- No schema migration; updated service-worker cache to v29.

## 22.0.0 — Zero-calorie supplement & micronutrient engine
- Added zero-calorie-safe supplement logging, presets, reusable stacks, compliance streaks and educational utilization insights.
- Supplement records stay out of food calorie/macro totals.
- No schema migration; updated service-worker cache to v28.

## 21.0.0 — Voice-controlled app navigation
- Added voice/text navigation across existing OMNILIFE workspaces and quick navigation shortcuts.
- Navigation is read-only and preserves mutation approval gates.
- No schema migration; updated service-worker cache to v27.

## 20.0.0 — Time-block planning and conflict detection
- Added natural-language time and duration extraction, editable schedule proposals and overlap detection.
- Approval is blocked until schedule conflicts are resolved.
- Approved tasks retain optional time and duration fields.
- No schema migration; updated service-worker cache to v26.

## 19.0.0 — Accountability control centre
- Added configurable random check-in cadence, daily task/habit cap, pause/resume and random selection across eligible tasks and habits.
- Updated service-worker cache to v25.

## 18.0.0 — Hands-free JARVIS voice sessions
- Added bounded five-minute voice sessions and two-step spoken tomorrow planning.
- No always-on wake word; updated service-worker cache to v24.

## 17.0.0 — Proactive JARVIS notifications
- Added opt-in browser notifications for active-app background check-ins and notification click routing.
- No server push or closed-app guarantee; updated service-worker cache to v23.

## 16.0.0 — Context-aware JARVIS specialists
- Added specialist modes and explicitly approved aggregate context for productivity, finance, nutrition and local memories.
- Context off by default; previews and consent reset on payload changes.
- Updated service-worker cache to v22.

## 15.0.0 — Voice profiles and command chaining
- Added local speech language, device voice selection, adjustable reply speed and chained task proposals.
- Updated service-worker cache to v21.

## 14.0.0 — Local memory and daily intelligence
- Added user-approved local memories, keyword search, deletion and daily briefing.
- Added optional per-request memory context for Gemini.
- Updated service-worker cache to v20.

## 13.0.0 — Approval-gated JARVIS actions
- Added validated task proposals, explicit approval, local action receipts and safe undo.
- Updated service-worker cache to v19.

## 12.0.0 — Conversational JARVIS and evening planning
- Added consent-gated Gemini chat, local conversation history and evening tomorrow planning.
- Updated service-worker cache to v18.

## 11.0.0 — JARVIS Command Centre
- Added push-to-talk, speech playback, text fallback and proactive task/habit check-ins.

## 10.0.0 — Weekly Review
- Added weekly rollups and reflections.
