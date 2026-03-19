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

1. **Clone the repository**
2. **Install dependencies**:
   ```bash
   npm install
   ```
3. **Configure environment variables** in `.env` (see section below).
4. **Start Expo development server**:
   ```bash
   npx expo start
   ```
5. **Run Android build locally** (optional):
   ```bash
   npx expo run:android
   ```

## 🔐 Environment Variables

Add these values to `.env` for the client app:

- `EXPO_PUBLIC_FIREBASE_API_KEY`
- `EXPO_PUBLIC_FIREBASE_AUTH_DOMAIN`
- `EXPO_PUBLIC_FIREBASE_PROJECT_ID`
- `EXPO_PUBLIC_FIREBASE_STORAGE_BUCKET`
- `EXPO_PUBLIC_FIREBASE_MESSAGING_SENDER_ID`
- `EXPO_PUBLIC_FIREBASE_APP_ID`
- `EXPO_PUBLIC_GOOGLE_WEB_CLIENT_ID`
- `EXPO_PUBLIC_FIREBASE_RECAPTCHA_V3_SITE_KEY` (web App Check only)
- `EXPO_PUBLIC_APP_CHECK_DEBUG_TOKEN_ANDROID` (local Android debug App Check)
- `EXPO_PUBLIC_TERMS_URL` (optional override)
- `EXPO_PUBLIC_PRIVACY_URL` (optional override)

For Cloud Functions (`functions/.env`), configure:

- `GEMINI_API_KEY`
- `ENFORCE_APP_CHECK` (`true` to enforce App Check on callable functions)

## 🔥 Firebase Notes

- Keep `firestore.rules` deployed after invitation/security changes:
  ```bash
  firebase deploy --only firestore:rules
  ```
- Cloud Functions include callable rate limiting and optional App Check enforcement.
- Google Sign-In requires matching SHA-1/SHA-256 fingerprints in Firebase and a valid `google-services.json`.
