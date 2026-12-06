# OMNILIFE V26 — JARVIS Supplement, Workout & Recovery Commands

Version: 26.0.0  
Base: V25.0.0 deployment commit 701dbd0dc93a889084bf6c1e00d8e9b2d28086f7

## Local voice/text commands
- `log creatine` or `log supplement omega-3`: match a saved local supplement definition and prepare a same-day dose log.
- `log workout squats 3 sets 10 reps 80 kg RPE 8 for 45 minutes`: prepare a structured resistance workout proposal.
- Cardio examples such as `log workout running 30 minutes RPE 6` are classified as cardio; no sets/load are fabricated.
- `what is my recovery status`, `construction status` or `readiness status`: summarize local estimated readiness, stress, nutrition logs and recovery phase.
- `what supplements have I taken`: read today's local supplement log.

## Approval model
- Voice commands prepare a visible proposal.
- User must approve or discard before any supplement or workout record is written.
- Existing same-day supplement entries are not duplicated.
- Workout records use existing local `setting` record type and `training-session` title.
- Every approved action receives a local audit record.

## Privacy
- These commands are deterministic and local; they do not need Gemini.
- No audio is stored by this workflow beyond existing local conversation text.
- No IndexedDB schema migration.
- No background microphone or always-on wake word.
