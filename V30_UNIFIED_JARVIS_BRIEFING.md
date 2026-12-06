# OMNILIFE V30 — Unified JARVIS Life & Recovery Briefing

Version: 30.0.0  
Base: V29.0.0 deployment commit 1c017f8e0c6f036f3ae3b96882784b761a9de78b

## Unified daily briefing
- Productivity: overdue tasks, tasks due today, events and pending habits.
- Nutrition: logged calories, protein and carbohydrates.
- Hydration: recorded water volume.
- Supplements: configured definition count, dose events and unique supplement count.
- Training: today's training entries and 28-day session count.
- Recovery: modelled readiness and acute training stress.
- Briefing is generated locally from existing records.
- Voice command phrases: “daily briefing”, “brief me”, “morning briefing”, “evening briefing”.
- Briefing button speaks the same summary and offers direct navigation to Nutrition & Recovery.

## Dose-level supplement events
- New record title format: `supplement-dose-YYYY-MM-DD-{supplementId}-{timestamp}`.
- Record stores supplement ID/name, dose, unit, completion, `zeroCalorie: true`, `calories: 0`, ISO timestamp and local HH:MM time.
- Multiple doses per supplement per day are supported.
- Rapid duplicate taps within 60 seconds are blocked.
- Legacy `supplement-log-YYYY-MM-DD-{supplementId}` records remain readable for existing users.
- Daily compliance and streak logic recognize both legacy and new dose records.
- Stack logging remains duplicate-safe within a day.

## Privacy and data safety
- Briefing and local voice commands require no Gemini request.
- All logs remain in existing IndexedDB `setting` and `foodEntry` records.
- No destructive migration or schema version bump.
- PWA cache advances to v36.
