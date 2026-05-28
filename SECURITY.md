# SECURITY

This document summarizes security best-practices and notes for this project.

## Tokens and Authentication
- Use HTTPS for all API traffic. Ensure `API_URL` points to `https://` in production.
- Treat bearer tokens as secrets. Persist tokens in secure storage (Android: EncryptedSharedPreferences / KeyStore; iOS: Keychain). Avoid AsyncStorage for long-term token storage in production.
- Rotate tokens on logout and expiry. Implement server-side token revocation if possible.

## WebSocket (WS/WSS)
- Use `wss://` for production WebSocket connections. Do not send sensitive data as query params; prefer an Authorization header during the WS handshake if your server supports it.
- If a token must be sent as a query param (current client uses `?token=`), ensure the token has a short lifetime and the connection is TLS-protected.
- Validate tokens server-side on every WS connection and revalidate periodically for very long-lived sockets.

## Firebase Cloud Messaging (FCM)
- Store FCM tokens only to deliver push messages from the backend. Do not expose FCM tokens publicly.
- Respond to `onTokenRefresh` events and update the server with new tokens.

## APK Signing & Release
- Keep signing keys and keystore files out of the repository. Use CI/CD secret storage for automated signing.
- Verify signed APKs using `apksigner verify --print-certs` (Android Build Tools). See `scripts/verify_apk_signature.ps1` for an automated check.

## Network Security
- Enforce TLS (HTTPS/WSS) on all servers. Disable plain HTTP in production.
- Validate all inputs server-side. Do not rely on client-side validation.

## Data Protection & Storage
- Avoid storing personally-identifiable information (PII) unencrypted on the device.
- Mask or scrub sensitive values in crash logs and analytics.

## Code & Build Hygiene
- Never commit `.env` files or private keys to source control.
- Enable code minification/obfuscation for release builds (ProGuard/R8, Hermes where applicable).

## Incident Response
- Have a revocation and rotation plan for compromised tokens/keys.

If you want, I can turn this into a short checklist `SECURITY_CHECKLIST.md` for releases.
