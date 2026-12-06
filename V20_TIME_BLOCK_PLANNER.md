# OMNILIFE V20 — Time-Block Planner

Version: 20.0.0  
Base: V19.0.0 deployment commit e7140071b5d74761b0204b94b451dce7e822ebed

## Objectives
- Turn tomorrow planning into an editable schedule, not only a date-based task list.
- Extract optional time and duration from natural-language or Gemini proposals.
- Detect overlaps before saving.
- Keep all proposed changes approval-first.

## Task proposal fields
- title: required string.
- date: local YYYY-MM-DD.
- priority: allow-listed Low, Medium, High or Urgent.
- time: optional local 24-hour HH:MM.
- durationMinutes: optional integer, bounded 15–480 minutes.

## Parsing
- Local parser recognizes time expressions such as “at 6 pm” and duration expressions such as “for 45 minutes” or “for 1 hour”.
- Gemini may return optional time and duration in its structured proposal.
- Unknown or absent time leaves the item unscheduled.
- User can edit date, time and duration before approval.

## Conflict validation
- Compare scheduled draft items against each other.
- Compare draft items against existing open scheduled tasks on the same date.
- A conflict occurs when time intervals overlap.
- Show conflicting titles and date.
- Disable approval until all conflicts are resolved.
- Unscheduled items do not participate in conflict checks.

## Storage and safety
- Add optional `time` and `durationMinutes` properties to existing task records.
- No IndexedDB schema version bump or migration.
- All proposals remain drafts until explicit approval.
- Existing transactional task creation and action audit remain in force.
- Service-worker cache advances to v26.

## Verification
- Typecheck, regression tests and production build.
- Verify AM/PM conversion, durations, date edits, conflict detection against existing tasks and draft items.
- Verify no task writes occur before approval and conflicting schedules cannot be approved.
