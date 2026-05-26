# System Requirements — VeraBelle / GUIRIT_APPDEV

## Software Requirements
- Backend: PHP 8.1+ with Symfony 6.x
  - Composer
  - Extensions: PDO/MySQL, cURL, mbstring, openssl
- Frontend: React Native 0.83.x (TypeScript/JavaScript)
  - Node.js 18+ and npm or Yarn
  - Metro bundler (comes with RN)
  - Android SDK (for Android development) and Xcode (for iOS development)
- Tools (recommended):
  - ngrok (for local public tunneling)
  - adb (Android Debug Bridge)
  - pandoc + wkhtmltopdf or a PDF exporter (for docs -> PDF conversion)
  - mermaid-cli (mmdc) for exporting Mermaid diagrams to PNG/SVG

## Hardware Requirements
- Development machine (recommended minimum):
  - CPU: 4 cores
  - RAM: 8 GB (16 GB recommended)
  - Disk: 10 GB free
  - Network: Broadband internet (required to access PayMongo and ngrok)
- Mobile devices for testing:
  - Android device with USB debugging or Android emulator
  - (Optional) iOS device or iOS Simulator

## Deployment Notes
- Production backend must be served over HTTPS for payment redirects and webhooks.
- Database: MySQL 5.7+ or MariaDB equivalent; ensure proper backups and secure credentials.
