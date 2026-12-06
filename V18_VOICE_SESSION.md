# OMNILIFE V18 — Bounded Hands-Free JARVIS Voice Sessions

Version: 18.0.0  
Base: V17.0.0 deployment commit bf55a837b2b3e2551d5af9458dcf8e806ee379d9

## Experience
- One-shot Talk to JARVIS remains available.
- New Start voice session explicitly starts a hands-free conversational loop.
- After each user utterance, JARVIS processes the command and speaks a response, then resumes listening.
- Session has a five-minute maximum duration and a visible active state.
- User can stop the session at any time; Stop audio also aborts recognition and synthesis.
- No background or always-on wake word; session begins only after a deliberate user action.

## Tomorrow planning dialogue
- “Plan tomorrow” begins the planning flow.
- If no task list is included in the first utterance, JARVIS asks for tasks, appointments, activities, workouts and habits.
- The next utterance is parsed into a proposal batch.
- All proposals remain drafts until explicit approval.
- No task or habit records are silently changed.

## Lifecycle and fallback
- Recognition is one-shot per utterance and restarted after speech synthesis ends.
- Recognition and speech synthesis are cancelled on component teardown.
- Microphone permission denial ends the session and explains the fallback.
- Unsupported speech recognition leaves text entry available.
- Speech synthesis errors do not leave the microphone session running indefinitely.
- Five-minute session timeout stops all audio and recognition.

## Compatibility
- Reuses local voice preferences.
- No IndexedDB schema migration.
- Service worker shell cache advances to v24.
