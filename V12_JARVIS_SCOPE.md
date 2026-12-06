# OMNILIFE V12 — Conversational JARVIS

Status: Development milestone  
Version: 12.0.0  
Base: V11.0.0 deployment commit adcfb72b402fd21847da05b149cc47c8ebecdbd8

## Objectives
- Make JARVIS a real conversational assistant rather than a static voice command menu.
- Reuse the Gemini API key and model already entered locally in Nutrition AI settings.
- Require explicit per-request approval before sending any user message to Gemini.
- Restore recent conversations from local IndexedDB.
- Initiate an evening tomorrow-planning prompt and include tasks, appointments, activities, workouts and tracked habits in the planning dialogue.

## Privacy contract
- Gemini receives only the exact text the user submitted for that request. No app records are attached in this milestone.
- Never send the API key in a prompt, conversation record, audit record, diagnostics or repository file.
- Do not invoke Gemini unless the user checks the disclosure and taps Ask Gemini.
- Local deterministic commands continue to work without an API key or network.
- A Gemini response is conversational text only; it cannot execute code, database operations, URLs or mutations.

## Planning and accountability
- Evening planning prompt runs only during the configured active window and is persisted once per target date.
- The user can begin a planning dialogue from the prompt or command centre.
- Task proposals remain drafts until explicit approval.
- Tracked habit names are surfaced as context for the user's planning decision; the assistant does not silently mark habits complete.
- Random task/habit check-ins remain bounded by configured time windows, snooze and cadence.
- The scheduler runs while OMNILIFE is active/visible. Closed-app background delivery remains best-effort and is not guaranteed.

## Data and compatibility
- Reuse existing IndexedDB `setting` records for JARVIS messages and preferences.
- No IndexedDB schema version bump.
- Preserve all V10/V11 records, internal backups and local Gemini configuration.
- Service worker cache advances to v18 to refresh the V12 app shell.

## Release verification
- TypeScript typecheck, regression tests and production build must pass.
- Verify relative GitHub Pages base paths and service-worker registration.
- Verify local commands function offline and Gemini is not called without per-request consent.
- Confirm the Gemini request body contains only the submitted text and does not include records or the key.
- Deploy only after the V12 PR passes CI.
