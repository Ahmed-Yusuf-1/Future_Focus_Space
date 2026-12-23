# Focus Space — Project Briefing (`project.md`)

> **Purpose of this file:** a single, self-contained briefing so any new contributor — human or
> AI — can get up to speed on what Focus Space is, how it's built, and where everything lives.
> For the production-readiness roadmap and how to work on it, see **`plan.md`**.
>
> _Last read against the code: 2026-12-23._ Exact versions are in `package.json`.

---

## 1. What is Focus Space?

Focus Space is a **cross-platform mobile app (iOS + Android)** that helps students and
professionals study more effectively. Instead of being a single timer, it bundles several
**science-backed study techniques** into one calm, well-designed space, and layers an **AI study
assistant** (Google Gemini) and **light social/collaboration** features on top.

- **Platforms:** iOS and Android, built with **Expo** (managed workflow + dev client). A web
  target exists via `react-native-web` but mobile is the focus.
- **Current app version:** `1.0.4` (see `app.json`). Project marketing/version in `package.json` is `1.0.0`.
- **Audience:** students and self-learners who want structure (timers), retention (recall +
  spaced repetition), and motivation (streaks, collaboration).
- **Status:** functionally rich; production readiness is unverified. The source review identifies
  security, data-isolation, tooling, and lifecycle checks before release — tracked in `plan.md`.

---

## 2. Features

### Core study techniques (the heart of the app)
| Technique | Route | What it does today | Key files |
|---|---|---|---|
| **Active Recall** | `/activeRecall` | User enters a topic → Gemini returns a **summary + quiz**; questions are asked **one at a time** (open-ended). User can **speak answers** (recorded audio) which are graded by AI. Tracks per-topic **weaknesses** to focus future quizzes. | `app/activeRecall.tsx` |
| **Pomodoro Flow** | `/pomodoro` | Customizable focus/break timer with completion notifications, an AI-generated **to-do plan**, and **real-time collaborative sessions** (study with a friend via invites). | `app/pomodoro.tsx`, `components/usePomodoro.ts` |
| **Spaced Repetition** | `/spacedRepetition` | Flashcard decks ("blocks") scheduled by the **FSRS** algorithm (`ts-fsrs`). Review with 4 ratings (Again/Hard/Good/Easy); shows predicted next intervals; flip animation. Cards are **created manually** today. | `app/spacedRepetition.tsx`, `app/spacedRepetitionBlock.tsx`, `components/fsrsService.ts`, `components/spacedRepetitionStorage.ts`, `components/useDueCards.ts` |
| **Deep Work** | `/deepWork` | **Placeholder only** ("Hello Deep Work"); shown as "Coming Soon" on the home screen. The intended concept (distraction-free deep focus) is described in `docs/archive/plan-2026-09.md`. | `app/deepWork.tsx` |

### Supporting features
- **Smart Calendar** (`/(tabs)/calender`) — study blocks / deadlines with reminders and a usage heatmap.
- **Profile & Progress** (`/(tabs)/profile`, `/editProfile`) — display name, photo (Firebase
  Storage), profile-strength meter, Pomodoro totals, **launch streak**, daily usage heatmap.
- **Settings** (`/(tabs)/settings`) — theme (light/dark), notifications & sound toggles,
  auto-start timers, account management.
- **Collaboration / Invites** — invite a friend by email to a shared Pomodoro session; backed by
  the `invitations` Firestore collection + a Cloud Function that sends a push notification.
- **Notifications** — Pomodoro completion alerts, invite alerts, and **inactivity re-engagement**
  reminders (`components/useInactivityReengagement.ts`, configurable window).
- **Onboarding** (`/onboarding`) — one question for new accounts; the answer opens that technique.
- **Auth screens** — `/signin`, `/signup`, `/forgot-password`, `/verify-email` (email/password + Google Sign-In).
- **Without an account** — the timer can be tried. What was done moves into the account made later.
- **Info screens** — `/about`, `/helpSupport`, `/privacySecurity`.

---

## 3. Tech stack

