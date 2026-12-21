# InclineIQ — Antigravity Account Handoff

Use this document to resume full context for **InclineIQ** in a different Antigravity account without losing any progress.

> **Important:** Antigravity cannot transfer conversation history, connected plugins, or Google Cloud Starter Tier ownership directly between accounts. All source code, assets, rules, config, and docs are stored in GitHub below (**no secrets or auth tokens are included**).

---

## 1. Repository & Live URLs

| Resource | Location |
| :--- | :--- |
| **GitHub Repo** | `https://github.com/sankettolani576-afk/incline-app` (branch: `main`) |
| **Bundle / App ID** | `app.inclineiq.clinical` |
| **Custom Live Domain (Cloud Run)** | `https://inclineiq-app.cloud.run` |
| **Default Cloud Run URL** | `https://inclineiq-869914078551.asia-southeast1.run.app` |
| **Vercel URL (auto-deploys from `main`)** | `https://incline-app-seven.vercel.app/` |
| **Live Privacy Policy** | `https://inclineiq-app.cloud.run/privacy.html` (also `/privacy`) |
| **Support Contact** | `sankettolani.aimers@outlook.com` |

---

## 2. Cloud Infrastructure Summary (Non-Secret IDs)

These resources currently live under the original Google Cloud / Firebase account:

| Resource | Value |
| :--- | :--- |
| **GCP Project ID** | `famous-hash-wdrm3` (`asia-southeast1`, Starter Tier) |
| **Cloud Run Service** | `inclineiq` (latest verified revision: `inclineiq-00002-g2f`, `Ready: True`) |
| **Firestore Enterprise DB** | `inclineiq-db` (`asia-southeast1`, security rules deployed from `firestore.rules`) |
| **Firebase Web Config** | Committed in `firebase-applet-config.json` & `.firebaserc` |
| **Authorized Auth Domains** | `inclineiq-app.cloud.run`, `inclineiq-869914078551.asia-southeast1.run.app`, `inclineiq-6prozkquva-as.a.run.app`, `incline-app-seven.vercel.app`, `localhost` |

### Transferring Cloud / GitHub Access
- **GitHub:** Either sign in to the same GitHub account (`sankettolani576-afk`) on the new Antigravity account, or invite the new GitHub account as a collaborator on `sankettolani576-afk/incline-app` (Settings → Collaborators).
- **Google Cloud / Firebase:** Connect the Google Cloud plugin on the new Antigravity account using the **same** personal Google Account that owns `famous-hash-wdrm3` (or add the other Google Account as a project owner/editor in GCP IAM if supported for your account type — note Starter Tier projects may require staying on the original personal Google Account).
- **Do NOT share** OAuth tokens, signing keystores, passwords, or service account keys in chat or git.

---

## 3. What Is Built & Verified

- **Core App (React 19 + Vite 8 + Tailwind CSS v4 + Recharts + Lucide):**
  - Smart Incline & VO2max Analyzer (ACSM / FRIEND Registry 2022 formulas), circular SVG `% VO2max` gauge, treadmill ramp preview, pre-session safety screening, traffic-light auto-sync deload/recovery CTAs.
  - Guided Walk Timer (`GuidedWalkModal.jsx`) with Hill Intervals (`4×3m`), Screen Wake Lock, Web Audio phase chimes, offline Web Speech API voice coach, mid-walk `±` adjustments.
  - Future Goal Roadmap with interactive week check-offs and `Load →` actions.
  - Interactive Body Explorer (`src/assets/body-anatomy.jpg`) with 10 anatomically pinned muscle/joint regions and angled callouts.
  - Workout Analytics, protocol comparator, CSV export, JSON backup/restore, `⌘K` / `Ctrl+K` command palette, shareable URL parameters, light/dark mode, responsive mobile bottom nav, print modal & `@media print` CSS.
- **Offline-First PWA:** `public/sw.js` (`inclineiq-v3`), `public/manifest.webmanifest` (with `192×192` & `512×512` icons + shortcuts), `Install App` button.
- **Auth & Cloud Sync:** Optional Google Sign-In (`src/firebase.js`), Firestore sync for `userProfiles`, `checkIns`, and `workouts` (`firestore.rules` audited at score `4/5` with zero Critical/Major/Moderate findings).
- **App Store & Play Store Launch Kit:**
  - `public/privacy.html` (served at `/privacy.html` and `/privacy` by `server.js`).
  - In-app **Delete Account & Data** (`handleDeleteAccount` in `src/App.jsx`, `deleteCurrentAccount` in `src/firebase.js`) per Apple Guideline 5.1.1(v) & Google Play policy.
  - Store assets in `store-assets/app-icon-1024.png` (`1024×1024`) and `store-assets/play-feature-1024x500.png` (`1024×500`).
  - Full copy-paste listing metadata, Data Safety / App Privacy answers, and step-by-step release instructions in `STORE_SUBMISSION.md`.
  - Capacitor Android project in `android/` (`compileSdk`/`targetSdk` `36`, custom launcher icons) — verified Gradle `assembleDebug` builds cleanly (`6.0M` APK).

---

## 4. Commit History Summary (Recent Milestones)

- `46ec775` — Exclude mobile projects and store assets from Cloud Run uploads (`.gcloudignore`)
- `c98e47c` — Add App Store & Play Store launch kit, Privacy Policy, in-app account deletion, and Capacitor Android project
- `a605021` — Add Google Sign-In, Firestore cloud sync, security rules, and Cloud Run server
- `5cb3a2f` — Add voice coaching, roadmap check-offs, deload sync, Capacitor config, and code-splitting
- `efc5f45` — Offline-first PWA, analytics, protocol comparator, command palette, shareable links
- `00a954c` — Upgraded Body Explorer anatomy figure & 10 pinned callouts
- `cdc3f98` — Editorial hero banner, typography, circular VO2 gauge
- `95a53f9` — Dark mode fix, mobile header/nav, print CSS, clinical extras

---

## 5. Pending / Next Optional Tasks

1. **Google Play Console ($25 one-time):** Take 2+ phone screenshots of `https://inclineiq-app.cloud.run` and publish via Bubblewrap TWA (fastest, keeps web Google Sign-In working) **or** Capacitor Android Studio signed `.aab` (requires native Google Sign-In plugin + SHA-1 fingerprint).
2. **Apple App Store ($99/year):** On a Mac with Xcode, run `npm install @capacitor/ios && npm run build && npx cap add ios && npx cap sync ios`, add native Google Sign-In + Sign in with Apple (Guideline 4.8), set `AppIcon` from `store-assets/app-icon-1024.png`, archive, and submit per `STORE_SUBMISSION.md`.
3. **Optional Firestore Rules Hardening:** Before broad public launch, consider locking `readiness` map keys/array items with `hasOnly([...])`, enforcing server timestamps (`request.time`), switching timestamp IDs to `addDoc`, adding `orderBy('createdAt', 'desc'), limit(...)`, and aligning `firebase-blueprint.json` timestamp types. (Re-audit `firestore.rules` before re-releasing.)

---

## 6. Quick Commands on the New Account

```bash
npm install
npm run build
npx cap sync android
node --check server.js
```

To rebuild the local Android debug APK (`android/app/build/outputs/apk/debug/app-debug.apk`, gitignored):
```bash
./gradlew assembleDebug --no-daemon   # run inside android/
```
