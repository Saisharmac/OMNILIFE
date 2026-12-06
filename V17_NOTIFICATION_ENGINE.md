# OMNILIFE V17 — Proactive JARVIS Notifications

Version: 17.0.0  
Base: V16.0.0 deployment commit 7291c2b0f01ed06e93d00c713306ebe9868ed5c1

## Objectives
- Surface task, habit and evening-planning check-ins when the PWA is backgrounded.
- Let users explicitly grant browser notification permission.
- Route notification clicks back to the JARVIS Command Centre.

## Notification behavior
- Notifications are optional and disabled until the user grants permission and enables them in JARVIS.
- In-app prompts remain the primary fallback.
- Notifications are sent only for existing scheduled JARVIS check-ins.
- Notifications are suppressed while the page is visible to avoid duplicate interruptions.
- Notification clicks focus an existing window and send an OPEN_JARVIS message; if no window exists, open the app with `?open=jarvis`.
- Service worker handles notificationclick and closes the notification.

## Platform limitations
- Browser timers may be throttled when backgrounded.
- If the user closes the PWA/browser or the OS suspends it, local JavaScript may not run.
- This feature does not provide server push or guarantee closed-app delivery.
- Permission and notification support vary by browser, Android version and installed PWA mode.

## Privacy
- No remote push service or cloud account is introduced.
- Notification content contains only the task/habit title or generic planning prompt.
- Notification preference is stored in existing local JARVIS settings.
- No database schema migration.

## Verification
- Typecheck, tests and production build.
- Verify notification permission denied/unsupported paths.
- Verify showNotification uses the service-worker registration.
- Verify notification click focuses existing app and opens JARVIS route when no app is open.
- Verify visible app uses in-app notice without duplicate OS notification.
- Service-worker shell cache advances to v23.
