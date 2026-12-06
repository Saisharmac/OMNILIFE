# Changelog

## 17.0.0 — Proactive JARVIS notifications
- Added optional browser notification permission and local enablement preference.
- Proactive task, habit and evening-planning check-ins can surface as OS notifications when OMNILIFE is backgrounded and browser permission is granted.
- Notification clicks focus the existing app and navigate to the JARVIS Command Centre; if closed, the app opens with a JARVIS route hint.
- In-app check-ins remain available when notifications are unsupported or denied.
- Scheduler remains best-effort while the PWA is open; no guarantee of closed-app delivery or server push.
- No IndexedDB schema migration; notification preference uses existing JARVIS settings.
- Updated app version to 17.0.0 and service-worker cache to v23.

## 16.0.0 — Context-aware JARVIS specialists
- Added specialist focus modes and per-request opt-in aggregate context sharing for productivity, finance, nutrition and local memories.
- All context categories default off; visible previews and exact-payload approval.
- Consent resets when the message, specialist mode or context selection changes.
- No schema migration; updated service-worker cache to v22.

## 15.0.0 — Voice profiles and command chaining
- Added local speech language, device voice selection and adjustable spoken reply speed.
- Added chained task commands as one reviewable proposal batch.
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
