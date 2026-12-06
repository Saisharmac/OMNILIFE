# OMNILIFE V11 — JARVIS Personal Intelligence

Status: Architecture baseline  
Version: 11.0.0 (development line)  
Frozen rollback baseline: V10.0.0  
Baseline commit: 0377c3c462a9281f1cac00584216d2e8eb9df2ae

## Version governance

- V10.0.0 is frozen at the baseline commit above. Do not merge V11 work into the V10 line.
- `v10.0.0-frozen` is the rollback branch.
- `v11-development` is the active V11 development branch.
- V11 changes ship through reviewed pull requests and CI. Do not overwrite user data or change the IndexedDB database destructively.
- Keep the app's displayed version at 10.0.0 until the first V11 release candidate is ready; then change it to 11.0.0 as part of the release PR.

## Product choices

- Interface: hybrid (command-centre / holographic visual language with fast, practical module screens).
- Communication: voice-first, with persistent text/chat fallback and visible transcripts.
- Autonomy: approval-required for every data-changing action and all sensitive operations.
- Proactivity: proactive, with user-configurable quiet hours, check-in windows, frequency limits and pause controls.
- Runtime: local-first PWA, IndexedDB as source of truth, GitHub Pages static hosting.
- Gemini: API key is entered and retained locally in Settings; never commit it, transmit it to analytics, or place it in build-time environment variables.

## Experience architecture

1. JARVIS Command Centre
   - One conversational surface with push-to-talk, listen/thinking/speaking states, transcript, response playback, cancel, and text entry.
   - Context chips for Finance, Tasks, Habits, Goals, Fitness, Nutrition, Time and Knowledge.
   - Explain what context is being used before a sensitive or broad analysis.
2. Voice engine
   - Browser speech recognition where supported; feature-detect and provide graceful text fallback.
   - Speech synthesis for responses, user-selectable voice/rate, interrupt/stop controls.
   - No always-on wake-word promise. Listening starts only after a deliberate user gesture.
   - Voice transcripts are local by default; retention can be configured.
3. JARVIS orchestrator
   - Intent router -> context builder -> specialist domain service -> response composer.
   - Local deterministic tools handle calculations, queries, reminders and record operations.
   - Gemini handles natural-language reasoning, summarisation and planning only when enabled and approved.
   - Structured tool proposals, never arbitrary generated JavaScript or SQL.
4. Action engine
   - Propose -> preview exact changes -> user approval -> validate -> commit transaction -> audit receipt.
   - Create/update tasks, habits, goals, plans, nutrition logs, journal entries and finance records through existing domain services.
   - Destructive, bulk, financial, export, import and privacy actions always require explicit confirmation.
   - Every mutation is idempotent where practical and has an undo/reversal path where safe.
5. Memory engine
   - Profile memory: explicitly approved stable preferences.
   - Episodic memory: dated events and completed plans.
   - Operational memory: active goals, routines, commitments and current projects.
   - Knowledge memory: user-authored notes and imported references.
   - Store locally, show provenance/date, support edit/delete/export, and never infer a permanent fact from one conversation.
6. Specialist agents
   - Productivity & planning; Habits & accountability; Finance; Fitness; Nutrition; Learning & knowledge.
   - Specialists return typed findings and proposed actions to the orchestrator; no specialist bypasses approval gates.
7. Proactive scheduler
   - Local event queue and due-check evaluator run on app open, while app is active, and on supported notification opportunities.
   - Browser/PWA background execution is best-effort, not guaranteed. Do not promise precise random-time delivery while the app is closed.
   - Notifications require permission and must respect quiet hours, daily caps, snooze and pause.

## Daily planning and accountability loop (core V11 feature)

### Tomorrow planning
- Evening check-in asks what tasks, appointments, activities, habits, workouts and personal priorities should happen tomorrow.
- Offer to carry forward unfinished items, but never silently duplicate or reschedule them.
- Convert natural-language answers into a proposed day plan with time blocks, priorities, estimated duration and linked habits.
- Detect conflicts and overloaded days; ask the user to approve the final plan.
- Persist the plan locally and show it in Plan / Tasks / Habits.

### During-day follow-through
- Generate check-in opportunities from the approved plan: after a planned activity window, at configurable intervals, and at selected randomised times within user-approved windows.
- Example prompts: “Did you finish your morning walk?”, “Have you completed the report?”, “Did you take a break and drink water?”
- Ask one question at a time. Responses: Done, Partly done, Not done, Snooze, Reschedule.
- “Done” updates the linked task/habit only after clear intent; ambiguous voice responses are clarified.
- “Partly done” captures progress; “Not done” asks whether to reschedule, skip or leave open.
- Avoid nagging: per-item cooldown, global daily cap, quiet hours, snooze, pause for today and user-controlled frequency.
- Randomness is bounded and explainable: only within configured windows and only for items with a due/check-in rule. Never interrupt during quiet hours.
- Missed check-ins are not treated as failure and do not auto-mark tasks incomplete or complete.

