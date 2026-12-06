# Changelog

## 4.1.0 — On-device storage protection

- Added a Settings panel to inspect browser-provided site-storage usage and request persistent storage.
- Added graceful handling for unsupported APIs, denied requests and unavailable estimates; no local records are read for diagnostics.
- Kept the IndexedDB schema unchanged and retained JSON exports as the recovery mechanism.
- Validation: pending CI and GitHub Pages deployment.
