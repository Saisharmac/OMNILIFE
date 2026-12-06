# OMNILIFE V23 — Exercise & Training Log

Version: 23.0.0  
Base: V22.0.0 deployment commit b560f4462dc42257bdb325ad39d1bc7609d069fa

## Session data
- trainingType: Resistance, Cardio, Endurance, Mobility, Sport or Recovery.
- exercise/activity name.
- muscle group labels.
- sets, reps, external load (kg).
- RPE (1–10), duration minutes.
- optional average heart rate and intensity label.
- free-text session notes.

## Storage
- Session records use existing `setting` kind and title `training-session`.
- All entries are local IndexedDB records.
- No Dexie schema version bump and no migration.
- Food and calorie aggregates remain unchanged.

## UI
- Training & Recovery tab in Nutrition.
- Responsive form and today's/recent training lists.
- Cardio/mobility can use zero sets/reps and no external load.
- Missing heart rate is allowed; no synthetic measurement is inserted.

## Verification
- TypeScript verification, regression tests and production build.
- Validate numeric bounds and empty-name rejection.
- Verify no food entry or calorie totals are created by workout logging.