| Area | Choice |
|---|---|
| Framework | **Expo** (managed) |
| Runtime | **React Native** |
| UI library | **React** |
| Language | **TypeScript** (`strict: true`) |
| Navigation | **expo-router** (file-based) |
| Backend | **Firebase** — Auth, Firestore, Cloud Functions, Storage, App Check |
| Auth (social) | **Google Sign-In** |
| AI | **Google Gemini** via `@google/generative-ai` (**server-side only**) |
| Spaced repetition | **ts-fsrs** (FSRS scheduler) |
| Animation | **Reanimated 4** + **worklets**, **Lottie** |
| Charts | **react-native-gifted-charts** |
| Local storage | **AsyncStorage** |
| Audio | **expo-audio** (recording for Active Recall) |
| Notifications | **expo-notifications** |
| Vector graphics/icons | **react-native-svg**, `@expo/vector-icons` |
| Fonts | Lato, Playfair Display and Bungee Shade, listed in `components/fonts.ts` and built into the Android app by `app.json` |
| Testing | **jest-expo** for logic (native services mocked); release builds against the Firebase emulators for flows |

---

## 4. High-level architecture

```
        ┌─────────────────────────── Mobile App (Expo / React Native) ───────────────────────────┐
        │  expo-router screens (app/)                                                              │
        │     • Techniques: activeRecall, pomodoro, spacedRepetition, deepWork                     │
        │     • Tabs: main, calender, profile, settings   • Auth: signin/signup/onboarding         │
        │  Local state/persistence: React Context (Theme) + AsyncStorage                           │
        └───────────────┬───────────────────────────────────────────────┬──────────────────────────┘
                        │ Auth + Firestore (direct SDK)                  │ HTTPS callable
                        ▼                                                ▼
        ┌───────────────────────────────┐               ┌──────────────────────────────────────────┐
        │ Firebase (client SDK)         │               │ Cloud Functions (functions/src/)         │
        │  • Auth (email/pw + Google)   │               │  • createQuiz             ──┐            │
        │  • Firestore (users, invites, │               │  • gradeExplanation       ──┤  Gemini    │
        │    study_history)             │               │  • planFocusSessions      ──┘  (secret)  │
        │  • Storage (profile images)   │               │  • createPomodoroInvite                  │
        │  • App Check                  │               │  • sendInviteNotification ──── Expo push │
        │                               │               │  • deleteMyAccountAndData                │
        └───────────────────────────────┘               └──────────────────────────────────────────┘
```

**The key design decision:** the Gemini key and the instructions for the AI are only on the server.
The app sends what a person typed or said, and gets checked data back. `components/server/calls.ts`
lists everything the app asks the server to do.

---

## 5. Directory map

```
Future_Focus_Space/
├─ app/                    # expo-router screens (each file = a route)
│  ├─ _layout.tsx          # Root layout: providers, which screens are open, launch
│  ├─ index.tsx            # Start: goes on to the right first screen under the splash
│  ├─ +native-intent.tsx   # Every link that opens the app passes here first
│  ├─ +not-found.tsx       # Unknown links go to the start
│  ├─ (tabs)/              # Tab group (tab bar hidden; nav via HamburgerMenu)
│  │  ├─ _layout.tsx       # main / calender / profile / settings
│  │  ├─ main.tsx          # Home hub: technique cards
│  │  ├─ calender.tsx      # Calendar (1880 lines — large)
│  │  ├─ profile.tsx
│  │  └─ settings.tsx
│  ├─ activeRecall.tsx     # Active Recall (1312 lines — large)
│  ├─ pomodoro.tsx         # Pomodoro + collaboration (2497 lines — large)
│  ├─ spacedRepetition.tsx / spacedRepetitionBlock.tsx
│  ├─ deepWork.tsx         # Placeholder
│  ├─ signin/signup/forgot-password/verify-email/onboarding.tsx
│  └─ about/helpSupport/privacySecurity/editProfile/autoStartTimers.tsx
├─ components/             # ⚠️ Catch-all: real components + hooks + services + utils mixed
│  ├─ session/     who is using the app, where they belong, whose data is in place
│  ├─ launch/      splash, held links, back button, error screen
│  ├─ auth/        signing in, creating accounts, confirming email, messages
│  ├─ ui/          Button, TextField, Notice, FormPage
│  ├─ brand/       Logo and its moving rings
│  ├─ (components) OrganicCard, HamburgerMenu, ReviewHorizonHistogram, ...
│  ├─ (hooks)      usePomodoro, usePushNotifications, useDueCards, useNavigationGuard,
│  │               useInactivityReengagement, ThemeContext (provider+hook)
│  ├─ (services)   fsrsService, spacedRepetitionStorage, analytics, invitations, studyHistory, recordings, profilePicture
│  └─ (utils/cfg)  regex, dailyUsageHeatmap, launchStreak, *Settings (pomodoro/notification/autoStart)
├─ constants/             # Engagement (inactivity config)
├─ firebase/              # firebaseConfig.ts (client init: auth, db, storage, App Check)
├─ functions/             # Cloud Functions (TypeScript) — Gemini proxy, invites, account deletion
├─ assets/                # fonts, images, sounds, Lottie animations
├─ android/               # Generated from app.json, tracked for local builds
├─ firestore.rules        # Firestore security rules
├─ app.json / app.config.js / eas.json    # Expo + EAS Build config
└─ .env                   # Local client env vars (gitignored); copy .env.example
```