### Evening closeout
- Summarise completed, partial, missed and deferred items.
- Ask what should carry forward and capture blockers or lessons.
- Prepare tomorrow's planning conversation.
- Weekly review aggregates trends locally and can optionally use Gemini after approval.

## Data model additions (non-destructive)

Use additive IndexedDB stores or versioned records, with migrations that preserve all existing stores and records:
- `jarvis_conversations`: conversation id, timestamps, role, text/transcript, context refs, local retention metadata.
- `jarvis_memory`: memory id, type, content, source, confidence, created/updated dates, approval state.
- `daily_plans`: date, plan items, time windows, priority, estimate, source, approval state.
- `accountability_events`: item ref, due window, scheduled time, delivered time, outcome, snooze, next eligible time.
- `jarvis_action_proposals`: typed operation, target refs, before/after preview, status, expiry.
- `jarvis_action_audit`: proposal id, approval, mutation receipt, undo metadata, timestamp.
- `jarvis_preferences`: voice, language, quiet hours, check-in windows, caps, randomisation range, notification settings.

Migration rules:
- Inspect current DB version and schema before implementation.
- Never clear or recreate the database.
- Use additive migrations and defaults; preserve existing records and local Gemini settings.
- Include backup-before-migration guidance, migration tests, rollback-safe schema strategy and import/restore tests.
- Never store Gemini key in conversation history, logs, audit payloads or exported diagnostics unless the user explicitly exports settings.

## Privacy and AI governance

- Local calculations and ordinary record queries should not require Gemini.
- Before a Gemini request, show the data categories being shared and request approval for that action.
- Minimise payloads; send only the specific context needed. Exclude raw financial account identifiers, private journal text and unrelated records by default.
- Never execute model-generated code, arbitrary URLs, database queries or shell commands.
- Log approvals and action receipts locally. User can inspect and clear AI conversation/memory data independently from core life records.
- Provide a global JARVIS pause switch and per-domain permissions.

## V11 implementation sequence

### V11.0 — Foundations
- Freeze baseline branch; create V11 branch.
- Add architecture contracts, typed intent/action schemas, feature flags and test harness.
- Audit current IndexedDB schema, domain services, navigation and Gemini settings before touching runtime code.

### V11.1 — JARVIS shell and voice
- Hybrid Command Centre, push-to-talk, speech recognition/synthesis, transcript, interruption and fallback.
- Local conversational session; Gemini adapter reuses locally configured key/model.
- No record mutation yet.

### V11.2 — Daily planner and accountability
- Tomorrow planning conversation, approved daily plan, habit/task linking.
- Due-window scheduler, bounded random check-ins, snooze/quiet hours/caps.
- Outcomes update existing task/habit services only through confirmation.

### V11.3 — Action engine
- Typed proposals, previews, approval gates, transactional writes, audit trail and safe undo.
- Start with task/habit/plan actions; then nutrition and other domains.

### V11.4 — Memory and specialist agents
- Local memory review controls, provenance, expiry and deletion.
- Specialist routing across existing domain services; grounded answers with source records.

### V11.5 — Proactive intelligence
- Morning briefing, upcoming commitments, overdue follow-through, evening closeout and weekly review.
- Notification support where browser/platform allows; app-active scheduler always available.

### V11.6 — Hardening and release
- Migration/restore tests, offline tests, permission tests, voice fallback tests, action safety tests, performance and accessibility.
- Update service-worker cache version and app version only in the V11 release PR.
- CI, production build, GitHub Pages deploy, smoke test on Android Chrome, then tag/release 11.0.0.

## Acceptance criteria

- V10 frozen branch remains untouched and can be checked out/deployed as rollback.
- Existing IndexedDB data and locally entered Gemini key survive V11 upgrades.
- User can plan tomorrow by voice or text and approve the plan.
- Check-ins occur only in user-approved windows while runtime capabilities permit; no false promise of closed-app background execution.
- Done/partial/not-done responses update the correct linked records only after approval.
- User can pause JARVIS, snooze, configure quiet hours and control check-in frequency.
- No Gemini key appears in repository, build artifacts, logs or telemetry.
- Every mutation has a preview, approval record and safe recovery path.
- CI, build, migration, regression and Android PWA smoke tests pass before release.
