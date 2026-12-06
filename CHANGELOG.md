# Changelog

## 18.0.0 — Hands-free JARVIS voice sessions
- Added an explicitly started voice session that listens after each spoken response, with a visible active state and manual stop.
- Voice session automatically ends after five minutes and stops on microphone permission errors or component teardown.
- Added a two-step hands-free tomorrow planning dialogue: ask to plan, then speak tasks/activities/habits; all items remain drafts until approval.
- Retained one-shot push-to-talk, text fallback and no always-on wake-word behavior.
- Voice session uses existing locally stored voice language and TTS settings.
- No IndexedDB schema migration; updated application version to 18.0.0 and service-worker cache to v24.

## 17.0.0 — Proactive JARVIS notifications
- Added opt-in browser notifications for active-app background check-ins.
- Notification clicks focus the app and route to JARVIS; no server push or closed-app delivery guarantee.
- No schema migration; updated service-worker cache to v23.

## 16.0.0 — Context-aware JARVIS specialists
- Added specialist modes and explicitly approved per-request aggregate context for productivity, finance, nutrition and local memory.
- Context toggles default off, with previews and consent reset on payload changes.
- No schema migration; updated service-worker cache to v22.

## 15.0.0 — Voice profiles and command chaining
- Added local speech language, device voice selection and adjustable spoken reply speed.
- Added chained task commands as one approval-first proposal batch.
- Graceful microphone and speech fallbacks; no always-on wake word.
- No schema migration; updated service-worker cache to v21.

## 14.0.0 — Local memory and daily intelligence
- Added user-approved local memories, keyword search, deletion and daily briefing.
- Added optional per-request memory context for Gemini, off by default.
- No schema migration; updated service-worker cache to v20.

## 13.0.0 — Approval-gated JARVIS actions
- Added validated task proposals, explicit approval, local action receipts and safe undo.
- Approved task batches and receipts are transactional.
- No schema migration; updated service-worker cache to v19.

## 12.0.0 — Conversational JARVIS and evening planning
- Added consent-gated Gemini chat, local conversation history and evening tomorrow planning.
- No schema migration; updated service-worker cache to v18.

## 11.0.0 — JARVIS Command Centre
- Added push-to-talk, speech playback, text fallback and proactive task/habit check-ins.
- No destructive migration; background delivery while PWA is closed is not guaranteed.

## 10.0.0 — Weekly Review
- Added weekly rollups and reflections using existing local records.
