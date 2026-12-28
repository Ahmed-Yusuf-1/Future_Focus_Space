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
| **Active Recall** | `/activeRecall` | A topic, or the person's own notes → Gemini writes a summary and questions with their answers. One question at a time: answer from memory, see the answer, tick what was in it. Missed ones come again at the end and become flashcards. Saved after every step. Afterwards, one minute of explaining out loud can be graded by AI. | `app/activeRecall.tsx`, `components/recall/` |
| **Pomodoro Flow** | `/pomodoro` | Timer for 25 or 50 minutes with breaks. It goes on when the app is closed. A **to-do plan** that people write themselves or let AI make, and **real-time collaborative sessions** (study with a friend via invites). | `app/pomodoro.tsx`, `components/timer/`, `components/together/` |
| **Spaced Repetition** | `/spacedRepetition` | Flashcard decks ("blocks") scheduled by the **FSRS** algorithm (`ts-fsrs`). One sitting goes through one block or all: answer, then Forgot, Hard, Good or Easy, each with the time until the card comes back. Undo, skip, edit, delete, search. | `app/spacedRepetition.tsx`, `app/spacedRepetitionBlock.tsx`, `app/review.tsx`, `components/cards/`, `components/fsrsService.ts`, `components/data/decks.ts` |
| **Deep Work** | `/deepWork` | One session of 60, 90 or 120 minutes on one thing, without breaks. Other thoughts are kept for later. Afterwards one question: did you get it done? Why: `docs/research/deep-work.md`. | `app/deepWork.tsx`, `components/deepWork/` |

### Supporting features
- **Calendar** (`/(tabs)/calendar`) — a month that shows how long somebody studied on each day, and what is
  planned. Planned sessions can be changed, deleted and planned again, and remind on time. `components/calendar/`.
- **Profile & Progress** (`/(tabs)/profile`, `/editProfile`) — name, picture (Firebase
  Storage), daily goal, one next step, time of focus, days in a row, cards learned. Name, picture,
  email and password are changed one at a time (`components/profile/`).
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
| Local storage | **SQLite** (`expo-sqlite`) for study data, **AsyncStorage** for settings |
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
        │     • Tabs: main, calendar, profile, settings   • Auth: signin/signup/onboarding         │
        │  Local state/persistence: React Context (Theme) + SQLite, AsyncStorage                    │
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
│  │  ├─ _layout.tsx       # main / calendar / profile / settings
│  │  ├─ main.tsx          # Home hub: technique cards
│  │  ├─ calendar.tsx      # Calendar, put together from components/calendar
│  │  ├─ profile.tsx
│  │  └─ settings.tsx
│  ├─ activeRecall.tsx     # Active Recall, put together from components/recall
│  ├─ pomodoro.tsx         # The timer, put together from components/timer and /together
│  ├─ spacedRepetition.tsx / spacedRepetitionBlock.tsx / review.tsx  # all blocks, one block, one sitting
│  ├─ deepWork.tsx         # one long session
│  ├─ signin/signup/forgot-password/verify-email/onboarding.tsx
│  └─ about/helpSupport/privacySecurity/editProfile/autoStartTimers.tsx
├─ components/             # ⚠️ Catch-all: real components + hooks + services + utils mixed
│  ├─ session/     who is using the app and where they belong
│  ├─ profile/     changes to the account, the next step, the words for the goal
│  ├─ data/        what people save on the phone: one database for each person
│  ├─ launch/      splash, held links, back button, error screen
│  ├─ auth/        signing in, creating accounts, confirming email, messages
│  ├─ ui/          what pages are made of: Page, Section, Row, Dialog, Button, TextField, Notice, FormPage
│  ├─ home/        the changing word in the title of Home
│  ├─ timer/       clock.ts has the rules, timer.ts the timer that runs, signals.ts its notifications. Also for Deep Work
│  ├─ deepWork/    rules.ts has what it remembers, the rest shows it
│  ├─ together/    protocol.ts has the rules of a shared session, session.ts the one that runs
│  ├─ cards/       review.ts has the rules of a sitting with flashcards
│  ├─ recall/      session.ts has the rules of studying a topic
│  ├─ calendar/    days.ts and form.ts have the rules, the rest shows them
│  ├─ brand/       Logo and its moving rings
│  ├─ (components) OrganicCard, HamburgerMenu, ...
│  ├─ (hooks)      usePushNotifications, useNavigationGuard,
│  │               useInactivityReengagement, ThemeContext (provider+hook)
│  ├─ (services)   fsrsService, settings, calendarReminders, scheduleNotification, analytics, invitations, studyHistory, recordings, profilePicture
│  └─ (utils/cfg)  regex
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
The menu goes back to a page that is already open (`dismissTo`) instead of opening it again.

A page behind the menu is a `Page` with `Section`s from `components/ui/Page.tsx`, filled with the rows of
`components/ui/Row.tsx`. Questions and small forms are a `Dialog`. Pages
before Home use `FormPage`. Something new fades in with `Appear`, never with
`entering` of Reanimated: with animations turned off, that leaves it invisible.
Titles in Playfair have no `lineHeight`: with large text Android enlarges it less than the letters
and cuts off their tails. Use `includeFontPadding: false` instead.

