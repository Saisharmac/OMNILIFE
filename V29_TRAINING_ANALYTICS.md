# OMNILIFE V29 — Training Analytics & Progression Intelligence

Version: 29.0.0  
Base: V28.0.0 deployment commit 638b48415b9e6796eb2de772c43bfaa6175faf15

## Analytics
- 28-day session count and unique training days.
- Resistance training volume = sets × reps × external load (kg).
- Muscle-group exposure as logged sets per group.
- Exercise-specific session count, best logged load, best session volume and recent load.
- Current seven-day resistance volume compared with previous seven-day period.
- Advisory context when logged volume rises or falls substantially.

## Limits
- Analytics reflect only saved entries; missing logs are not missing workouts.
- Bodyweight exercise, cardio, endurance and mobility are not converted to resistance tonnage.
- No injury, overtraining, readiness or medical risk prediction.
- A sudden change is a review prompt, not a diagnosis or automatic instruction to reduce training.
- Progression suggestions remain advisory; no automatic load increase.

## Compatibility
- Pure local analytics and deterministic tests.
- Existing training-session setting records only.
- No IndexedDB schema migration.
- Service-worker cache advances to v35.
