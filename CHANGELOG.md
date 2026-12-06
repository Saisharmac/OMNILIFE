# Changelog

## 15.0.0 — Voice profiles and command chaining
- Added locally stored speech language selection for English (India), Telugu, Hindi and English (US).
- Added device speech voice selection and adjustable spoken-response speed.
- Added chained task commands using natural language with “then”; all tasks remain a single reviewable proposal batch.
- Added graceful voice fallback for unsupported recognition, unavailable device voices and microphone denial.
- Kept deliberate push-to-talk; no always-on microphone or wake-word claim.
- No IndexedDB schema migration; voice preferences use existing local JARVIS settings.
- Updated application version to 15.0.0 and service-worker cache to v21.

## 14.0.0 — Local memory and daily intelligence
- Added user-approved local JARVIS memories with review-before-save, local search and explicit deletion.
- Added “remember that…” and “what do you remember…” voice/text intents.
- Added a daily briefing for overdue tasks, tasks due today, events and pending habits, with spoken playback and dismiss-for-today.
- Added optional per-request Gemini memory context, off by default.
- Preserves local-first storage; no schema migration.
- Updated application version to 14.0.0 and service-worker cache to v20.

## 13.0.0 — Approval-gated JARVIS actions
- Added local task proposals from natural-language commands and structured Gemini responses.
- Gemini proposals are validated and displayed for review; no task is created until the user explicitly approves.
- Added local task action receipts and safe undo for unchanged, not-started tasks.
- Approved task batches and their audit receipt are committed in a single IndexedDB transaction.
- No schema migration; preserve all existing local records and the Gemini key.
- Updated application version to 13.0.0 and service-worker cache to v19.

## 12.0.0 — Conversational JARVIS and evening planning
- Added consent-gated Gemini conversation using the locally stored API key and model.
- Gemini receives only the exact message submitted for that request by default.
- Restores recent JARVIS conversation messages from local IndexedDB.
- Added an evening prompt to prepare tomorrow's tasks, activities, workouts and habits.
- No schema migration; preserve local data and Gemini settings.
- Updated application version to 12.0.0 and service-worker cache to v18.

## 11.0.0 — JARVIS Command Centre
- Added a hybrid JARVIS workspace with push-to-talk, speech playback and text fallback.
- Added approval-first tomorrow task drafts and proactive bounded task/habit check-ins.
- No database version bump or destructive migration.
- Background delivery while the PWA is closed is not guaranteed.

## 10.0.0 — Weekly Review
- Added weekly rollups, daily execution bars and weekly reflection.
- Saved reflections in existing local setting records; no IndexedDB schema migration.
