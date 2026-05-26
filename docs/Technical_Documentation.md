# Technical Documentation — VeraBelle / GUIRIT_APPDEV

## Overview
This document covers installation, setup, and developer notes for the VeraBelle ecommerce app.

## Prerequisites
- Node.js 18+, npm or yarn
- Java JDK 11+ and Android SDK
- PHP 8.1+, Composer, Symfony 6.x
- MySQL or MariaDB

## Local Setup (Backend)
1. Clone repository and install composer dependencies:
   ```bash
   composer install
   ```
2. Copy `.env.local.example` to `.env.local` and configure database credentials and `PAYMONGO_SECRET` / `PAYMONGO_PUBLIC` keys.
3. Run database migrations and fixtures.
4. Serve the app locally (Symfony dev server or PHP built-in server):
   ```bash
   # using Symfony CLI
   symfony server:start --port=8000
   # or built-in
   php -S 127.0.0.1:8000 -t public
   ```
5. If testing mobile redirect flows, expose local server via ngrok:
   ```bash
   ngrok http 8000
   # then set API_URL to https://<your-ngrok-id>.ngrok-free.dev in frontend .env
   ```

## Local Setup (Frontend)
1. Install JS deps:
   ```bash
   npm install
   ```
2. Update `.env` `API_URL` to the backend host (ngrok or production).
3. Run Android emulator / connect device and run:
   ```bash
   npm run android
   ```
4. For live debugging use Chrome devtools (React Native) via Metro.

## PayMongo Integration Notes
- Backend must create payment intents using the secret key. Frontend uses public key to create payment methods and attach.
- Return URL given to PayMongo must be publicly reachable (HTTPS). Pattern used in app: `API_URL + '/payment/paymongo/return?payment_intent_id=...'`.
- The backend should provide a public GET handler for `/payment/paymongo/return` that inspects intent and then deep-links to the app or provides a fallback page.

## Webhooks
- Implement PayMongo webhook endpoint to receive asynchronous payment updates and reconcile order states.
- Secure webhooks with signature verification if provided by PayMongo.

## Contributing
- Follow existing code style and TypeScript hints.
- Run unit tests and linters before PR.

