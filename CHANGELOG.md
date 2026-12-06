# Changelog

## 19.0.0 — Accountability control centre
- Added configurable minimum and random check-in intervals.
- Added a maximum daily task/habit check-in cap.
- Added pause-until-tomorrow and resume controls.
- Randomly selects from eligible open tasks and incomplete tracked habits instead of always asking the first task.
- Counts both task and habit check-ins toward the daily limit.
- Preserves quiet-window, snooze and notification controls.
- No IndexedDB schema migration; preferences and check-in history use existing local records.
- Updated app version to 19.0.0 and service-worker cache to v25.

## 18.0.0 — Hands-free JARVIS voice sessions
- Added explicit five-minute voice conversation sessions with automatic listening after spoken replies.
- Added two-step spoken tomorrow planning; all tasks remain approval-first.
- No always-on wake word; updated service-worker cache to v24.

## 17.0.0 — Proactive JARVIS notifications
- Added opt-in browser notifications for active-app background check-ins.
- Notification clicks route to JARVIS; no server push or closed-app guarantee.
- No schema migration; updated service-worker cache to v23.

## 16.0.0 — Context-aware JARVIS specialists
- Added specialist modes and explicitly approved aggregate context for productivity, finance, nutrition and local memory.
- All context off by default; previews and consent reset on payload changes.
- No schema migration; updated service-worker cache to v22.

## 15.0.0 — Voice profiles and command chaining
- Added local speech language, device voice selection, adjustable reply speed and chained task proposals.
- No always-on wake word; updated service-worker cache to v21.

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
- Added weekly rollups and reflections using existing local records.