> **Important caveat:** the top level of `components/` still mixes four different concerns (UI, hooks, services,
> utils). Untangling this into `services/`, `hooks/`, and `types/` is part of the targets in `plan.md`.

---

## 6. Routing map

Routing is **file-based** via expo-router. The bottom **tab bar is hidden**
(`app/(tabs)/_layout.tsx` sets `tabBarStyle: { display: 'none' }`); the user navigates through a
global **`HamburgerMenu`** rendered in the root layout, and via the technique cards on the home screen.

| Route | Screen | Notes |
|---|---|---|
| `/` | `app/index.tsx` | Start; also handles the notification that opened the app |
| `/(tabs)/main` | Home hub | Technique cards (`OrganicCard`) |
| `/(tabs)/calender` | Calendar | Study blocks, reminders |
| `/(tabs)/profile` | Profile | Stats, streak, photo |
| `/(tabs)/settings` | Settings | Theme, notifications, account |
| `/activeRecall` | Active Recall | AI quiz |
| `/pomodoro` | Pomodoro | Timer + collaboration |
| `/spacedRepetition` → `/spacedRepetitionBlock` | Decks → review | FSRS |
| `/deepWork` | Deep Work | Placeholder |
| `/signin`, `/signup`, `/forgot-password`, `/verify-email`, `/onboarding` | Auth flow | Guarded in `_layout.tsx` |
| `/editProfile`, `/about`, `/helpSupport`, `/privacySecurity`, `/autoStartTimers` | Secondary | — |

**Technique routing helper:** `components/studyTechniqueRoutes.ts` maps a technique name string →
route, used so cards/links stay in sync.

**Who may see what** is decided in `components/session/`:

- `savedLaunch.ts` reads everything the first screen needs from the phone, including the user that
  Firebase saved last time. Nothing waits for the network.
- `session.ts` holds the session, starts from that, and lets Firebase correct it. Screens read it
  with `useSession()` or `useSessionUser()`. Use `auth.currentUser` only to change the account: it is
  empty for the first moment, and without a connection for longer.
- `stage.ts` turns a session into one of five stages (`signedOut`, `guest`, `verifyEmail`,
  `onboarding`, `ready`), and says which screens are open and where each stage starts.
  `app/_layout.tsx` guards the routes with it (`Stack.Protected`), so no screen redirects by itself.
- `openedLink.ts` keeps a link or notification until its person has signed in.
- `accountData.ts` moves study data aside when somebody else signs in.

---

## 7. Data model & persistence

The app uses **two stores**: **AsyncStorage** (device-local, fast, offline) and **Firestore**
(cloud, cross-device, collaboration).

### 7.1 AsyncStorage keys
> ⚠️ Note the **"User-scoped?"** column. Study data under a key that is not user-scoped must be listed
> in `ACCOUNT_KEYS` in `components/session/accountData.ts`, or the next person on this phone sees it.
> Target 3 replaces that with separate storage.

