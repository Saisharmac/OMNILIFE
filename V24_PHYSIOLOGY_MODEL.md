# OMNILIFE V24 — Destruction vs. Construction Model

Version: 24.0.0  
Base: V23.0.0 deployment commit 3fc4c1c70b069fb646c1c818c3c62b6d3582e6cf

## Inputs
- Local training sessions: type, duration, RPE, sets, reps, external load, muscle groups and logged timestamp.
- Same-day food entries: protein, carbohydrates, calories and water volume when unit/type is recorded.
- Same-day completed supplement logs, including creatine.
- Optional body weight from the local fitness profile.

## Model outputs
- Acute training stress estimate with exponential time decay.
- Mechanical tension proxy for resistance training.
- Glycogen demand proxy based on training type, duration and RPE.
- CNS fatigue proxy based on session duration and RPE.
- Per-muscle-group stress and recovery indicators.
- Illustrative post-resistance MPS context window (not a measured rate).
- Nutrition support indicator and readiness/recovery trend estimate.
- Qualitative AMPK/mTOR, creatine kinase, SOD/catalase and endurance adaptation explanations.

## Scientific limitations
- No sensor, laboratory or clinical measurements are inferred.
- Micro-trauma, glycogen stores, CNS fatigue, enzyme activity, MPS rate and adaptation are not directly measurable from these logs.
- The numeric scores are heuristic load-management aids, not validated medical or sports-science diagnostics.
- Scores must not be used alone to decide whether to train through pain, illness, injury or unusual fatigue.
- Nutrition support reflects only what was logged; missing entries are not proof of inadequate intake.
- No supplement is prescribed by the model.

## Privacy and storage
- Pure deterministic calculations run locally.
- No new data store or cloud request.
- No IndexedDB schema migration.
