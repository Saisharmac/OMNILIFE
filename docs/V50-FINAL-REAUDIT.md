# OMNILIFE V50 — Final Reaudit

Audit date: 7 December 2026  
Baseline: `50.0.0`  
Branch: `maintenance/v50-final-reaudit`  
Policy: maintenance only; no feature expansion, no version bump, no IndexedDB schema change.

## Scope

Final source-level reaudit of the frozen V50 product across:
1. Repository/release configuration and GitHub Pages workflows
2. IndexedDB persistence, export/import and local secret handling
3. Finance calculations and account linkage
4. Food, nutrition and supplement calculations/logging
5. Task recurrence, allocations and progress semantics
6. Calendar and journal date/time calculations
7. OMNI local actions, approval and audit records
8. Training and recovery estimates
9. Service-worker caching and offline shell
10. Android layout, focus, reduced motion and interaction affordances

This is a source review plus automated CI validation. It is not a claim that every button was physically tapped on an Android device.

## Confirmed defects found and corrected

### 1. AI nutrition macro editing converted unknowns to zero
When a user edited one nutrient in Food Intelligence, the component rebuilt its base macro object using a numeric fallback. Missing protein/carbohydrate/fat/fiber/sugar values were therefore stored as zero. The edit could create false certainty and affect calculated energy.

Correction: normalize each field with `knownNutritionValue`, preserving unknown as `null` and explicit zero as zero.

### 2. Supplement diary logging converted unknown macros to zero
The standard supplement-dose path passed nullable macros through a numeric fallback when creating the nutrition diary entry. Unknown macros became zero even though the dose record itself retained null.

Correction: preserve nullable macro values in the diary entry.

### 3. OMNI-approved supplement logging converted unknown macros to zero
The approved OMNI supplement action used `Number(value) || 0`, converting missing macro values into zero.

Correction: use the shared nullable nutrient normalizer for protein, carbohydrates and fat.

### 4. Legacy photo-scan diary path converted unknown nutrients to zero
The retained photo-scan save path used the same numeric fallback for calories and macros.

Correction: preserve unknown values as null and mark the diary record incomplete when any core nutrient is unknown.

## Regression coverage

Added unit assertions for the shared nutrient normalizer:
- null, undefined and blank values remain unknown
- explicit zero remains a known zero
- numeric strings normalize to numbers
- negative values are rejected as unknown

The CI run attached to this PR is the release gate for TypeScript, all Vitest suites and production build.

## Confirmed baseline controls

- Package version remains `50.0.0`.
- No new module or navigation surface was added.
- No IndexedDB schema migration was added.
- Export excludes credential-bearing settings; replace restore preserves local credentials.
- Service-worker cache cleanup is scoped to prior OMNILIFE shell caches and does not clear IndexedDB.
- Gemini requests use the API key header rather than a query-string parameter, with explicit per-operation consent in AI surfaces.
- Finance uses integer-paise helpers for canonical calculations.
- GitHub Pages deployment is a static build; local personal records remain in browser IndexedDB.

## Not claimed / remaining acceptance

- No physical Android device session was available during this audit. Install/update, force-close/reopen, offline use, touch-target usability, file picker behaviour and real backup/restore still require device acceptance.
- Browser IndexedDB is not encrypted by OMNILIFE. Device lock and careful backup handling remain important.
- AI nutrition estimates and recovery/readiness scores remain heuristic estimates, not clinical measurements.
- GitHub Actions passing does not prove every UI path works in every Android browser.
- Draft roadmap PR #42 remains planning-only and was not merged or included in this maintenance change.

## Release decision

Do not change the V50 product version. Merge this maintenance change only if CI passes. After deployment, complete the Android acceptance checklist in `docs/V50-STABILIZATION.md` before treating V50 as device-verified.
