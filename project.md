# Focus Space — Project Briefing (`project.md`)

> **Purpose of this file:** a single, self-contained briefing so any new contributor — human or
> AI — can get up to speed on what Focus Space is, how it's built, and where everything lives.
> For the production-readiness roadmap and how to work on it, see **`plan.md`**.
>
> _Last verified against the codebase: 2026-06-24._

> **Targeted review 2026-09-04:** architecture and selected source/config files were reread;
> no install, type check, test, build, or device run was performed (both `node_modules`
> directories are absent). Feature descriptions describe source behavior, not verified release
> readiness. See the revised `plan.md` for the execution order and session log.

> **Checkpoint 2026-09-19:** dependencies are now installed in both packages. App lint
> has 0 errors/0 warnings, app and backend typechecks pass, and Jest passes 7 tests
> across 2 suites. React/test-renderer both resolve to 19.1.0. Device launches and
> production readiness remain unverified. Start a new session with `AGENTS.md` and
> the **Resume here** section of `plan.md`; next is learner-led formatting setup.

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
| **Deep Work** | `/deepWork` | **Placeholder only** ("Hello Deep Work"); shown as "Coming Soon" on the home screen. The intended concept (distraction-free deep focus) is specified in `plan.md`. | `app/deepWork.tsx` |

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
- **Onboarding** (`/onboarding`) — first-run walkthrough, gated per user.
- **Auth screens** — `/signin`, `/signup`, `/forgot-password` (email/password + Google Sign-In).
- **Info screens** — `/about`, `/helpSupport`, `/privacySecurity`.

---

## 3. Tech stack

| Area | Choice | Version (from `package.json`) |
|---|---|---|
| Framework | **Expo** (managed) | `~54.0.34` |
| Runtime | **React Native** | `0.81.5` (New Architecture **enabled**) |
| UI library | **React** | `^19.1.0` |
| Language | **TypeScript** (`strict: true`) | `~5.9.2` |
| Navigation | **expo-router** (file-based) | `~6.0.23` |
| Backend | **Firebase** — Auth, Firestore, Cloud Functions, Storage, App Check | `firebase ^12.9.0`, `@react-native-firebase/app(-check) ^23.8.8` |
| Auth (social) | **Google Sign-In** | `@react-native-google-signin/google-signin ^16.1.2` |
| AI | **Google Gemini** via `@google/generative-ai` (**server-side only**) | `^0.24.1` |
| Spaced repetition | **ts-fsrs** (FSRS scheduler) | `^5.3.2` |
| Animation | **Reanimated 4** + **worklets**, **Lottie** | `reanimated ~4.1.1`, `worklets 0.5.1`, `lottie-react-native ~7.3.1` |
| Charts | **react-native-gifted-charts** | `^1.4.70` |
| Local storage | **AsyncStorage** | `2.2.0` |
| Audio | **expo-audio** (recording for Active Recall) | `~1.1.1` |
| Notifications | **expo-notifications** | `~0.32.17` |
| Vector graphics/icons | **react-native-svg**, `@expo/vector-icons` | `15.12.1`, `^15.0.2` |
| Fonts | Google fonts (Inter, Lato, Playfair Display) + custom `.ttf`/`.otf` in `assets/fonts` | — |
| Testing | **jest-expo** (7 tests in 2 suites; native services mocked) | `~54.0.17` |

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
        │ Firebase (client SDK)         │               │ Cloud Functions (functions/src/index.ts) │
        │  • Auth (email/pw + Google)   │               │  • generateContentProxy   ──┐            │
        │  • Firestore (users, invites, │               │  • evaluateScoreProxy     ──┤            │
        │    study_history)             │               │  • createPomodoroInvite     │  Gemini    │
        │  • Storage (profile images)   │               │  • sendInviteNotification ──┘  API key   │
        │  • App Check                  │               │  • deleteMyAccountAndData     (server)   │
        └───────────────────────────────┘               └──────────────────────────────────────────┘
