# OMNILIFE V16 — Context-Aware JARVIS Specialists

Version: 16.0.0  
Base: V15.0.0 deployment commit 8852b9b6b03d20a09d9a4bc91dcdc8415044d1b6

## Objectives
- Make Gemini replies more useful through explicit specialist focus modes.
- Let the user choose which aggregate local context categories are shared for a single request.
- Show the exact context values before submission.
- Preserve local-first storage and approval-first task actions.

## Specialist modes
- General
- Productivity
- Finance
- Nutrition
- Learning
- Strategy

The selected mode changes the assistant's response focus only. It does not grant extra permissions or authorize data access.

## Optional context categories
All off by default:
- Saved memories: up to five user-approved memory snippets.
- Productivity: counts of open/overdue/due-today tasks, today's events and pending habits; no task titles or notes.
- Finance: current-month aggregate income and expenses; no account names, transaction IDs, categories or individual transactions.
- Nutrition: today's aggregate logged meal count, calories and macros; no food notes or medical records.

## Consent contract
- User must select the categories and approve the exact message/context combination for each Gemini request.
- Changing the message, specialist mode or any context toggle resets approval.
- Show a preview of selected aggregates before sending.
- Do not transmit unselected context or other records.
- API key remains in the existing local Nutrition AI setting and is never included in the prompt.
- Gemini returns conversational text and typed task proposals only; it cannot execute arbitrary code or database operations.

## Compatibility
- All context is assembled from existing IndexedDB records at request time.
- No new store or schema migration.
- Preserve all prior local data, backups and Gemini settings.
- Service worker cache advances to v22.

## Verification
- Typecheck, regression tests and production build.
- Confirm all context toggles default off.
- Confirm message/mode/toggle changes reset approval.
- Confirm exact context JSON contains only selected categories.
- Confirm local commands work offline and Gemini is not called without approval.
