# OMNILIFE V50 — Commercial Product Audit & Completion Plan

Audit date: 7 December 2026  
Target: OMNILIFE V50 — a coherent, stable, local-first personal operating system, not a sequence of cosmetic version bumps.

## Product thesis

OMNILIFE should be a calm personal command center. Its differentiator is not the number of modules; it is that a single local record can participate in several useful views without re-entry: a task can be planned on the calendar, time can be journalled against the day, food can be reused from a personal catalogue, supplements can contribute known nutrition, and finance/health insights can be calculated from transparent source records.

Hard constraints retained:
- GitHub Pages serves static assets only; personal records remain in browser IndexedDB.
- No required account, cloud database or background sync. Manual JSON export/import remains the portability mechanism.
- Gemini remains optional, configured locally, and any transmission must be explicit and approved.
- Financial changes, destructive actions, historical edits and sensitive data transmission require confirmation.
- Preserve existing IndexedDB records and backups; any schema evolution must be additive and tested.

## Ten-pass audit

### Pass 1 — Market positioning and category benchmark
Compared the product expectations surfaced by Todoist's calendar/filter model, TickTick-style combined task/habit/focus workflows, Sunsama/Motion-style timeboxing, Cronometer's custom meals/recipes and nutrient diary, and MacroFactor's searchable/pinned personal food library, custom foods, per-100g/per-100ml basis and create-and-add flow.
Finding: OMNILIFE has broader module coverage than focused competitors, but it currently makes users navigate too many specialist surfaces to do ordinary actions. The product should borrow their best workflow patterns, not replicate their feature count.
Evidence: Todoist calendar layouts and saved filters (official help); Cronometer custom meals/recipes, custom foods and nutrient diary (official product/help); MacroFactor personal food library, favorites, custom foods and serving-basis controls (official help); USDA FoodData Central data provenance and API documentation.

### Pass 2 — Navigation and cognitive load
Current mobile shell already has six primary destinations and a More area. NutritionPlus then adds seven additional tabs, including Food Scanner while a separate Food Intelligence Studio is also embedded on the Nutrition page.
Finding: duplicated navigation and duplicate capture surfaces increase cognitive load. Consolidate NutritionPlus into Food, Library, Supplements, Activity and Progress. Keep specialist detail behind contextual sections rather than adding more top-level modules.

### Pass 3 — Food capture and reusable catalogue
Current everyday snack capture writes only a diary entry; it does not save a reusable food. AI analysis can log food entries but does not promote the reviewed result to a catalogue record. The food catalogue already exists as kind='food' and the record UI already supports invoking a saved food, but NutritionPlus does not expose a useful searchable/pinnable library.
Finding: the catalogue must become the reusable source of truth. Saving a snack or reviewed search/photo result should create/update a catalogue item and diary entry; users should be able to pin, inspect provenance/macros/portion and log it again.

### Pass 4 — Nutrition arithmetic and unknown data
Current manual snack capture converts an empty calories field to 0. Current supplement definitions, dose records and preset paths force zeroCalorie=true and calories=0. That is false for protein-containing powders and misleading for products whose label data is unknown.
Finding: use declared label calories first; otherwise derive an estimate from available macros using 4 kcal/g protein, 4 kcal/g carbohydrate and 9 kcal/g fat. Do not count sugar again because it is included in total carbohydrate. Missing label and macro data must remain unknown, not be silently converted to zero. Label values override estimates. Keep provenance on each saved item and dose.

### Pass 5 — Task, calendar and time semantics
V47–V49 established explicit deadline vs scheduled time, recurrence anchors, daily plan allocations and archive-with-progress. These concepts must remain separate: due date is a deadline, scheduled start/end is a time block, estimated effort is planned work, actual time is logged work. Calendar must show work blocks, not duplicate master obligations; archived allocations must not inflate active counts.

### Pass 6 — Finance correctness
Finance calculations use integer paise, stable account IDs and separate transfer principal from expense; transfer fees are expenses. Remaining commercial checks: reconcile imported legacy account references, ensure transfers never inflate income/expense totals, prevent ambiguous account name matches, keep budget month/category scope explicit, and distinguish manual investment valuations from realized cash flows. No automatic bank scraping or money movement should be implied.

