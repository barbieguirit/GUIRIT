# Smoke Test Template

Purpose: quick sanity checks to confirm core app flows work after a build or deployment.

How to use:
- Run these steps manually or automate them in CI. Record results and any log snippets.

Test Run Metadata
- Date: 
- Tester: 
- Build/APK path: android/app/build/outputs/apk/release/VeraBelle-release-v1.0.1.apk
- App version: 

Smoke Tests

1) Launch App
- Steps: Install APK, open app.
- Expected: App starts, no crash, initial screen loads.
- Result: PASS/FAIL
- Notes / Logs:

2) Register (happy path)
- Steps: Open Register, enter email/password, submit.
- Expected: Registration succeeds, user redirected or sees confirmation.
- Result: PASS/FAIL
- Notes / Logs:

3) Login
- Steps: Use registered credentials to login.
- Expected: Login succeeds, token stored, navigates to Home.
- Result: PASS/FAIL
- Notes / Logs:

4) Browse Products
- Steps: Open Products screen and open a product detail.
- Expected: Products list loads, product details display images and price.
- Result: PASS/FAIL

5) Add to Cart and Checkout (happy path)
- Steps: Add product to cart, proceed to checkout, place order (use COD or test payment).
- Expected: Order created; success page shown; local notification shown.
- Result: PASS/FAIL
- Notes / Logs:

6) WebSocket realtime message
- Steps: With the app open, trigger a server-generated event or use WS demo to send a message.
- Expected: App receives WS `message` and updates UI (or shows in-app notification).
- Result: PASS/FAIL
- Notes / Logs:

7) Notifications (FCM/local)
- Steps: Trigger push via backend or check local notification after order placement.
- Expected: Notification shown, tapping opens app or emits event.
- Result: PASS/FAIL

Summary
- Overall result: PASS/FAIL
- Issues found: list
