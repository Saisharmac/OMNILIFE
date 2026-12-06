# OMNILIFE V28 — Workout Templates & Progression Assistant

Version: 28.0.0  
Base: V27.0.0 deployment commit 0457a2ac0b4d8835361ee6c643ab1ee03307ef1a

## Built-in templates
- Full Body A
- Upper Body
- Lower Body
- Zone 2 Cardio
- Mobility Reset

## Custom templates
- Save the currently entered exercise as a local reusable template.
- Templates use existing `setting` records with title `training-template`.
- Each template stores an exercise array and description.

## Session execution
- Starting a template creates a reviewable draft.
- User may edit sets, reps/duration and weight before saving.
- Approval creates one `training-session` record per exercise with shared workout ID and workout name.
- A local `training-workout-audit` record records the approved batch.
- All writes run in a Dexie transaction.
- No automatic progression or load changes.

## Progression hints
- Compare the current exercise name to the most recent matching logged session.
- Display last recorded load/reps/RPE.
- Suggest considering a small increase only when prior RPE was modest and form/recovery remain good.
- High prior RPE explicitly advises against automatic increases.
- Suggestions are advisory and not personalized medical coaching.

## Compatibility
- No IndexedDB schema version bump.
- Templates and workout batches use existing setting records.
- Service-worker cache advances to v34.
