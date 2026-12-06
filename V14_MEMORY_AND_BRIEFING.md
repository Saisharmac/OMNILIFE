# OMNILIFE V14 — Local Memory and Daily Intelligence

Version: 14.0.0  
Base: V13.0.0 deployment commit 58bc938877eb938a084d39b8eab3a2478b91b3f7

## Scope
- User-controlled local memory with review, approval, search and deletion.
- Daily briefing built from local task, event and habit records.
- Optional inclusion of selected local memories in a Gemini request, off by default.

## Memory model
- Memory items are ordinary IndexedDB setting records with title `jarvis-memory-item`.
- Each item stores text, category, source and approved timestamp.
- A memory is created only after the user explicitly approves a draft.
- Memory search is local and keyword-based.
- Deletion requires an explicit confirmation.
- Memories are never silently inferred from conversations.

## Gemini privacy
- Default Gemini request contains only the exact submitted user message.
- A separate opt-in toggle may include up to five saved local memory snippets.
- The per-request approval checkbox describes the selected payload.
- No finance, journal, task, health or other records are included by this memory toggle.
- API key remains in the existing local Nutrition AI settings record and is never included in prompts or logs.

## Daily briefing
- Summarises overdue tasks, tasks due today, today's events and pending habits.
- Provides spoken playback and dismiss-for-today.
- Uses local records only; no Gemini request is needed.
- Briefing dismissal is stored locally by date.

## Compatibility and verification
- No IndexedDB schema version bump or destructive migration.
- Preserve all previous local records, backups and Gemini settings.
- Typecheck, tests and production build.
- Verify memory approval/deletion, keyword search, Gemini consent payload and daily briefing calculations.
- Update service worker to cache v20.