| Key | Purpose | File | User-scoped? |
|---|---|---|---|
| `onboardingSeen:{uid}` / `forceOnboarding:{uid}` | Onboarding finished / still due | `session/savedLaunch.ts` | ✅ |
| `guestMode` / `signUpDraft` | Trying the timer / half-filled sign-up, never the password | `session/savedLaunch.ts` | ❌ |
| `accountData.owner` | Whose data is under the shared keys now | `session/accountData.ts` | ❌ |
| `accountData.saved:{uid}:{key}` | Study data of someone who is signed out | `session/accountData.ts` | ✅ |
| `launchStreak:{uid}` / `lastLaunchDate:{uid}` | Daily launch streak | `launchStreak.ts` | ✅ |
| `appUsageSecondsByDay:{uid}` | Usage heatmap | `dailyUsageHeatmap.ts` | ✅ |
| `@focus_space_dark_mode` | Theme preference | `ThemeContext.tsx` | ❌ |
| `defaultPomodoroDuration` | Default timer length | `pomodoroSettings.ts` | ❌ |
| `notificationsEnabled` / `soundEffectsEnabled` | Toggles | `notificationSettings.ts` | ❌ |
| `autoStartSessionEnabled` / `autoStartBreakEnabled` | Auto-start | `autoStartSettings.ts` | ❌ |
| `pomodoroTimerState` / `pomodoroTotalMinutes` | Active timer + total | `usePomodoro.ts` | ❌ |
| `@focus_space_spaced_repetition_blocks_v1` | FSRS decks (all in one key) | `spacedRepetitionStorage.ts` | ❌ |
| `calendar.events.v1` | Calendar events | `calendarReminders.ts`, `calender.tsx` | ❌ |
| `activeSessionId` / `userRole` / `pauseTimeStamp` | Collaboration session state | `pomodoro.tsx` | ❌ |
| `activeRecallStudyMaterialsCacheV1` / `activeRecallWeaknessesCacheV1` | AI cache | `activeRecall.tsx`, `studyHistory.ts` | ❌ |
| `recentInviteEmails…:{email}` | Addresses invited lately | `pomodoro.tsx` | ✅ by address |

### 7.2 Firestore collections
| Collection | Key fields | Who may do what |
|---|---|---|
| `users/{uid}` | `displayName`, `email`, `photoURL`, `pushToken`, `lastActive` | Its owner reads and writes. Deleted only by the server |
| `study_history/{id}` | `userId`, `topic` (lower case), `weaknesses` | Its owner reads, creates and updates |
| `invitations/{id}` | `senderEmail/Uid/Name`, `receiverEmail`, `status`, `expiresAt`, timer fields | Created by the server. The two people in it read it and move it on, step by step. Ends after a day |
| `_rate_limits`, `_deleted_accounts`, `_push_receipts` | counters and markers with `expiresAt` | The server only. Firestore deletes them by itself |

`firestore.rules` names every collection. A new one is closed until a rule opens it. An address only
counts as somebody's own when it is confirmed. Files are only profile pictures, see `storage.rules`.
Run `npm run test:server` after every change to them.

### 7.3 FSRS card schema (`components/spacedRepetitionStorage.ts`)
A **block** = `{ id, name, cards[] }`. A **card** carries FSRS state:
`due` (epoch ms), `stability`, `difficulty` (1–10), `elapsed_days`, `scheduled_days`, `reps`,
`lapses`, `state` (`CardState`: New/Learning/Review/Relearning), `learning_steps`,
`last_review?`, `last_rating?` (1 Again / 2 Hard / 3 Good / 4 Easy). The storage layer
defensively normalizes/migrates shapes on read.

---

## 8. AI integration (Gemini)

- **Where:** `functions/src/ai/`. `input.ts` checks and cuts what the app sends, `tasks.ts` holds the
  instructions and the shape of each answer, `model.ts` asks Gemini, `functions.ts` exports it.
- **Functions:** `createQuiz`, `gradeExplanation` (with an m4a recording) and `planFocusSessions`.
  `generateContentProxy` and `evaluateScoreProxy` translate what versions up to 1.0.4 send.
- **Model:** `gemini-3.6-flash`, or `GEMINI_MODEL`. Answers follow a JSON schema and are checked again.
- **Limits:** 10 a minute and 60 a day for each person, 1,500 a day for everybody (`AI_DAILY_LIMIT`).
  Only people with a confirmed address can use it.
- **What people write is data, not instructions.** It is sent apart from the instructions, as JSON.
- **Nothing is kept:** prompts, answers and recordings are neither stored nor logged by us.
- **Without the server** Active Recall shows the last quiz for the same topic and says so.

---

## 9. Auth & security

- **Methods:** Firebase email/password **and** Google Sign-In (native + web client IDs).
- **Email verification** is required for password accounts (the `verifyEmail` stage). The email opens
  a web page, so it works on any device, and the app notices by itself. Google accounts skip it.
- **App Check:** Play Integrity on Android, App Attest on iOS (never tried), reCAPTCHA v3 on web. The
  native proof is handed to the Firebase JS SDK in `firebase/appCheck.ts`. The functions refuse calls
  without it unless `ENFORCE_APP_CHECK=false`. The debug token is only in development and `--live` test
  builds; the review gate checks that it is not in a release bundle.
