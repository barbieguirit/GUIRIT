# Mobile App — 30pts Checklist

This checklist summarizes the deliverable items for the Mobile App portion of your assessment and where to find proof artifacts in this repository.

- **Signed APK:** `android/app/build/outputs/apk/release/VeraBelle-release-v1.0.1.apk`
- **APK signature report:** run `scripts/verify_apk_signature.ps1` to produce `signature-report.txt` next to the APK.
- **WebSocket realtime demo (client):** `src/utils/websocket.ts`
- **WebSocket demo server (for local testing):** `tools/ws-demo` (see README)
- **Local notifications:** `src/utils/notifications.ts`
- **Security notes:** `SECURITY.md`
- **Smoke test template:** `docs/SMOKE_TEST_TEMPLATE.md` — use this to record a smoke run.

Suggested proof items to include with submission:
- A short smoke-test log file (use the template) showing key flows passed.
- `signature-report.txt` from the verifier script.
- Screenshot of WS realtime message received in app and/or a device notification screenshot.
