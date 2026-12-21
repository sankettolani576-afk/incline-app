# InclineIQ — Google Play & Apple App Store Submission Kit

This kit contains everything ready in this repository to submit **InclineIQ** to the **Google Play Store** and **Apple App Store**.

> **Important Honesty Note:** Final store publishing cannot be automated from a cloud build machine because it requires your personal developer accounts, private signing keys, and (for iOS) a Mac with Xcode. Everything that can be prepared in code and assets is already done below.

---

## 1. Ready-to-Use App Identifiers & URLs

| Field | Value |
| :--- | :--- |
| **App Name** | `InclineIQ` |
| **Bundle ID / Application ID** | `app.inclineiq.clinical` (matches `capacitor.config.json`) |
| **Live Web App URL** | `https://inclineiq-app.cloud.run` |
| **Privacy Policy URL** | `https://inclineiq-app.cloud.run/privacy.html` (also `/privacy`) |
| **Support Email** | `sankettolani.aimers@outlook.com` |
| **Category** | Health & Fitness |
| **Price** | Free |
| **In-App Account Deletion** | Included in app footer (**Delete Account & Data**) when signed in (required by Apple Guideline 5.1.1(v) & Google Play policy) |

---

## 2. Store Visual Assets (Already Generated)

| Asset | File Path | Spec |
| :--- | :--- | :--- |
| **App Store / Play Store Icon** | `store-assets/app-icon-1024.png` | `1024 × 1024` PNG (RGB, no alpha) |
| **Google Play Feature Graphic** | `store-assets/play-feature-1024x500.png` | `1024 × 500` PNG |
| **PWA / Android Launcher Icon (512)** | `public/icons/icon-512.png` | `512 × 512` PNG |
| **PWA / Apple Touch Icon (192)** | `public/icons/icon-192.png` | `192 × 192` PNG |

> **Screenshots needed before submitting:** Take 4–6 phone screenshots from `https://inclineiq-app.cloud.run` (e.g., Analyzer, Guided Walk, Future Goal, Body Explorer, Workout Analytics) in Chrome/Safari DevTools responsive mode:
> - **Google Play:** minimum 2 phone screenshots (`1080 × 1920` or `9:16`).
> - **Apple App Store:** `6.7"` (`1290 × 2796`) and/or `6.5"` (`1242 × 2688`) iPhone screenshots.

---

## 3. Copy-Paste Store Listing Text

### Short Description (Google Play — 80 chars max)
```
Safe incline walking planner, VO2max analyzer, guided timer & muscle guide.
```

### Subtitle (Apple App Store — 30 chars max)
```
Incline Walk Planner & Timer
```

### Full Description (Both Stores)
```
InclineIQ turns any treadmill or outdoor hill into a personalized, science-backed incline walking session.

KEY FEATURES
• Smart Incline & VO2max Analyzer — Estimate metabolic demand (% VO2max), safe grade/speed caps, calorie burn, and vertical climb from ACSM and FRIEND Registry 2022 reference formulas.
• Pre-Session Safety Check — Quick screening checklist for red-flag symptoms, medications, and conditions so you know when to walk, deload, or consult a physician.
• Guided Walk Timer & Voice Coach — Live interval and ramp sessions (including Hill Intervals 4×3m), phase chimes, voice cues, screen wake lock, and mid-walk grade/speed adjustments.
• Future Goal & Week-by-Week Roadmap — Build progressive plans toward targets like 20% Steep Climb Mastery, check off completed weeks, and load any week straight into the analyzer.
• Interactive Body Explorer — Tap 10 muscle and joint regions to see how incline grade shifts mechanical load across calves, quads, glutes, knees, Achilles, and foot arch.
• Workout Analytics & Cloud Sync — Log sessions, track vertical rise and calories, export CSV or JSON backups, and optionally sign in with Google to sync across devices.
• Offline-First & Privacy-First — Browse, plan, and time workouts without an account. No ads, no data selling, and one-click in-app account & data deletion.

MEDICAL DISCLAIMER
InclineIQ is an educational estimation and fitness planning tool based on published ACSM, FRIEND Registry 2022, ACOG, AHA/ACC, and IWGDF literature. It is not a medical device and does not replace physician clearance, diagnosis, or individualized medical advice.
```

### Keywords (Apple App Store — 100 chars max)
```
incline,walking,treadmill,vo2max,hiking,fitness,cardio,interval,timer,glutes,steps,grade,ramp
```

---

## 4. Data Safety (Google Play) & App Privacy (Apple App Store)

Use these exact disclosures matching InclineIQ's actual behavior:

- **Account Creation / Login:** Optional **Sign in with Google** (users can use the calculator, Body Explorer, and Guided Walk without signing in).
- **Data Collected (only if user signs in to sync):**
  - **Name & User ID / Email** (via Google Sign-In) — App functionality & cross-device sync only.
  - **Health & Fitness (self-entered):** age, sex, body weight, fitness tier/VO2max, screening selections, readiness metrics, check-ins, workouts, and goals — App functionality & personalization only.
