# OMNILIFE V36+ — OMNI Unified Assistant & Cosmic Identity Roadmap

**Baseline:** V35.1.0  
**Baseline commit:** `0f29d968074dd6af32ab5003d8776b106fa71cf2`  
**Target product:** OMNILIFE local-first Android PWA  
**Assistant name:** OMNI (replace all user-facing JARVIS labels; retain compatibility with existing stored keys and internal identifiers until migrated safely)

## Product outcome

OMNI becomes the app-wide natural-language guide and action assistant. It must understand a user's sentence, identify the intended module and operation, retrieve relevant existing data, prepare a typed action, validate it, and then create/update the correct local record. It must also explain the app's features and answer questions using the actual app structure and the user's locally stored data when the user explicitly asks.

This is a shared application capability, not a standalone chat page. All modules expose their capabilities through a controlled action registry.

## Non-negotiable product principles

1. **Local-first:** records remain in IndexedDB. No cloud sync or remote analytics is silently introduced.
2. **No invented data:** food macros, transaction amounts, workout values, dates, and times must come from user input or a clearly identified local catalogue. Never silently guess nutrition values.
3. **Preview and confidence:** show the interpreted action and its fields before saving when confidence is not high. Ask one focused clarification for missing or conflicting required fields.
4. **Consequential-action guardrails:** require explicit confirmation for deleting data, bulk edits, transfers, financial transactions, changing historical records, or other high-impact actions. Simple reversible additions can use a compact confirmation/undo pattern.
5. **Auditability:** every OMNI write records source sentence, parsed intent, affected record IDs, timestamp, and whether the user confirmed it. Provide undo where safe.
6. **No autonomous self-modifying code:** OMNI may learn user-approved preferences and improve suggestions from outcomes, but cannot rewrite its own code, alter permissions, or silently change records.
7. **Preserve existing data:** do not clear IndexedDB, rotate database identity, or perform destructive migrations. Existing JARVIS preference, memory, message, and audit records remain readable.

## Workstream A — Cosmic brand identity

- Use the supplied 1254×1254 cosmic meditation artwork as the canonical OMNILIFE identity.
- Produce optimized square app assets (512px master, 192px and 512px PWA icons, touch icon, favicon) with consistent crop, contrast, and safe margins.
- Update sidebar brand, loading/boot screen, app manifest icons, browser favicon, Apple touch icon, onboarding, OMNI assistant avatar, and relevant empty states.
- Keep the artwork recognizable at small sizes; test legibility on light and dark backgrounds and Android launcher masks.
- Update service-worker precache and cache version so installed clients receive the new assets.
- Avoid embedding a large base64 image in HTML/CSS; serve optimized static assets from the app.

## Workstream B — OMNI app-wide capability layer

Create a typed, versioned action registry, separate from UI components:

- `get_app_help`: explain pages, settings, workflows, fields, and how-to steps.
- `search_records`: search across tasks, events, journal, nutrition, food catalogue, supplements, exercise, finance, goals, habits, and settings, respecting module-specific visibility.
- `create_record` / `update_record`: validated writes for supported record types.
- `complete_task`, `log_food`, `log_workout`, `log_journal`, `log_transaction`, `create_event`: typed domain actions built on shared operations.
- `summarize_records` / `analyze_trends`: grounded analysis with date ranges and source record references.
- `navigate_to_page`: open the relevant section or record.
- `prepare_action`, `confirm_action`, `cancel_action`, `undo_action`: controlled execution lifecycle.

Every action declares required fields, optional fields, validation, confirmation level, idempotency key, affected record kinds, and a human-readable result. UI pages remain the source of truth for rendering; OMNI calls domain services, never manipulates the DOM or writes around validation.

## Workstream C — Natural-language understanding and execution

Use a two-stage pipeline:

1. **Interpret:** classify intent, module, entity, action, values, date/time, units, and uncertainty. Prefer deterministic parsing for dates, times, priorities, quantities, and known commands; use Gemini structured output for complex or conversational language.
2. **Resolve and validate:** query IndexedDB and local catalogues, match names/aliases, scale serving quantities, validate schema and business rules, detect duplicates and schedule conflicts, then produce a preview.
3. **Execute:** call only registered actions after the relevant confirmation rule is met.
4. **Verify:** reload the affected records and report exactly what was saved, where, and with which values.

Example: “I ate 2 bananas” should search the local food catalogue for banana variants, show the selected match and serving basis, scale nutrition values to two pieces, and create a dated food entry with the original sentence retained as its note/source. If no reliable banana entry exists, ask the user to choose or enter nutrition data; do not fabricate calories or macros.

Example: “Create a medium-priority task called Book list, due 7 December 2026, starting at 5 AM” should create a task with title, Medium priority, due date 2026-12-07, local scheduled start 05:00, and an appropriate status/category only where defaults are explicit. It should detect past dates, conflicts, missing duration/end time, and timezone handling. The UI should show the parsed fields before saving if any interpretation is uncertain.

Support sentence-form capture across:
- **Tasks and planning:** title, priority, deadline, start/end, duration, recurrence, category, checklist, subtasks.
- **Journal and time log:** activity, actual start/end, date, category, focus/productivity and notes only when supplied.
- **Nutrition:** food lookup, aliases, servings, units, meal, macros, water, supplement dose; preserve source sentence.
- **Exercise:** exercise name, type, muscle groups, sets, reps, load, duration, RPE, and training session.
- **Finance:** income, expense, transfer, account, category, amount, date, loan, EMI, budget, investment and goals. Money-moving or consequential records always require explicit confirmation.
- **Calendar and habits:** events, reminders, recurring commitments, habit check-ins.
- **Ideas and notes:** capture raw thoughts without forcing them into the wrong module.

## Workstream D — Whole-app guide and context

- Replace the JARVIS Command Centre label and all user-facing assistant copy with **OMNI**.
- OMNI can answer “How do I…?” questions with page-aware instructions, exact navigation, and field explanations.
- Add an in-app help catalogue generated from actual routes, forms, settings, and action registry metadata; keep it versioned alongside the UI.
- Search the user's local records only when relevant and explain which date range/data was used.
- Support follow-up references such as “that task”, “the second banana entry”, “move it to tomorrow”, while showing the resolved record before consequential updates.
- Make every module discoverable through the same OMNI entry point; keep module-specific quick actions available.
- Retain legacy JARVIS storage keys internally for backwards compatibility; migrate only presentation labels and introduce a tested alias/migration layer rather than deleting old settings.

## Workstream E — Interaction and personalisation

- Unified text composer available from the OMNI page and a compact global entry point.
- Contextual suggestions based on the active page, recent actions, and current day; never send data to Gemini without the user's configured consent and an initiated request.
- Show interpretation chips, confidence, source record matches, duplicate warnings, conflict warnings, and a clear saved/failed state.
- Add undo for safe recent actions and an activity/audit timeline.
- Build a user-approved preference profile: common meal names, food aliases, preferred units, task defaults, exercise aliases, account/category defaults, and writing conventions.
- Ask before saving new long-term preferences; provide review, edit, and delete controls.
- Learn from corrections by proposing preference updates, not by silently changing past data or training on private data remotely.

## Workstream F — Home page live clock

- Add a live local clock beside the date on the Home/Command Center.
- Display hours, minutes, and seconds (24-hour default), with a readable date and timezone indicator.
- Update once per second, clean up the timer on unmount, and avoid unnecessary whole-dashboard rerenders.
- Respect device local time and daylight-saving/timezone changes; optionally allow 12/24-hour preference in Settings.
- Provide reduced-motion support and accessible text for screen readers.

## Workstream G — Trust, privacy, and resilience