| Route | Screen | Notes |
|---|---|---|
| `/` | `app/index.tsx` | Start; also handles the notification that opened the app |
| `/(tabs)/main` | Home hub | Technique cards (`OrganicCard`) |
| `/(tabs)/calendar` | Calendar | What was studied and what is planned, reminders |
| `/(tabs)/profile` | Profile | Goal, next step, progress |
| `/(tabs)/settings` | Settings | Theme, notifications, account |
| `/activeRecall` | Active Recall | With `topic` it is filled in already, for a planned session |
| `/pomodoro` | Pomodoro | Timer + collaboration |
| `/spacedRepetition` → `/spacedRepetitionBlock` | All blocks → one block | |
| `/review` | Going through the cards that are due | With `blockId` only from one block |
| `/deepWork` | Deep Work | Uses the timer of Pomodoro |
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
- It also tells `components/data/database.ts` whose data to use, see 7.1.

---

## 7. Data model & persistence

The app keeps study data **on the phone** (SQLite), and what needs an account or a second person in
**Firestore**.

### 7.1 On the phone
`components/data/` has one database file for each person, and one for a guest. So nothing has to be
hidden or moved when somebody else signs in, and deleting an account deletes its file.

- `database.ts` opens the right file and runs the tasks of one person one after the other.
  `read()` and `change()` always mean the person who is using the app. A change happens completely or
  not at all. A read that fails throws: "could not be read" must never look like "there is nothing".
- `schema.ts` has the tables and the steps from one version to the next. **Never edit a step that was
  released; add one.**
- `oldData.ts` takes over what versions up to 1.0.4 saved in AsyncStorage, once for each person.
- `decks.ts`, `events.ts`, `topics.ts`, `activity.ts` and `saved.ts` are what screens use.

| Table | What is in it |
|---|---|
| `decks`, `cards` | Flashcards with their FSRS state |
| `events` | The calendar. Reminders are worked out from it, see `calendarReminders.ts` |
| `topics` | Last quiz and weak spots of each Active Recall topic |
| `focus_sessions` | Finished focus time |
| `days` | Days on which the app was opened, and seconds. The streak is counted from them |
| `saved` | Small values: the running timer, the to-do plan, the shared session, the open recall session, Deep Work, addresses invited lately |

What a guest did moves into the account they sign in to. If the app is closed in the middle, the next
start finishes it.

**AsyncStorage** holds only what belongs to the phone or is needed before the first screen:

| Key | Purpose | File |
|---|---|---|
| `notificationsEnabled`, `soundEffectsEnabled`, `autoStart…Enabled`, `defaultPomodoroDuration`, `dailyFocusGoal` | Settings | `settings.ts` |
| `@focus_space_dark_mode` | Theme | `ThemeContext.tsx` |
| `guestMode`, `signUpDraft` | Trying the timer, half-filled sign-up (never the password) | `session/savedLaunch.ts` |
| `onboardingSeen:{uid}`, `forceOnboarding:{uid}` | Onboarding finished or still due | `session/savedLaunch.ts` |
| `recentInviteEmails:{email}` | Addresses invited lately, from versions up to 1.0.4. Only read | `together/recentInvites.ts` |
| `guestDataGoesTo` | A guest is becoming this account | `data/database.ts` |

### 7.2 Firestore collections
| Collection | Key fields | Who may do what |
|---|---|---|
| `users/{uid}` | `displayName`, `email`, `photoURL`, `pushToken`, `lastActive` | Its owner reads and writes. Deleted only by the server |
| `study_history/{id}` | `userId`, `topic` (lower case), `weaknesses` | Its owner reads, creates and updates |
| `invitations/{id}` | `senderEmail/Uid/Name`, `receiverEmail`, `status`, `expiresAt`, timer fields | Created by the server. The two people in it read it and move it on, step by step. Ends after a day |
| `_rate_limits`, `_deleted_accounts`, `_push_receipts` | counters and markers with `expiresAt` | The server only. Firestore deletes them by itself |
| `_ai_reports` | `place`, `reason`, `content`, `comment`, `expiresAt` | Answers of the AI that somebody reported, without a name. The server only. Read them in the console |

`firestore.rules` names every collection. A new one is closed until a rule opens it. An address only
counts as somebody's own when it is confirmed. Files are only profile pictures, see `storage.rules`.
Run `npm run test:server` after every change to them.

### 7.3 Flashcards (`components/data/decks.ts`)
A **deck** (the app says "block") has cards. A **card** carries its FSRS state: `due` (milliseconds),
`stability`, `difficulty` (1–10), `elapsed_days`, `scheduled_days`, `reps`, `lapses`, `state`
(new, learning, review, learning again), `learning_steps`, `last_review`, `last_rating`
(1 Again, 2 Hard, 3 Good, 4 Easy).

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
- Root `SafeAreaView` uses `edges={['bottom']}` only. `Page` and `FormPage` add the room at the top.
- Native open modals suppress `BackHandler` events, so each needs `onRequestClose`.
- The timer counts nothing. It knows when a phase ends, and the notifications for the coming phases are
  planned ahead with the phone. On Android they need the permission in `plugins/withExactAlarms.js` to
  be on time, see `docs/research/timer.md`.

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
- **Deep Work** — one long session on one thing, without breaks.
- **Theme tokens** — colors come from `useTheme().colors` (`ThemeContext.tsx`); prefer tokens over
  hardcoded hex.
- **Saving on the phone** — study data goes into `components/data/`, settings into
  `components/settings.ts`. A test fails when a screen uses AsyncStorage by itself.

---

## 13. Current state & known gaps

Good foundations: one Firebase setup, a server-side AI proxy, FSRS scheduling and
theme tokens. Known problems are in `docs/audit-2026-12.md`, and the order for
fixing them is in `plan.md`.
