# OMNILIFE V15 — Voice Profiles and Command Chaining

Version: 15.0.0  
Base: V14.0.0 deployment commit 149c450fb634125512e6b260977028539ba814c7

## Scope
- User-selectable speech recognition language.
- Device-provided speech voice selection and response rate.
- Multi-task command chains that become one reviewable proposal batch.
- Graceful fallback for mic denial, unsupported recognition and missing device voices.

## Voice lifecycle
- Microphone is activated only by a deliberate Talk button.
- Recognition is one-shot; stop/cancel and unmount abort the active recognizer.
- Recognition language is user-configurable and stored locally.
- Speech synthesis selects the chosen device voice when available, otherwise a matching language voice, otherwise browser default.
- Stop audio cancels speech synthesis.
- No background microphone, hidden listening or always-on wake-word implementation.

## Command chaining
- Natural-language commands separated by “then” can produce multiple task proposals.
- Each proposal is normalized to local date and allow-listed priority.
- The entire chain is previewed as a batch.
- No task is written until the user approves.
- The V13 transaction, action receipt and safe undo path remain in force.

## Offline and permission fallback
- Local task and memory commands work without Gemini.
- If microphone permission is denied or browser recognition is unsupported, text entry remains available.
- If Gemini is unavailable, the UI retains local command functionality and surfaces a clear error.
- Speech synthesis availability and installed language packs vary by device/browser.

## Storage and verification
- Voice preferences reuse the existing `jarvis-preferences` setting record.
- No IndexedDB schema migration.
- Verify language and voice preferences persist, chained tasks are proposed correctly, no mutation occurs before approval, and the PWA cache updates to v21.
