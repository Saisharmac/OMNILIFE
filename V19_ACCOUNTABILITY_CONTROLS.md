# OMNILIFE V19 — Accountability Control Centre

Version: 19.0.0  
Base: V18.0.0 deployment commit dae06bb1fe184aabd8d724649902545c084913da

## Objectives
- Make proactive check-ins configurable and non-intrusive.
- Let users set the random cadence, quiet window, daily cap and pause/resume.
- Distribute check-ins across eligible tasks and habits.

## Scheduling rules
- Run only while the PWA is open/active enough for browser timers to execute.
- Respect proactiveEnabled, pausedUntil, configured start/end hours and snooze.
- Evening tomorrow-planning prompt remains a separate daily event.
- Select randomly from eligible open tasks dated today/tomorrow and incomplete tracked habits.
- Count task and habit check-ins in `jarvis-checkin-shown` records.
- Stop generating task/habit prompts once maxCheckinsPerDay is reached.
- Random delay = minIntervalMinutes + random(0..randomRangeMinutes).
- The scheduler remains best-effort; no guarantee when the app is closed or suspended.

## User controls
- Enable/disable proactive check-ins.
- Set active time window.
- Set minimum interval and random range.
- Set maximum task/habit prompts per day.
- Pause until next local midnight or resume immediately.
- Existing notification permission and snooze remain available.

## Compatibility
- Preferences use the existing `jarvis-preferences` setting record.
- Check-in history uses the existing `jarvis-checkin-shown` setting record.
- No IndexedDB schema migration or data deletion.
- Service-worker cache advances to v25.
