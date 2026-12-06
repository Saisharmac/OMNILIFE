# V50 — Ten-Pass Whole-App Stabilisation Audit

Baseline: **50.0.0**  
Audit branch: `maintenance/v50-ten-pass-app-audit`  
Policy: defect correction only. No new product features, no new navigation surfaces, no IndexedDB schema migration, no version bump.

## Audit approach

This is a 100-point review matrix across ten application areas. Source review covered the core shell, data layer, finance and nutrition domains, task/calendar/review flows, OMNI actions, training/recovery calculations, PWA shell, and the interactive components that consume those domains. Automated checks are required before merge. A source review is not represented as a substitute for real Android acceptance testing.

## Ten audit passes (100 review points)

### 1. Application shell, navigation and interaction
1. App boot and root mounting
2. React error boundary and recovery state
3. Primary navigation destinations
4. More-area destinations
5. Browser back/forward page history
6. Global OMNI keyboard shortcut
7. Command palette command routing
8. Record search result routing
9. Quick Capture form opening
10. Modal save/close state and busy handling

### 2. Local persistence, backup and data integrity
11. IndexedDB schema and existing stores
12. Record identity preservation on edit
13. Created/updated timestamp handling
14. Local-first record writes
15. Backup export shape
16. Backup validation before import
17. Merge vs replace confirmation
18. API credential exclusion from export
19. Local credential preservation on restore
20. Pre-change snapshot and rollback flow

### 3. Finance calculations and workflows
21. Integer-paise conversion precedence
22. Account opening balance treatment
23. Income balance effects
24. Expense balance effects
25. Transfer principal exclusion from income/expense
26. Transfer fee treatment
27. Account rename references
28. Account deletion dependency checks
29. Investment value and cost input validation
30. Loan liability and payoff assumptions

### 4. Nutrition and supplement calculations
31. Label calories vs macro-derived energy
32. Unknown energy preservation
33. Blank nutrient handling
34. Invalid and negative nutrient handling
35. AI serving quantity validation
36. Gram/millilitre scaling basis
37. Food-library serving basis
38. Meal-template nutrient aggregation
39. Supplement dose and label values
40. Drink sugar and incomplete-entry accounting

### 5. Tasks, plans, recurrence and sorting
41. Due date vs scheduled date distinction
42. Legacy time-only start fallback
43. Stable sorting and missing dates
44. Recurrence anchor semantics
45. Recurrence completion reset
46. Recurrence idempotency key
47. Daily plan inclusive date range
48. Daily plan progress preservation
49. Duplicate daily allocation reconciliation
50. Task master deletion safety

### 6. Calendar, daily review and weekly review
51. Multi-day event visibility
52. Multi-day task visibility
53. Archived allocation visibility
54. Daily review scheduled-task inclusion
55. Daily review event inclusion
56. Weekly review scheduled-task inclusion
57. Weekly review allocation de-duplication
58. Weekly review multi-day event inclusion
59. Overlapping journal interval accounting
60. Week/day allocation scope consistency

### 7. OMNI actions, privacy and data access
61. Food capture uses active catalogue entries
62. Food serving verification
63. Food nutrient completeness gate
64. Alias target exact-match rules
65. Archived alias target rejection
66. Alias target revalidation at execution
67. Explicit confirmation for sensitive actions
68. Idempotency protection
69. Action audit receipt verification
70. Local-search category allowlist and redaction

### 8. Training, recovery and life insights
71. Most-recent resistance session timing
72. Most-recent cardio session timing
73. Training-load decay window
74. Nutrition support calculation inputs
75. Hydration unit conversion
76. Supplement completion evidence
77. Daily insight incomplete-nutrition reporting
78. Cross-life finance precision
79. Reflection overdue vs scheduled task semantics
80. Historical trend date boundaries

### 9. PWA, offline and deployment
81. App-scoped service-worker registration
82. Versioned shell cache
83. Network-first navigation fallback
84. Cached hashed asset strategy
85. Old cache cleanup
86. Offline reload after first successful load
87. GitHub Pages base-path compatibility
88. Manifest start URL and scope
89. Notification click navigation
90. Remote AI request separation from local storage

### 10. Mobile interaction and accessibility
91. Touch-target and mobile layout review
92. Scroll containment in long workspaces
93. Modal close and escape behaviour
94. Form labels and accessible names
95. Button accessible labels
96. Pressed/selected state communication
97. Keyboard navigation and focus visibility
98. Reduced-motion preference
99. Screen-reader announcements in OMNI
100. Contrast and text-size preferences

## Confirmed defects corrected in this pass

- Moved Gemini API keys out of request URLs and into the `x-goog-api-key` header for Nutrition Intelligence, the retained nutrition scanner request, and cross-life AI insights.
- AI food analysis now preserves unknown macro/micronutrient values instead of converting nulls to zero; missing meal totals remain unknown and partial totals are labelled.
- AI food quantity is validated before sending/using the requested serving.
- OMNI read-only local summaries preserve unknown values and use integer-paise values when available.
- Nutrition totals now flag blank, invalid, non-finite and negative core nutrient values as incomplete and exclude invalid values from totals.
- Recovery timing now uses the most recent resistance/cardio session rather than the oldest recent session.
- Daily and weekly reviews include scheduled tasks and multi-day events; weekly focus time merges overlapping journal intervals rather than double-counting them.
- Weekly/daily plan allocation de-duplication is scoped to the selected day/week.
- Task planned-today counts only suppress a plan master when an allocation exists on that same day.
- Budget intent summaries use the canonical stored integer-paise limit.
- OMNI food capture and alias preparation reject archived foods; alias execution rechecks the target is still active.
- Task board date scopes fall back to the due date when a legacy start field contains only a time.
- Daily-plan reconciliation archives duplicate active allocations for the same date while preserving their progress.
- Archived allocations are hidden from active calendar/home/triage views; deleting a plan master with active allocations is blocked until the plan is archived.
- Account deletion is blocked when investments still reference the account.
- Account rename updates linked transaction and goal display labels while avoiding ambiguous legacy name-only links.
- Home finance charts use integer-paise conversions; home nutrition totals exclude invalid negative values.
- Cross-life insights use shared nutrition completeness and paise-accurate income/expense totals.
- Manual investment, loan, food, drink and supplement inputs reject invalid negative values; supplement dose must be positive.
- Manual loan records validate principal/outstanding/interest/EMI, and non-monthly loan schedules no longer receive a misleading monthly payoff estimate.
- Negative loan liabilities are prevented from inflating net worth.

## Explicit limits

- The request to find “100 bugs” is not treated as a quota. The 100 items above are audit checkpoints, not 100 claimed defects. Only reproducible or code-proven defects are counted as fixes.
- GitHub CI cannot prove that every button works on the user's physical Android device, that local IndexedDB data survives a real device update, or that offline behaviour works on every browser version.
- Barcode/official food database integrations, bank feeds, external calendar sync, encrypted vault and guaranteed background notifications remain separate investments and are not added here.

## Merge gate

Keep `package.json` at `50.0.0`; do not change IndexedDB schema. Merge only after TypeScript verification, full regression tests and production build pass. Confirm GitHub Pages deployment. Then complete the Android acceptance checklist in `docs/V50-STABILIZATION.md`.
