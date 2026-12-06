# Changelog

## 8.0.0 — Task Template Library
- Added reusable task templates with descriptions, priority, category, estimates and checklists.
- Added one-tap task creation for a selected due date, with fresh unchecked checklist items.
- Added non-destructive template archiving.
- Stored templates as existing local setting records; no Dexie schema migration.
- Added regression tests for template parsing, filtering and task creation.
- Updated the service-worker shell cache to v12.

## 7.0.0 — Habit Tracker
- Added daily habits, check-ins, streaks, seven-day consistency and non-destructive archiving.
- Reused existing local setting records; no new Dexie store or database version.
- Updated the offline shell cache to v11.

## 6.0.0 — Daily Review
- Added a date-specific morning planning and evening reflection workflow.
- Added task and event context, completion scoring and local save via setting records.
- Updated the offline shell cache to v10.
