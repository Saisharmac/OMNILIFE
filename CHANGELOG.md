# Changelog

## 9.0.0 — Smart Inbox
- Added triage for overdue open tasks, Inbox tasks and unconverted ideas.
- Added search and All / Tasks / Ideas filters.
- Added actions to open existing records, complete tasks and convert ideas with the existing link flow.
- Kept the inbox derived from existing records; no duplicate data or IndexedDB schema migration.
- Added regression tests for categorization, terminal task states, idea linkage and non-mutation.
- Updated the service-worker shell cache to v13.

## 8.0.0 — Task Template Library
- Added reusable task templates, task creation and non-destructive archiving.
- Stored definitions as existing local setting records; no Dexie schema migration.
- Updated the service-worker shell cache to v12.

## 7.0.0 — Habit Tracker
- Added daily habits, check-ins, streaks and seven-day consistency.
- Reused existing local setting records; no new Dexie store or database version.
- Updated the service-worker shell cache to v11.
