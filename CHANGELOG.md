# Changelog

## 11.1.0 — JARVIS Command Centre (development)
- Added a hybrid JARVIS workspace with push-to-talk voice input, speech playback, interruption controls and text fallback.
- Added local conversational commands for tomorrow planning and today/tomorrow task summaries.
- Added an approval-first tomorrow task draft; tasks are created only after explicit approval.
- Added proactive, bounded random accountability prompts for open tasks and habits while OMNILIFE is active, with quiet windows and snooze.
- Added local conversation, check-in and preference records using the existing IndexedDB settings-record pattern; no database version bump or destructive migration.
- Microphone activation requires a deliberate user action. No always-on wake word is used.
- Background delivery while the PWA is closed is not guaranteed by browser scheduling.
- V10 remains frozen; this development branch is not deployed to the live Pages site.

## 10.0.0 — Weekly Review
- Added Monday-to-Sunday rollups for dated tasks, task completion, events, actual journal time and habit check-ins.
- Added daily task execution bars and a four-prompt weekly reflection.
- Saved reflections in existing local setting records; no IndexedDB schema migration.
- Added aggregation, local date range, duration and reflection tests.
- Updated the service-worker shell cache to v14.

## 9.0.0 — Smart Inbox
- Added triage for overdue open tasks, Inbox tasks and unconverted ideas.
- Added search, filters, editing, task completion and idea conversion.
- Kept the inbox derived from existing records; no storage schema change.
- Updated the service-worker shell cache to v13.