- Keep the Gemini key in the existing local settings path for compatibility; clearly state it is not encrypted by IndexedDB and exclude it from backups as in V31.
- Minimise prompt context: send only the records needed for the current user request, with explicit AI opt-in.
- Do not send financial, journal, health, or other personal records by default; provide per-domain sharing controls and a preview of context sent.
- Local deterministic actions should work without an API key; AI is an enhancement, not a dependency.
- Validate all model-produced structured data against local schemas before any write.
- Treat model output and user text as untrusted data; no arbitrary code execution, SQL, network fetch, or tool invocation outside the action registry.
- Keep an append-only local audit record for assistant actions, with safe retention controls and backup sanitization.
- Add robust failure recovery: never report success until the database write and read-back succeed.

## Delivery sequence

### V36 — Foundation and identity
- Add cosmic brand assets throughout the PWA.
- Rename visible assistant UI to OMNI while preserving legacy storage keys.
- Add live seconds clock to the home page.
- Add shared action types, action registry contract, validation utilities, and unit tests.
- Publish the roadmap and migration/compatibility notes.

### V37 — Whole-app guide and search
- Add page-aware app guide and searchable help catalogue.
- Add cross-module local record search with date filters and result navigation.
- Add contextual follow-up references and clear permission/context boundaries.

### V38 — Natural-language capture engine
- Implement intent parser, deterministic date/time/quantity extraction, structured Gemini fallback, confidence scoring, validation, previews, and duplicate detection.
- Build a pending-action review panel and action audit trail.

### V39 — Productivity capture
- Tasks, events, journal entries, habits, ideas, recurrence, deadlines, start times, conflict detection, undo, and follow-up edits.
- Verify exact example task workflow and timezone behavior.

### V40 — Nutrition and exercise capture
- Local food catalogue search, alias resolution, serving scaling, macro lookup, source-sentence preservation, supplements and water.
- Workout/session logging and exercise alias resolution.
- Require reliable catalogue values; unresolved food matches prompt the user.

### V41 — Finance and advanced workflows
- Account-aware transaction parsing, budgets, loans, EMI, investments, goals, and analysis.
- Explicit confirmation for every financial write and all transfers/edits/deletions.
- Cross-module workflows and daily/weekly summaries with citations to local record IDs.

### V42 — Personalisation and quality
- User-approved aliases/defaults, correction feedback, memory controls, audit review, import/export compatibility, privacy review, and performance tuning.
- Full regression suite, PWA install/cache checks, and physical Android tests (touch, keyboard, microphone, voice playback, offline, notifications, launcher icons).

## Acceptance tests (must be automated where possible)

1. Existing V35.1 IndexedDB data and Gemini settings survive upgrade and restore.
2. Existing JARVIS preferences, memories, messages, and audit history remain available after the rename.
3. Home clock visibly advances every second and cleans up correctly.
4. “I ate 2 bananas” resolves a local food match, scales serving values, records source text, and never invents missing nutrition values.
5. “Create a medium-priority task called Book list, due 7 December 2026, starting at 5 AM” creates exact title, priority, date and local start time, with conflict and past-date checks.
6. Journal, workout, finance and event commands map to the correct record kinds.
7. Ambiguous dates, units, account names, food variants, and missing required values ask one focused question rather than guessing.
8. Duplicate submission does not create duplicate records.
9. Financial, destructive, bulk, and historical edits cannot execute without explicit confirmation.
10. Every action can be traced to source text, parsed fields, record IDs, and execution result.
11. Offline deterministic capture and app help remain usable without Gemini.
12. Android PWA installation receives the new icon and current cache; physical-device tests are recorded separately from CI.

## Release and safety policy

- Ship each milestone behind tests and a reviewable PR; do not claim device validation from CI.
- No schema version bump unless required and accompanied by a reversible, tested migration.
- Increment service-worker cache version whenever static assets or app shell change.
- Keep V10 frozen rollback baseline untouched.
- Do not market the app as autonomous financial, medical, or health decision-making software.
