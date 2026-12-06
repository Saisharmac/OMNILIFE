# Changelog

## 27.0.0 — Hydration & co-factor planner
- Added local hydration tracker with quick-add water logging, adjustable daily target and progress visualization.
- Water entries are zero-calorie foodEntry records and contribute to hydration estimates without adding calories.
- Added configurable hydration reminder times with once-per-slot deduplication and pause/enable control.
- Reminders run while the app is open; if hidden, optional browser notifications are used only when the existing JARVIS notification permission and preference are enabled.
- Added contextual creatine hydration, electrolyte, fat-soluble nutrient and medication-spacing reminders.
- No schema migration; app version 27.0.0 and service-worker cache v33.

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
