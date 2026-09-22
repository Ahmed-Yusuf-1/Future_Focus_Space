# Focus Space 🚀📚

Focus Space is an all-in-one productivity companion built to help students and professionals reclaim their focus. By combining time-management tools with scientifically-backed study methods, the app provides a structured environment to achieve your goals.

## 🌟 Key Features

- **Pomodoro Timer**: Customizable focus sessions with integrated break management to prevent burnout.
- **Active Recall**: Dedicated modules to test your knowledge retention and improve long-term memory.
- **Smart Calendar**: Track your deadlines and study blocks with a clean, synchronized interface.
- **Progress Tracking**: Personalized profile and settings to monitor your productivity trends over time.
- **Push Notifications**: Stay on track with automated reminders for your scheduled study sessions.

## 🛠️ Tech Stack

- **Framework**: [React Native](https://reactnative.dev/) (Expo)
- **Language**: [TypeScript](https://www.typescriptlang.org/)
- **Backend**: [Firebase](https://firebase.google.com/) (Firestore, Auth, Cloud Functions)
- **Animations**: [Lottie React Native](https://github.com/lottiefiles/lottie-react-native)
- **Navigation**: [Expo Router](https://docs.expo.dev/router/introduction/)

## 📂 Project Structure

- **/app**: Core application screens including the Pomodoro timer, Active Recall modules, and navigation layouts.
- **/components**: Reusable UI elements and custom hooks for timer logic and notification handling.
- **/firebase**: Configuration and initialization logic for the Firebase SDK.
- **/functions**: Server-side TypeScript code for background processing and API integrations.
- **/assets**: Custom fonts and Lottie animations designed to enhance the user experience.

## ⚙️ Setup & Installation

This checkout uses Expo SDK 57, React Native 0.86.3, React 19.2.3 and Node
24.21.0 (`.node-version`). Native Firebase and Google Sign-In require a custom
development build; use `expo-dev-client` rather than Expo Go.

1. Install Node 24.21.0 (on this host: `mise install node@24.21.0`).
2. Install the checked-in lockfiles:
   ```bash
   mise exec node@24 -- npm ci
   mise exec node@24 -- npm --prefix functions ci
   ```
3. Copy `.env.example` to `.env` and fill in the existing Firebase project's
   client values. Keep the real files and values out of Git.
4. For local Android builds, place the Firebase Android config at
   `google-services.json`. For iOS, also supply `GoogleService-Info.plist`.
   Both apps use `com.ahmed.focusSpace`. `app.config.js` supports alternate
   paths via `GOOGLE_SERVICES_JSON` and `GOOGLE_SERVICES_PLIST`.
5. After installing a matching development build on the phone, start Metro:
   ```bash
   mise exec node@24 -- npx expo start --dev-client
   ```

If Node 24 is already selected in your shell, the `mise exec node@24 --` prefix
can be omitted. Formatting is on demand, for example
`npm run format:check -- eslint.config.mjs`; do not bulk-format the repository.

### Android development build with EAS

The existing project is linked in `app.json`; `eas.json` has development,
preview and production profiles, each selecting its corresponding EAS environment.

1. Log in with `mise exec node@24 -- npx eas-cli@latest login`.
2. In the project's **development** EAS environment, supply the client variables
   listed in `.env.example` and a **file** variable named `GOOGLE_SERVICES_JSON`
   containing the real Firebase Android config. For iOS use `GOOGLE_SERVICES_PLIST`.
   Google Sign-In also needs the development build's signing SHA-1/SHA-256
   registered in Firebase. Use a dedicated App Check debug token for development.
3. Run:
   ```bash
   mise exec node@24 -- npx eas-cli@latest build --platform android --profile development
   ```
4. Install the resulting APK on the Android phone, start Metro with the same
   client environment, and run the smoke checks in `plan.md`.

`.easignore` excludes native folders so EAS regenerates them with the installed
SDK and config plugins. It also excludes local `.env` and Firebase files: configure
EAS variables explicitly. `android/` remains tracked for local work and has been
migrated to SDK 57. Native customizations belong in app config/plugins so EAS and
local generation agree. **SDK 57 prebuild clears native folders by default**;
back up any manual native work before running it. After changing Firebase files
or native config, regenerate with `npx expo prebuild --platform android --no-install`
before `npm run android`. Local Android builds require JDK 17 and the Android SDK.
iOS needs a Mac/Xcode or EAS and an Apple signing/device setup; SDK 57 requires
iOS 16.4+. If using Xcode 27, review Expo's SDK 57 scene-lifecycle migration first.

### Verification

```bash
mise exec node@24 -- npm run lint -- --no-cache
mise exec node@24 -- npm run typecheck
mise exec node@24 -- npm test -- --watchAll=false --runInBand
mise exec node@24 -- npm --prefix functions run typecheck
CI=1 mise exec node@24 -- npx expo install --check
mise exec node@24 -- npx expo-doctor@latest
```

The tests mock native services. Passing these commands or exporting JavaScript
bundles does not establish that authentication, notifications, audio or lifecycle
behavior works on a device. Current results and remaining setup are in `plan.md`.

## 🔐 Environment Variables

`.env.example` lists the client configuration. `EXPO_PUBLIC_*` values are bundled
into the app; never put the Gemini API key or other server secrets there.
Keep `EXPO_PUBLIC_APP_CHECK_DEBUG_TOKEN_ANDROID` out of production builds.

For Cloud Functions (`functions/.env`), configure `GEMINI_API_KEY` and
`ENFORCE_APP_CHECK`. Backend deployment and changes to enforcement/security rules
are separate roadmap work; this SDK upgrade does not deploy them.

## Resuming work

Read `AGENTS.md`, `project.md`, and **Resume here** in `plan.md`. A new assistant
session in this project can be asked to “start” or “continue”; `AGENTS.md` directs
it to the latest checkpoint and to keep those files current at milestones.
The files are the durable handoff; temporary logs under `/tmp` are optional evidence
and may disappear after a reboot.

## 🔥 Firebase Notes

- Keep `firestore.rules` deployed after invitation/security changes:
  ```bash
  firebase deploy --only firestore:rules
  ```
- Cloud Functions include callable rate limiting and optional App Check enforcement.
- Google Sign-In requires matching SHA-1/SHA-256 fingerprints in Firebase and a valid `google-services.json`.
