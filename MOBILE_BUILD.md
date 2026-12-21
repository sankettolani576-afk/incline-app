# Packaging InclineIQ for Android & iOS (Capacitor)

InclineIQ is already configured as an offline-first PWA and includes `capacitor.config.json` ready for native app packaging.

## 1. Install Capacitor
```bash
npm install @capacitor/core @capacitor/cli
npm install @capacitor/android @capacitor/ios
```

## 2. Build the Web Bundle
```bash
npm run build
```

## 3. Add Native Platforms (Run Once)
```bash
npx cap add android
npx cap add ios
```

## 4. Sync Web Assets into Native Projects
Run this after every web update:
```bash
npm run build && npx cap sync
```

## 5. Open in Native IDE to Build & Publish
- **Android Studio (Google Play):**
  ```bash
  npx cap open android
  ```
- **Xcode (Apple App Store — requires macOS):**
  ```bash
  npx cap open ios
  ```

## Recommended Native Plugins (Optional)
- `@capacitor/haptics` — tactile buzz on Guided Walk phase transitions
- `@capacitor/local-notifications` — scheduled workout reminders
- `@capacitor/status-bar` — matches InclineIQ dark/light header color