- **Data NOT Collected:** No location tracking, no contacts, no advertising ID, no third-party ad SDKs, no data selling.
- **Encryption:** All cloud data encrypted in transit (HTTPS/TLS).
- **Deletion:** Users can delete all local & cloud data and remove their account directly in-app via the footer **Delete Account & Data** link (or request deletion via `sankettolani.aimers@outlook.com`).
- **Content / Age Rating:** Everyone / `4+` (Health & Fitness educational tool, no violence/UGC/ads).

---

## 5. Step-by-Step: Publish on Google Play Store ($25 one-time)

### Option A — Capacitor Android App (Recommended for Native Features)
1. **Create a Google Play Developer account** at `https://play.google.com/console` ($25 one-time fee).
2. **Generate your private release keystore locally** (NEVER commit this file or paste passwords anywhere):
   ```bash
   keytool -genkey -v -keystore inclineiq-upload.jks \
     -keyalg RSA -keysize 2048 -validity 10000 -alias inclineiq
   ```
3. **Sync the latest web build into `android/`:**
   ```bash
   npm install
   npm run build
   npx cap sync android
   ```
4. **Open in Android Studio** (`npx cap open android`):
   - **Build → Generate Signed Bundle / APK → Android App Bundle (`.aab`)**
   - Sign with `inclineiq-upload.jks`.
5. **Configure Native Google Sign-In (Important for WebViews):**
   - Standard web `signInWithPopup` is blocked inside embedded Android WebViews by Google OAuth policy.
   - Before releasing signed-in sync in a Capacitor app, install `@capacitor-firebase/authentication` (or `@codetrix-studio/capacitor-google-auth`), add your release & debug SHA-1 fingerprints in Firebase/Google Cloud Console, and swap the popup call when `Capacitor.isNativePlatform()` is true.
6. **Upload `.aab` to Play Console:**
   - Create app → **InclineIQ** → fill listing text, icon (`store-assets/app-icon-1024.png`), feature graphic (`store-assets/play-feature-1024x500.png`), screenshots, Privacy Policy URL (`https://inclineiq-app.cloud.run/privacy.html`), Data Safety answers, and Medical Disclaimer declaration.
   - Start with **Internal testing** (or Closed testing — required for new personal Play accounts: 12 testers opted in for 14 days), then promote to **Production**.

### Option B — Trusted Web Activity (TWA) via Bubblewrap (Fastest Web-Wrapped Option)
Because InclineIQ is already a live HTTPS PWA with `manifest.webmanifest`, service worker, and `192`/`512` icons, Google's **Bubblewrap** CLI lets you package `https://inclineiq-app.cloud.run` as a Play Store `.aab` where Chrome runs the app natively — so **existing Google Sign-In (`signInWithPopup`) works out of the box** without rewriting auth!
```bash
npm install -g @bubblewrap/cli
bubblewrap init --manifest https://inclineiq-app.cloud.run/manifest.webmanifest
bubblewrap build
```
Then upload the generated `/.well-known/assetlinks.json` SHA-256 fingerprint to verify domain ownership.

---

## 6. Step-by-Step: Publish on Apple App Store ($99/year)

> **Requires:** A Mac with Xcode 15+ and an **Apple Developer Program** membership ($99/year at `https://developer.apple.com`).

1. **Pull this repo on your Mac** and install dependencies:
   ```bash
   git clone https://github.com/sankettolani576-afk/incline-app.git
   cd incline-app
   npm install
   npm install @capacitor/ios
   npm run build
   npx cap add ios
   npx cap sync ios
   ```
2. **Add native Google Sign-In for iOS (Recommended):**
   - Embedded WKWebView blocks `signInWithPopup`. Install `@capacitor-firebase/authentication`, add `GoogleService-Info.plist` + the reversed client ID URL scheme to Xcode `Info.plist`, and enable **Sign in with Apple** too (Apple Guideline 4.8 requires offering Sign in with Apple if a third-party login like Google Sign-In is offered on iOS).
3. **Open Xcode (`npx cap open ios`):**
   - Set **Bundle Identifier** to `app.inclineiq.clinical`.
   - Select your Apple Developer **Team** under *Signing & Capabilities*.
   - Replace `AppIcon` in `Assets.xcassets` with `store-assets/app-icon-1024.png`.
   - Test on a real iPhone or Simulator.
4. **Archive & Upload:**
   - **Product → Archive → Distribute App → App Store Connect**.
5. **Submit in App Store Connect (`https://appstoreconnect.apple.com`):**
   - Paste metadata from Sections 1–4 above, upload iPhone screenshots, enter Privacy Policy URL (`https://inclineiq-app.cloud.run/privacy.html`), and click **Add for Review**.
   - Explicitly note in **App Review Notes**: *"Sign-in is optional. All fitness analysis, Body Explorer, and Guided Walk features work offline without an account. Account & data deletion is available in the footer via 'Delete Account & Data' when signed in."*

---

## 7. Pre-Submission Production Security Reminder

Before promoting to broad public production, review your Firestore security rules (`firestore.rules`) and confirm all collection schemas, rate/query limits, and Firebase Auth authorized domains match your release configuration.
