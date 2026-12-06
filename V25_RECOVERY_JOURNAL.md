# OMNILIFE V25 — Recovery Journal & Readiness Trends

Version: 25.0.0  
Base: V24.0.0 deployment commit 10c11b6e0e51be3662373aeca1a45f00207e2b14

## Daily self-report
- Sleep duration (hours).
- Sleep quality (1–5).
- Muscle soreness (0–10).
- Subjective energy (1–5).
- One local `recovery-checkin` setting record per day; updates existing same-day record.

## Readiness model
- Optional self-report values are combined into a subjective recovery indicator.
- Readiness combines training-load proxies, nutrition logs and subjective signals.
- If no self-report exists, the model does not invent one.
- Values are heuristics, not validated clinical or sports-performance tests.

## Seven-day trend
- Recomputes each date using training sessions up to that date and food/supplement entries recorded on that date.
- Displays readiness and acute stress as separate bars.
- Missing food/hydration logs are treated as unknown/zero recorded, not proof of poor intake.
- Historical days use end-of-day evaluation; today uses current local time.

## Privacy and compatibility
- Data stays in existing IndexedDB `setting` records.
- No schema version bump, cloud call or new permissions.
- Service-worker shell cache advances to v31.
