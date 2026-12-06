# OMNILIFE V13 — Approval-Gated JARVIS Action Engine

Version: 13.0.0  
Base: V12.0.0 deployment commit 2b6ad3573ab28f439b8ab24b243a5c2c045abda3

## Scope
- Turn natural-language task requests into typed, reviewable task proposals.
- Support both local deterministic parsing and structured Gemini proposals.
- Add an approval gate before every task creation.
- Persist a local action receipt and provide safe undo for unchanged, not-started tasks.

## Action lifecycle
1. Intent extraction: local parser or Gemini returns a typed proposal.
2. Validation: title required, date normalized to local YYYY-MM-DD, priority allow-listed, proposal size capped.
3. Preview: show proposed title/date/priority and proposal source.
4. Approval: user explicitly taps Approve and save.
5. Commit: create tasks and action receipt in one IndexedDB transaction.
6. Recovery: allow undo only if each task still exists, remains Not started and has not been modified since creation; ask for confirmation before deleting.

## Security
- Gemini receives only the user-approved message text; no other local records are included.
- Never execute model-generated code, SQL, URLs or arbitrary operations.
- The only V13 mutation is task creation from a typed proposal.
- Finance, health, account, bulk and destructive operations are out of scope.
- User can always discard a proposal without writing anything.
- Audit receipts contain task IDs, titles, source and timestamps, never API keys.

## Storage
- Use the existing Dexie records table and setting record kind.
- No schema version bump.
- Task creation and receipt are atomic.
- Undo is transactional and only removes untouched JARVIS-created tasks.
- Preserve all prior data and local Gemini settings.

## Verification
- Typecheck, regression tests and production build.
- Test malformed Gemini JSON, empty task titles, invalid dates and unsupported priorities.
- Confirm no task writes occur before approval.
- Confirm failed transaction rolls back both tasks and audit receipt.
- Confirm undo refuses changed/completed tasks and preserves unrelated records.
- Confirm service-worker cache v19 and relative asset paths.
