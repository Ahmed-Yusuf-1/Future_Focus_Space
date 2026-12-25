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

## ⚙️ Setup

You need Node 24 (`.node-version`), JDK 17 and the Android SDK. The app uses its
own development build, so Expo Go does not work.

1. Install packages in both places, and turn on the git hooks:
   ```bash
   npm ci
   npm --prefix functions ci
   npm run hooks:install
   ```
2. Copy `.env.example` to `.env` and fill in the Firebase client values.
3. Put the Firebase config at `google-services.json` in the project root, and
   for iOS `GoogleService-Info.plist`. `GOOGLE_SERVICES_JSON` and
   `GOOGLE_SERVICES_PLIST` can point to other paths.

None of these files are ever committed.

### Run it

Start an emulator, or connect a phone with USB debugging turned on, then:

```bash
npm run android
```

With more than one device connected, `npm run android -- --device` lets you
choose. The first build takes several minutes. After that, this is enough until a
native package or `app.json` changes:

```bash
npx expo start --dev-client
```

Let a build finish before starting the dev server. The build's file changes slow
the server to a crawl.

### Native project

`android/` is generated from `app.json` and tracked for local builds. EAS makes
its own copy. Regenerating it clears the folder, so put native changes in
`plugins/` and then run:

```bash
npx expo prebuild --platform android --no-install
```

iOS needs a Mac or EAS, and an Apple developer account. It has not been built yet.

### Build in the cloud

`npx eas-cli@latest build --platform android --profile development`. The EAS
environment needs the client variables from `.env.example` and a file variable
named `GOOGLE_SERVICES_JSON`. Google Sign-In needs that build's SHA-1 and
SHA-256 registered in Firebase.

### Check a change

```bash
npm run review
```

This looks for secrets and runs lint, types and tests. `npm run review:full` adds
version checks and a real bundle. What follows after that is in `REVIEW.md`.

### Try a release build on this computer

```bash
node scripts/test-apk.mjs --phone --live --install
node scripts/launch-check.mjs --phone
```

The first builds the app as people get it and puts it on the phone on USB. The
second opens it ten times and reports how long that takes and whether a blank or
wrong screen showed. It needs `ffmpeg`, and the phone has to stay unlocked.

Without `--phone --live`, the build is for the Android emulator and talks to the
Firebase emulators instead of the real project, so accounts can be made up. This
starts them, with stand-ins for Gemini and notifications:

```bash
npm run server
```

## 🔐 Environment Variables

`.env.example` lists the client configuration. `EXPO_PUBLIC_*` values are bundled
into the app; never put the Gemini API key or other server secrets there.
Keep `EXPO_PUBLIC_APP_CHECK_DEBUG_TOKEN_ANDROID` out of production builds.

The Gemini API key is a secret of the Firebase project and in no file. Settings
for the functions are in `functions/.env`; start from `functions/.env.example`.

## Plan

`plan.md` says what is being worked on now and what comes next. `AGENTS.md` is the
working agreement for coding assistants.

## 🔥 Firebase Notes

- Rules, functions and the app go live separately. `docs/deploy.md` says in which
  order.
- `npm run test:server` tries the rules and the functions on this computer, with
  made-up accounts. It needs the Firebase CLI and Java 21.
- Google Sign-In requires matching SHA-1/SHA-256 fingerprints in Firebase and a valid `google-services.json`.
