# Changelog

## 14.0.0 — Local memory and daily intelligence
- Added user-approved local JARVIS memories with review-before-save, local search and explicit deletion.
- Added “remember that…” and “what do you remember…” voice/text intents.
- Added a daily briefing for overdue tasks, tasks due today, events and pending habits, with spoken playback and dismiss-for-today.
- Added an optional per-request Gemini memory-context toggle. Off by default; only up to five saved memory snippets are added when explicitly selected and approved.
- Preserves local-first storage; no schema migration.
- Updated application version to 14.0.0 and service-worker cache to v20.

## 13.0.0 — Approval-gated JARVIS actions
- Added local task proposals from natural-language commands and structured Gemini responses.
- Gemini proposals are validated and displayed for review; no task is created until the user explicitly approves.
- Added local task action receipts with source, approved timestamp, titles and created record IDs.
- Added safe undo for the last JARVIS task batch, limited to unchanged, not-started tasks and requiring a confirmation step.
- Approved task batches and their audit receipt are committed in a single IndexedDB transaction.
- Gemini remains per-request consent-gated and receives only the submitted text.
- No schema migration; all existing local records and the Gemini key are preserved.
- Updated application version to 13.0.0 and service-worker cache to v19.

## 12.0.0 — Conversational JARVIS and evening planning
- Added a consent-gated Gemini conversation path that reuses the API key/model stored locally in Nutrition AI settings.
- Gemini receives only the exact message submitted for that request; no app records are attached.
- Added one-request approval disclosure, AI busy/error states and spoken Gemini responses.
- Restores recent JARVIS conversation messages from local IndexedDB settings on app startup.
- Added an evening prompt to prepare tomorrow's tasks, activities, workouts and habits, with approval-first task drafting.
- Preserves the V11 IndexedDB schema and existing local data; no destructive migration.
- Updated application version to 12.0.0 and service-worker shell cache to v18.

## 11.0.0 — JARVIS Command Centre
- Added a hybrid JARVIS workspace with push-to-talk voice input, speech playback, interruption controls and text fallback.
- Added local conversational commands for tomorrow planning and today/tomorrow task summaries.
- Added an approval-first tomorrow task draft; tasks are created only after explicit approval.
- Added proactive, bounded random accountability prompts for open tasks and habits while OMNILIFE is active, with quiet windows and snooze.
- Added local conversation, check-in and preference records using the existing IndexedDB settings-record pattern; no database version bump or destructive migration.
- Microphone activation requires a deliberate user action. No always-on wake word is used.
- Background delivery while the PWA is closed is not guaranteed by browser scheduling.
- V10 remains frozen.

## 10.0.0 — Weekly Review
- Added Monday-to-Sunday rollups for dated tasks, task completion, events, actual journal time and habit check-ins.
- Added daily task execution bars and a four-prompt weekly reflection.
- Saved reflections in existing local setting records; no IndexedDB schema migration.
- Added aggregation, local date range, duration and reflection tests.
- Updated the service-worker shell cache to v14.