```

**The key design decision:** the **Gemini API key never ships in the client**. All AI calls go
through **Firebase Cloud Functions** (the "AI proxy pattern"), which hold the key in their own
environment, enforce **rate limiting** and optional **App Check**, and return clean JSON. This is
the single most important architectural strength to preserve.

---

## 5. Directory map

```
Future_Focus_Space/
├─ app/                    # expo-router screens (each file = a route)
│  ├─ _layout.tsx          # Root layout: providers, auth/onboarding gating, deep links (471 lines)
│  ├─ index.tsx            # Entry redirect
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
│  ├─ signin/signup/forgot-password/onboarding.tsx
│  └─ about/helpSupport/privacySecurity/editProfile/autoStartTimers.tsx
├─ components/             # ⚠️ Catch-all: real components + hooks + services + utils mixed
│  ├─ (components) OrganicCard, HamburgerMenu, FocusSpaceLogo, ReviewHorizonHistogram, Themed, ...
│  ├─ (hooks)      usePomodoro, usePushNotifications, useDueCards, useNavigationGuard,
│  │               useInactivityReengagement, ThemeContext (provider+hook)
│  ├─ (services)   fsrsService, spacedRepetitionStorage, analytics, getInvitationDetails
│  └─ (utils/cfg)  regex, dailyUsageHeatmap, launchStreak, *Settings (pomodoro/notification/autoStart)
├─ constants/             # Colors, Engagement (inactivity config)
├─ firebase/              # firebaseConfig.ts (client init: auth, db, storage, App Check)
├─ functions/             # Cloud Functions (TypeScript) — Gemini proxy, invites, account deletion
├─ assets/                # fonts, images, sounds, Lottie animations
├─ android/               # Native Android project (CNG output; gitignored in places)
├─ firestore.rules        # Firestore security rules
├─ app.json / eas.json    # Expo + EAS Build config
└─ .env                   # Local client env vars (gitignored); .env.example is currently absent
```

> **Important caveat:** `components/` currently mixes four different concerns (UI, hooks, services,
> utils). Untangling this into `services/`, `hooks/`, and `types/` is **Phase 1 of `plan.md`**.

---

## 6. Routing map

Routing is **file-based** via expo-router. The bottom **tab bar is hidden**
(`app/(tabs)/_layout.tsx` sets `tabBarStyle: { display: 'none' }`); the user navigates through a
global **`HamburgerMenu`** rendered in the root layout, and via the technique cards on the home screen.

| Route | Screen | Notes |
|---|---|---|
| `/` | `app/index.tsx` | Entry / redirect |
| `/(tabs)/main` | Home hub | Technique cards (`OrganicCard`) |
| `/(tabs)/calender` | Calendar | Study blocks, reminders |
| `/(tabs)/profile` | Profile | Stats, streak, photo |
| `/(tabs)/settings` | Settings | Theme, notifications, account |
| `/activeRecall` | Active Recall | AI quiz |
| `/pomodoro` | Pomodoro | Timer + collaboration |
| `/spacedRepetition` → `/spacedRepetitionBlock` | Decks → review | FSRS |
| `/deepWork` | Deep Work | Placeholder |
| `/signin`, `/signup`, `/forgot-password`, `/onboarding` | Auth flow | Gated in `_layout.tsx` |
| `/editProfile`, `/about`, `/helpSupport`, `/privacySecurity`, `/autoStartTimers` | Secondary | — |

**Technique routing helper:** `components/studyTechniqueRoutes.ts` maps a technique name string →
route, used so cards/links stay in sync.

**Auth & onboarding gating** lives in `app/_layout.tsx`: it subscribes to Firebase
`onAuthStateChanged`, checks email verification, and reads per-user AsyncStorage flags
(`onboardingSeen:{uid}`, `forceOnboarding:{uid}`) to decide whether to route a user to the app,
onboarding, or sign-in. It also handles email-verification **deep links**.

---

## 7. Data model & persistence

The app uses **two stores**: **AsyncStorage** (device-local, fast, offline) and **Firestore**
(cloud, cross-device, collaboration).

### 7.1 AsyncStorage keys
> ⚠️ Note the **"User-scoped?"** column. Keys that are **not** user-scoped will **collide if two
> accounts use the same device**. Fixing this is a task in `plan.md` (Phase 1 / Phase 5).

| Key | Purpose | File | User-scoped? |
|---|---|---|---|
| `onboardingSeen:{uid}` | Onboarding completed | `_layout.tsx`, `onboarding.tsx` | ✅ |
| `forceOnboarding:{uid}` | Force onboarding for new Google users | `signin.tsx`, `signup.tsx` | ✅ |
| `launchStreak:{uid}` / `lastLaunchDate:{uid}` | Daily launch streak | `launchStreak.ts` | ✅ |
| `appUsageSecondsByDay:{uid}` | Usage heatmap | `dailyUsageHeatmap.ts` | ✅ |
| `@focus_space_dark_mode` | Theme preference | `ThemeContext.tsx` | ❌ |
| `defaultPomodoroDuration` | Default timer length | `pomodoroSettings.ts` | ❌ |
| `notificationsEnabled` / `soundEffectsEnabled` | Toggles | `notificationSettings.ts` | ❌ |
| `autoStartSessionEnabled` / `autoStartBreakEnabled` | Auto-start | `autoStartSettings.ts` | ❌ |
| `pomodoroTimerState` / `pomodoroTotalMinutes` | Active timer + total | `usePomodoro.ts` | ❌ |
| `@focus_space_spaced_repetition_blocks_v1` | FSRS decks (all in one key) | `spacedRepetitionStorage.ts` | ❌ |
| `calendar.events.v1` | Calendar events | `calender.tsx` | ❌ |
| `activeSessionId` / `userRole` / `pauseTimeStamp` | Collaboration session state | `pomodoro.tsx` | ❌ |
| `activeRecallStudyMaterialsCacheV1` / `activeRecallWeaknesssesCacheV1` | AI cache | `activeRecall.tsx` | ❌ |

### 7.2 Firestore collections
| Collection | Doc | Key fields | Rules |
|---|---|---|---|
| `users/{uid}` | per user | `displayName`, `email`, `photoURL`, `pushToken`, settings | Owner-only read/write |
| `invitations/{id}` | per invite | `senderEmail/Uid`, `receiverEmail/Uid`, `status` (`pending`→`accepted`/`started`/`paused`/`left`/`finished`), timing | Participants only; identity fields immutable after create (see `firestore.rules`) |
| `study_history/{id}` | per recall session | `userId`, topic, detected weaknesses | Owner checks exist; update ownership gap described below |
| `_rate_limits/...` | internal | hashed `uid`/IP + window counters | Server-managed intent; explicit client denial still needs verification |

`firestore.rules` is uid-aware (with an email fallback for older invite docs) and reserves
`users/` and `invitations/` from its catch-all. **Known gap:** catch-all updates check only the
proposed `userId`, not existing ownership; server-only paths also need explicit protection.
Phase S covers emulator verification and correction. Deployed rules were not inspected.

### 7.3 FSRS card schema (`components/spacedRepetitionStorage.ts`)
A **block** = `{ id, name, cards[] }`. A **card** carries FSRS state:
`due` (epoch ms), `stability`, `difficulty` (1–10), `elapsed_days`, `scheduled_days`, `reps`,
`lapses`, `state` (`CardState`: New/Learning/Review/Relearning), `learning_steps`,
`last_review?`, `last_rating?` (1 Again / 2 Hard / 3 Good / 4 Easy). The storage layer
defensively normalizes/migrates shapes on read.

---

## 8. AI integration (Gemini)

- **Where:** all calls run **server-side** in `functions/src/index.ts`. The client calls Firebase
  **callable functions**; it never sees the API key.
- **Functions:**
  - `generateContentProxy` — topic → `{ summary, quiz }` JSON (Active Recall + Pomodoro to-do plan).
  - `evaluateScoreProxy` — grades a spoken/typed answer (accepts base64 audio, `audio/m4a`).
- **Model:** `gemini-3-flash-preview` (hardcoded), `generationConfig.responseMimeType = "application/json"`.
- **Rate limiting:** per-user/IP, hashed identifiers, fixed time windows (≈20/min generate,
  ≈10/min evaluate, ≈30/min invite). Optional **App Check** enforcement via `ENFORCE_APP_CHECK`.
- **Prompt-injection posture:** system instructions tell the model to treat user input as
  untrusted, and JSON-mode constrains output — but user text is still concatenated into the
  prompt, so hardening here is a `plan.md` item.
- **Client caching:** Active Recall caches generated summaries/quizzes and detected weaknesses in
  AsyncStorage so it can fall back when offline.

---

## 9. Auth & security

- **Methods:** Firebase email/password **and** Google Sign-In (native + web client IDs).
- **Email verification** is enforced for password accounts (handled in `_layout.tsx`); new Google
  users are pushed through onboarding via the `forceOnboarding:{uid}` flag.
- **App Check:** reCAPTCHA v3 on web; native tokens bridged into the Firebase JS SDK via a
  `CustomProvider` (`firebase/firebaseConfig.ts`). The inspected options configure Android
  debug/Play Integrity; iOS provider setup needs verification. Production builds must exclude
  debug tokens and use verified production providers/enforcement.
- **Firestore rules:** invitation identity fields locked after creation; study-data ownership
  checks need the Phase S correction described in §7.2.
- **Account deletion:** `deleteMyAccountAndData` exists; completeness, partial-failure recovery,
  local cleanup, and privacy obligations still require verification.
- **Storage rules:** `firebase.json` references `storage.rules`, absent in this checkout.
  Live access policy is unknown; restore and test the versioned policy in Phase S.
- **Secrets configuration:** ignore patterns cover `.env`, `google-services.json`, and `*.jks`.
  `EXPO_PUBLIC_*` values ship to clients; that prefix does not make a secret safe to expose.
  The AI function reads `GEMINI_API_KEY` server-side. This review did not audit Git history
  or production secret configuration.

---

## 10. Cross-platform notes (iOS + Android)

**Handled today:** SafeArea on most screens, themed StatusBar, KeyboardAvoidingView on auth
screens, Android notification **channels**, platform branches for the date picker.

**Pending (tracked in `plan.md` Phase 3):**
- `app.json` has a stale `edgeToEdgeEnabled: false` flag: SDK 54 makes edge-to-edge mandatory.
  Verify native config, insets, and system-bar contrast on devices; see Step 3.2 and its Expo sources.
- `KeyboardAvoidingView` uses `behavior="padding"` for **both** platforms on auth screens
  and Android native keyboard mode is `"pan"`; choose behavior from layout/device testing.
- Root `SafeAreaView` uses `edges={['bottom']}` only.
- Several modals already implement `onRequestClose`; audit coverage and router back behavior.
  Native open modals suppress `BackHandler` events (see Step 3.3's React Native reference).
- Background timer accuracy differs by OS (iOS suspends JS timers; the app compensates with
  AppState math + scheduled notifications).

---

## 11. Build, environment & deployment

- **Run locally:** `npm install` → `npx expo start` (dev client). `npm run android` / `npm run ios`
  for native builds. Tests: `npm test` (jest-expo).
- **EAS Build** profiles in `eas.json`: `development`, `preview`, `production` (production
  auto-increments version; `appVersionSource: remote`).
- **Client env vars** (`.env`; an example file still needs to be created): `EXPO_PUBLIC_FIREBASE_*`,
  `EXPO_PUBLIC_GOOGLE_WEB_CLIENT_ID` (+ iOS/Android client IDs),
  `EXPO_PUBLIC_FIREBASE_RECAPTCHA_V3_SITE_KEY`, `EXPO_PUBLIC_APP_CHECK_DEBUG_TOKEN_ANDROID`,
  optional `EXPO_PUBLIC_TERMS_URL` / `EXPO_PUBLIC_PRIVACY_URL` / `EXPO_PUBLIC_INACTIVITY_REENGAGEMENT_HOURS`.
- **Functions env** (`functions/.env`): `GEMINI_API_KEY`, `ENFORCE_APP_CHECK`.
- **Firebase deploys:** `firebase deploy --only firestore:rules` after rule changes; deploy
  functions after backend changes. Google Sign-In needs matching SHA-1/SHA-256 fingerprints +
  valid `google-services.json`.
- **Native config:** `com.ahmed.focusSpace` (iOS + Android); permissions: `RECORD_AUDIO`,
  `INTERNET`, `MODIFY_AUDIO_SETTINGS`. New Architecture enabled.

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

Useful foundations present in source: centralized Firebase init, server-side AI proxy with rate
limiting, FSRS integration, and a theming system. Runtime behavior still needs baseline checks.

Known gaps (full roadmap in **`plan.md`**): `components/` mixes concerns; three god-components;
no `AuthContext`; no error boundary; scattered/global storage keys; minimal tests and accessibility;
existing ESLint config does not extend the installed Expo config; Firestore ownership gap; missing
Storage rules; cross-platform behavior unverified; Deep Work unimplemented; AI prompts hardcoded.

➡️ **Next:** read **`plan.md`** for the prioritized, step-by-step improvement roadmap.