- **Limits on every callable** are counted in one transaction in `functions/src/caller.ts`.
- **Account deletion:** `functions/src/deleteAccount.ts` deletes profile, history, invitations, pictures
  and then the sign-in. For two hours a marker stops other phones from bringing the data back. The app
  then clears that person's data on this phone (`forgetDeletedAccount`).
- **Recordings** are deleted from the phone when they are sent or the page is left.
- **Secrets:** `.env`, `google-services.json` and `*.jks` are ignored by git. `EXPO_PUBLIC_*` values are
  inside the app and never secret. The Gemini key is in Secret Manager.
- **Privacy:** `PRIVACY_POLICY.md` lists what is stored, where and how long. Change it together with the
  code. The website shows its own copy.

---

## 10. Cross-platform notes (iOS + Android)

**Handled today:** SafeArea on most screens, themed StatusBar, keyboard handling in
`components/ui/FormPage.tsx`, Android notification **channels**, platform branches for the date picker.

**Pending (tracked in `docs/audit-2026-12.md`):**
- Removed obsolete newArchEnabled/edgeToEdgeEnabled app-config flags during the SDK upgrade.
  Verify native config, insets, and system-bar contrast on devices.
- Root `SafeAreaView` uses `edges={['bottom']}` only.
- Several modals already implement `onRequestClose`; audit coverage and router back behavior.
  Native open modals suppress `BackHandler` events.
- Background timer accuracy differs by OS (iOS suspends JS timers; the app compensates with
  AppState math + scheduled notifications).

---

## 11. Build, environment & deployment

Setup and commands are in `README.md`. Facts worth knowing:

- **Identity:** `com.ahmed.focusSpace` on both platforms.
- **Client config:** `EXPO_PUBLIC_*` values end up inside the app, so no server
  secrets there. The Gemini key is a secret of the Firebase project.
- **Native config** comes from `app.json` and `plugins/`. `android/` is generated
  and tracked for local builds, `ios/` does not exist, and EAS ignores both.
- **Windows:** `plugins/withShortNativeBuildPath.js` keeps C++ object paths under
  260 characters. Without it the build fails in Gesture Handler. Windows may also stop the Hermes
  compiler from writing inside Documents, so `scripts/test-apk.mjs` builds next to the Gradle cache.
- **Text size:** `plugins/withStateKeptOnTextSize.js` stops Android from restarting the app, and
  losing what was typed, when the text size, display size or language changes.
- **Local testing:** `scripts/test-apk.mjs` makes a release build that talks to the Firebase
  emulators under the made-up project `demo-focus-space`. `npm run server` runs those, with stand-ins for
  Gemini and Expo from `tests/server/outside.mjs`. `scripts/launch-check.mjs` records launches.
- **iOS:** minimum 16.4, static frameworks for RNFirebase. Never built so far.
- **Deploys** are separate for the app, the functions and the rules, see `docs/deploy.md`.
  Older app versions keep calling the deployed functions.
- **Checks:** `scripts/review.mjs`, run by `.githooks/` and
  `.github/workflows/ci.yml`. `scripts/review-baseline.json` holds known debt,
  which may shrink but not grow.

---

## 12. Glossary & conventions

- **Active Recall** — testing yourself to strengthen memory through retrieval.
- **Pomodoro** — focus/break cycles (e.g., 25 min focus + short break).
- **Spaced Repetition / FSRS** — reviewing material at increasing intervals; FSRS is the
  scheduling algorithm. Terms: **stability** (how long memory lasts), **difficulty** (1–10),
  **retention** (target recall probability, set to 0.9), **lapse** (a forgotten card),
  **ratings** (1 Again / 2 Hard / 3 Good / 4 Easy).
- **Deep Work** — long, uninterrupted, distraction-free focus (the planned concept).
- **Theme tokens** — colors come from `useTheme().colors` (`ThemeContext.tsx`); prefer tokens over
  hardcoded hex.
- **Storage keys** — currently inline strings; the convention going forward (per `plan.md`) is to
  centralize them and scope user data with `:{uid}`.

---

## 13. Current state & known gaps

Good foundations: one Firebase setup, a server-side AI proxy, FSRS scheduling and
theme tokens. Known problems are in `docs/audit-2026-12.md`, and the order for
fixing them is in `plan.md`.
