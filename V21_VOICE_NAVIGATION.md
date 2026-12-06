# OMNILIFE V21 — Voice-Controlled App Navigation

Version: 21.0.0  
Base: V20.0.0 deployment commit 49efe444cdabff88b91d0317d0b60cc9e7270a6a

## Scope
- Allow JARVIS to navigate between existing OMNILIFE workspaces through voice or text.
- Add direct touch shortcuts in the JARVIS Command Centre.
- Keep navigation separate from data-changing action permissions.

## Supported destinations
- Home / Dashboard
- Finance / Money
- Calendar / Plan / Schedule
- Tasks / Task list
- Ideas / Idea vault
- Nutrition / Food
- Journal
- Insights / Reports
- Settings
- More
- Habits
- Templates
- Inbox
- Weekly Review
- JARVIS / Command Centre

## Interaction
- Natural-language route command pattern: “Open [destination]”, “Go to [destination]”, “Show me [destination]”, “Switch to [destination]”.
- JARVIS speaks a short confirmation and navigates to the selected workspace.
- Direct navigation is a read-only UI action; it does not change records and does not require a mutation approval.
- Unrecognised destinations fall through to normal JARVIS command handling.
- Quick navigation buttons remain available when speech recognition is unavailable.

## Compatibility
- Uses existing AppPage navigation stack.
- No IndexedDB schema migration.
- Service-worker shell cache advances to v27.
