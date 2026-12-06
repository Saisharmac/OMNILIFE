# Changelog

## 16.0.0 — Context-aware JARVIS specialists
- Added specialist focus modes: General, Productivity, Finance, Nutrition, Learning and Strategy.
- Added per-request opt-in context categories for productivity counts, current-month finance aggregates, today's nutrition totals and saved local memories.
- Context sharing is off by default and requires explicit approval for the exact message and selected categories.
- Added visible data previews before Gemini submission.
- Productivity context excludes task titles and notes; finance context excludes account names and transaction details; nutrition context sends only aggregate meal totals.
- Consent resets whenever the message, specialist mode or selected context changes.
- No IndexedDB schema migration; all context is assembled locally for each approved request.
- Updated application version to 16.0.0 and service-worker cache to v22.

## 15.0.0 — Voice profiles and command chaining
- Added local speech language selection, device voice selection and adjustable spoken reply speed.
- Added chained task commands using “then”; all tasks remain one approval-first proposal batch.
- Added mic-denied, unsupported-recognition and unavailable-voice fallbacks.
- No always-on microphone or wake word.
- No IndexedDB schema migration; updated service-worker cache to v21.

## 14.0.0 — Local memory and daily intelligence
- Added user-approved local JARVIS memories with review-before-save, search and explicit deletion.
- Added daily briefing for overdue tasks, today's tasks, events and pending habits.
- Added optional per-request local memory context for Gemini, off by default.
- No schema migration; updated service-worker cache to v20.

## 13.0.0 — Approval-gated JARVIS actions
- Added validated task proposals, explicit approval, local action receipts and safe undo.
- Approved task batches and audit receipt are committed in one IndexedDB transaction.
- No schema migration; updated service-worker cache to v19.

## 12.0.0 — Conversational JARVIS and evening planning
- Added consent-gated Gemini conversation using the locally stored API key.
- Added local conversation history and an evening tomorrow-planning prompt.
- No schema migration; updated service-worker cache to v18.

## 11.0.0 — JARVIS Command Centre
- Added push-to-talk, speech playback, text fallback, tomorrow task drafts and proactive accountability check-ins.
- No destructive migration; background delivery while PWA is closed is not guaranteed.

## 10.0.0 — Weekly Review
- Added weekly rollups and reflections using existing local records.