### Pass 7 — Cross-module consistency
The same date, amount, duration, status and nutrition fields should have one canonical calculation helper. Dashboard, calendar, Insights, History and OMNI should read shared domain functions rather than reimplementing business rules. A record's ID remains its stable identity; linked records should use IDs rather than names.

### Pass 8 — Privacy, safety and local-first resilience
Local-first is a product advantage but browser storage is not encrypted merely because it is local. API keys must be excluded from exports, secrets must remain on-device, and Gemini requests must show what is sent and ask approval. Service-worker updates must not delete IndexedDB data. JSON backups need validation, duplicate-ID checks, merge/replace previews and recoverable snapshots.

### Pass 9 — Accessibility, Android and interaction quality
Every primary action must be reachable on a phone without horizontal overflow, tiny targets or nested navigation mazes. Inputs need units and sensible bounds. Empty states should teach the next action. Sort and filter controls must be deterministic and must never mutate stored records. Respect reduced motion and keyboard/screen-reader labels.

### Pass 10 — Reliability, tests and release discipline
A release is complete only when TypeScript, domain tests, production build and Pages deployment all pass. High-risk domain calculations need focused tests and cross-module regression tests. Use a single V50 product milestone after fixing real defects; no artificial V50.1/V50.2 version ladder.

## V50 scope implemented in this release
- Consolidate NutritionPlus navigation and remove the duplicate scanner tab (the Food Intelligence Studio remains the single AI analysis surface).
- Make the personal food catalogue searchable, pinned, detailed and directly loggable.
- Promote manually entered snacks and reviewed AI food analysis into reusable catalogue entries with source, serving and nutrient metadata. Multi-food AI analyses also produce a pinned meal block linked to its ingredient records for one-tap repeat logging.
- Derive missing calories from available protein/carbohydrate/fat values, while preferring label energy and preserving unknown values. Partial food/drink/supplement records are marked as incomplete in daily totals rather than presented as fully specified nutrition.
- Stop asserting every supplement is calorie-free. Store label nutrition per dose and add a nutrition diary entry only when energy/macros are known.
- Improve deterministic sorting and protect stable ordering.
- Add regression tests for energy calculations, reusable food flow and sorting.

## Explicitly not claimed as complete
- External calendar two-way sync, barcode scanning, background execution guarantees, encrypted local vault, automated bank feeds and clinical-grade nutrition accuracy are not delivered by a static local PWA simply because a roadmap mentions them.
- USDA FoodData Central API calls require a data.gov key; never place a private key in a public GitHub Pages bundle. A future connector must be user-configured locally or use a safe proxy that does not violate the no-cloud-data constraint.
- AI photo estimates are estimates, not verified label or laboratory values. Keep confidence, assumptions and source visible.

## Research references
- Todoist calendar layout: https://www.todoist.com/help/todoist/features/use-the-calendar-layout-in-todoist
- Todoist filters: https://www.todoist.com/help/todoist/features/introduction-to-filters-V98wIH
- Cronometer food tracking: https://cronometer.com/features/track-food.html
- Cronometer custom foods: https://support.cronometer.com/hc/en-us/articles/360018240312-Create-a-Custom-Food
- MacroFactor food library: https://help.macrofactorapp.com/en/articles/215-how-to-log-food-in-macrofactor
- MacroFactor custom food: https://help.macrofactorapp.com/en/articles/5-create-and-add-a-custom-food
- USDA FoodData Central data documentation: https://fdc.nal.usda.gov/data-documentation/
- USDA FoodData Central API guide: https://fdc.nal.usda.gov/api-guide/
- FDA calories on labels: https://www.fda.gov/food/nutrition-facts-label/calories-nutrition-facts-label
- FDA protein energy reference: https://www.accessdata.fda.gov/scripts/Interactivenutritionfactslabel/assets/InteractiveNFL_Protein_October2021.pdf
- NIH Office of Dietary Supplements label FAQ: https://ods.od.nih.gov/HealthInformation/ODS_Frequently_Asked_Questions.aspx
