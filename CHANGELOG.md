# Changelog

## 24.0.0 — Destruction vs. Construction recovery model
- Added a transparent, deterministic training-load model using logged duration, RPE, sets/reps/load, exercise type and muscle groups.
- Added estimated acute training stress, mechanical-tension proxy, glycogen-demand proxy, CNS-fatigue proxy and per-muscle-group load/recovery indicators.
- Added recovery/readiness trend estimate and an illustrative post-resistance response window.
- Cross-links same-day logged protein, carbohydrates, calories, water and completed creatine supplement entries.
- Added explanatory AMPK/mTOR, creatine kinase, SOD/catalase and endurance-remodelling context.
- All outputs are explicitly labelled heuristic estimates; no actual micro-trauma, MPS rate, enzyme level, hormone, blood marker or clinical readiness is measured.
- Added deterministic unit tests for baseline, training stress, cross-links and bounds.
- No IndexedDB schema migration; app version 24.0.0 and service-worker cache v30.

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
- Added specialist modes and explicitly approved aggregate context for productivity, finance, nutrition and local memory.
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
