# OMNILIFE V22 — Zero-Calorie Supplement & Micronutrient Engine

Version: 22.0.0  
Base: V21.0.0 deployment commit 7b90068d08e78c6a3d83c16d29333adb17e4a186

## Data model
- Supplement definitions and dose logs use the existing `setting` record kind.
- Definition title: `supplement-definition`.
- Daily log title: `supplement-log-YYYY-MM-DD-{supplementId}`.
- Logs store `zeroCalorie: true`, `calories: 0`, dose, unit, category, completion and timestamp.
- Saved stack title: `supplement-stack`, with local supplement IDs.
- Existing food totals continue to sum only `foodEntry` records; supplement records do not pollute calories/macros.
- No IndexedDB version bump or destructive migration.

## Features
- Quick-add templates for creatine, multivitamin, omega-3, electrolyte mix, magnesium and vitamin D3.
- Custom definitions: brand, form, dose, unit, active ingredient strength, timing and frequency.
- Reusable stacks and one-tap logging, without duplicate same-day entries.
- Daily compliance counts and consecutive-day streaks.
- Contextual utilization insights and co-factor prompts.

## Scientific guardrails
- Insights are transparent educational rules, not measured absorption, blood values or a clinical utilization score.
- Creatine guidance emphasizes consistency and normal hydration rather than exact pre-workout timing.
- Fat-soluble nutrient prompts mention taking with a meal containing dietary fat.
- Electrolyte prompts are contextual to substantial sweating/long exercise, not routine mandatory use.
- Magnesium/iron/medicine timing prompts are cautious and advise pharmacist/clinician review when relevant.
- Product label and exact active ingredient dose take precedence.
- Avoid stacking duplicate nutrients; no supplement dose is recommended solely from an AI guess.

## Verification
- TypeScript verification, regression tests and production build.
- Verify 0-kcal entries persist and remain visible in supplement logs.
- Verify food calorie totals remain unchanged by supplement records.
- Verify presets, custom definitions, stacks, duplicate prevention, streak calculations and offline local writes.
