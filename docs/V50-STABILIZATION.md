# V50 Stabilisation Log

Baseline: **OMNILIFE 50.0.0**  
Started: 7 December 2026  
Policy: maintenance only; no V51/V52/V53 feature-count releases.

## Stabilisation rules

- Keep the product version at 50.0.0. A maintenance fix does not create a new product feature release.
- Do not add modules or navigation surfaces during this period.
- Fix only reproducible defects or correctness gaps supported by code review, tests, or real-device reports.
- Preserve the existing IndexedDB schema, record IDs, local credentials, and backup history.
- Treat GitHub Actions as automated evidence, not a substitute for real Android usage.
- Keep external food databases/barcodes, two-way calendar sync, encrypted vault, background execution guarantees, and bank feeds as separately scoped investments.

## Confirmed findings and maintenance corrections

### 1. About screen reported the wrong app version

Finding: package metadata and the V50 changelog declared 50.0.0, but Settings > About still displayed 48.0.0. The onboarding completion metadata also retained the old internal version marker.

Correction: align the About label and onboarding metadata with the frozen 50.0.0 baseline. No user data is changed.

### 2. Budget dashboard ignored integer paise when present

Finding: the main app's budget summary derived its limit only from the decimal `limit` field, while finance summaries elsewhere already used `toMinor(limit, limitMinor)`. A record carrying a canonical integer `limitMinor` could therefore show a different limit in the main dashboard than in OMNI.

Correction: use the same stored-minor-unit precedence in the main budget summary and add a regression assertion. This is a calculation-consistency fix, not a new feature.

## Real-device acceptance checklist

These checks require use on the actual Android device and cannot be truthfully marked complete by desktop CI:

- [ ] Install/update from the GitHub Pages origin; reload once online and confirm the V50 shell updates.
- [ ] Close and reopen the installed PWA; confirm local records remain present.
- [ ] Create, edit, search, pin and repeat-log a food; compare serving-scaled calories and macros with the saved basis.
- [ ] Log a supplement with label calories and macros; verify it contributes once. Log one with unknown nutrition; verify it is marked incomplete rather than silently treated as zero.
- [ ] Create an expense, an internal transfer with a fee, and a category budget; verify income, expense, account balances and budget usage independently.
- [ ] Export a JSON backup, inspect that credentials are absent, restore into a test profile, and verify record counts and links.
- [ ] Use the app offline after a successful online load; confirm local records are readable and no action falsely reports a remote sync.

Record device/browser, steps, expected result, actual result and screenshots (with private data removed) for any defect.

## Release gate

A maintenance PR may be merged only after TypeScript, all unit tests, production build, and GitHub Pages deployment pass. Keep the version at 50.0.0 and do not change IndexedDB schema unless a separately reviewed, additive migration is unavoidable.
