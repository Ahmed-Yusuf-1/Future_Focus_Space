# Focus Space plan

One target per session, starting with the first thing a person sees and moving
inward. The full list of findings is in [docs/audit-2026-12.md](docs/audit-2026-12.md).
Earlier plans are in [docs/archive](docs/archive).

## Resume here

**Updated:** 2026-12-23

**Now:** Target 1 is built, tested on the emulator and reviewed. One thing is
left that only a phone can answer: the launch time on the owner's phone. Next is
**Target 2, Server and data lockdown**, when the owner sets the goal.

**Branches, to merge in this order**

1. `chore/baseline-and-review-tooling`: Android builds again, review gate, plan.
2. `chore/expo-sdk-58`: Expo 58, React Native 0.88, Firebase 13.
3. `feat/launch-and-first-run`: Target 1.

**Waiting on the owner**

- Measure on the phone. Connect it with USB debugging on, then run
  `node scripts/test-apk.mjs --phone --live --install` and
  `node scripts/launch-check.mjs --phone`. Under 2 seconds finishes Target 1.
- The first section of `docs/private/security-findings.md`, which exists only on
  the owner's computer.
- Put the new Gemini key in `functions/.env` and deploy the functions. The old
  key is deleted, so AI features do not work until then.
- Register the local debug signature in Firebase and download a new
  `google-services.json`. Until then "Continue with Google" fails in builds made
  on this computer and says so. Email sign-in is not affected.
- Review and merge the pull requests.

**Never checked so far:** a physical phone, iOS, a real Google sign-in, real
emails, the deployed backend.

## How a session runs

1. Read this section, the target below, and its part of the audit.
2. Research anything uncertain first, and write down what was learned and from
   where in `docs/research/`.
3. Branch from `main`: `feat/…`, `fix/…` or `chore/…`.
4. Measure or capture how it behaves today.
5. Build in small commits, with tests for the logic.
6. Review with [REVIEW.md](REVIEW.md). Fix. Repeat until nothing important is
   left.
7. Run it on the emulator, then on the owner's phone.
8. Push, open a pull request, update this file. The owner merges.

Changes to the look are welcome inside a target. A new structure or a new
design direction is proposed to the owner first.

## Targets

| # | Target | What a person gets |
| --- | --- | --- |
| 1 | **Launch and first run** | Opens fast, never flashes the wrong screen, and signing up has no dead ends |
| 2 | **Server and data lockdown** | Their data is theirs, and nobody can misuse the AI quota |
| 3 | **Safe local data** | Decks and settings survive errors, updates and a second account |
| 4 | **Home, navigation and shared pieces** | Every screen feels like one app, at any size, in light and dark |
| 5 | **Pomodoro, solo** | A timer that is right even after the app was closed |
| 6 | **Spaced Repetition** | Honest reviews, editable cards, intervals that match what is shown |
| 7 | **Active Recall** | Feedback after each question, and misses that come back later |
| 8 | **Calendar** | A history, and reminders that can be trusted |
| 9 | **Study together** | Sessions that survive a bad connection |
| 10 | **Profile, settings and help** | Every row does something |
| 11 | **Deep Work** | A real mode, or no empty page |
| 12 | **Release** | iOS, store requirements, crash reports |

Order matters in three places. Nothing new is released to the public before 2.
Target 3 comes before the features that store things. Target 6 comes before 7,
because missed questions become flashcards. Updates to dependencies happen
between targets, never inside one.

## Target 1: Launch and first run

**Goal.** From tapping the icon to a useful first screen, everything is quick,
calm and correct, and every possible situation has a way forward.

**Covers.** Icon and splash, startup, sign in, sign up, Google, password reset,
email verification, onboarding, and arriving on Home for the first time.

### Slices, each one reviewed and shippable

1. **Measure.** Cold start of a release build, ten times each: signed out,
   signed in, offline. Record the launch and look for wrong frames. Set up the
   Firebase Auth emulator so every flow can be tried without real accounts.
2. **Startup.** Load only what the first screen needs, and drop the fixed waits
   and the timer that pretends sign-in has finished. The splash leaves when the
   right screen is ready. One tested function decides where to go, used by
   route guards instead of the redirect effect. Add an error screen with a way
   to retry.
3. **Splash and icon.** Light and dark splash that match the first screen, and a
   proper Android adaptive icon.
4. **Sign in, sign up, reset.** One shared form. Clear messages under the right
   field without the page jumping. Password rules visible while typing.
   Autofill and password managers, keyboard "next" and "done", 48 dp targets,
   labels, dark mode, largest text size. One Google button with human errors.
5. **Verification.** Notices by itself when the email is confirmed. Resend with
   a countdown, change the address, or sign out. Google accounts skip it.
6. **Onboarding.** Short, skippable, and ends by starting one real thing. Ask
   for notifications when the first reminder or timer is set.

### Every situation

| Situation | Expected |
| --- | --- |
| First launch, signed out | Splash, then sign in. No other screen in between |
| Returning, signed in | Straight to Home |
| Signed in, offline or slow | Home from saved state, never the sign-in page |
| Closed during sign-up, verification or onboarding | Continues at that step |
| Mistyped email address | Can change it or start over |
| Email confirmed on another device | Moves on by itself or on return |
| Email already used, or used with Google | Says which way to sign in, where that can be known safely |
| Google cancelled, no Play Services, no network | Back to the form with a calm message |
| Account deleted or disabled elsewhere | Signed out with an explanation |
| Opened from an invite or notification | Goes there, after signing in if needed |
| Second account on the same phone | Nothing left from the first one |
| Text size, theme or rotation changes | Same screen, nothing typed is lost |

### Done when

- No fixed waits remain. A release build reaches a usable screen in under 2
  seconds on the owner's phone, with before and after numbers recorded.
- Ten of ten recorded launches show no wrong or blank frame, for each of signed
  out, signed in and offline.
- Every row in the table above was tried, and the routing function has a test
  for each.
- All targets are at least 48 dp and labelled, and it works in light and dark at
  the largest text size.
- `npm run review:full` passes and the reading pass has nothing important left.

### Decisions

- People can try the timer before making an account (owner, 2026-12-22). What
  they did moves into the account they make.
- Sign in with Apple needs a paid Apple developer account. Planned for Target 12
  unless iOS should come sooner.

### Result, 2026-12-23

Cold start of a release build on the Android emulator, less than an hour after
starting it, ten recorded launches each, medians. "Good" means no blank or wrong frame, the right
screen at the end, and under 2 seconds.

| Situation | Before | After |
| --- | --- | --- |
| Signed out | 839 ms, 0 of 10 good | 639 ms, 10 of 10 good |
| Signed in | 1240 ms, 1 of 10 good | 548 ms, 10 of 10 good |
| Signed in, no connection | 0 of 3 good | 571 ms, 10 of 10 good |
| Trying the timer | did not exist | 800 ms, 10 of 10 good |

The slowest of these forty took 883 ms. Together with the repeats, 295 launches
were recorded after the last change to how the app starts. None showed a blank
or wrong screen, and two took longer than 2 seconds:

- 2187 ms, while the computer was busy with fifty videos at the same time.
- 477 ms by Android's count, but the picture only settled after 2133 ms. Not
  explained. It did not come back in more than 200 launches. The emulator does
  stand still as a whole now and then, for up to eight seconds.

Two earlier recordings with "wrong" frames had been unexplained. A third one was
kept: Android's own opening animation had stopped halfway, and the checker took
that picture for the splash. It knows the difference now, still flags the old
version, and keeps the video and the system log of every bad launch.

## Session record

### 2026-12-22: groundwork

Done by the assistant at the owner's request.

- Read the whole repository and wrote the audit. Researched Active Recall and
  staged reviews.
- Updated SDK 57 packages. No critical advisories remain in what ships. The
  high ones that remain sit inside other packages.
- Fixed the Android build on Windows (260 character path limit) and the
  non-square icon. Expo Doctor passes every check.
- Added `npm run review`, git hooks, CI and `REVIEW.md`.
- Ran on the Android emulator: launch, sign in with an empty form, sign up,
  password reset, dark mode and large text, all signed out.
- Upgraded to Expo SDK 58 on its own branch, with RNFirebase 27, Google Sign-In
  17, firebase-admin 14 and expo-server-sdk 8. The backend audit is at 0. The
  same signed-out screens were tried again and behave the same.
- Held back on purpose: packages that Expo 58 pins (AsyncStorage, Reanimated,
  TypeScript, ESLint) and ts-fsrs 6, which decides review dates and belongs in
  Target 6.
- Backend changes are compiled and loaded, not deployed and not run.

### 2026-12-23: Target 1, launch and first run

- **Start.** What the first screen needs is read from the phone in one go, and
  nothing waits for the network. `components/session/` decides who is using the
  app and where they belong; the routes are guarded with it. The old redirect
  effect, the fixed waits and the 2.5 second guess are gone.
- **Entry pages.** Sign in, sign up, reset, confirming the email and the first
  question are new, on shared parts in `components/ui/`. Icon and splash fit
  together, light and dark.
- **The name** has moving rings that gather and bloom, also under a finger.
- **Without an account** the timer can be tried.
- **Second account.** Study data is moved aside when somebody else signs in.
- **Removed** with the owner's yes: 41 unused files and five unused packages.
- **Tools.** `scripts/test-apk.mjs` builds a release that talks to local Firebase
  emulators, and `scripts/launch-check.mjs` records launches. The review gate
  refuses emulator settings in env files and debug tokens in the bundle.
- **Tried on the emulator:** every row of the table, a 360 by 640 dp phone, the
  largest text, dark, no motion, a slow connection, and updating over the old
  version. Sign-in and theme survive the update. A running timer does not, which
  is how the old version works too (Target 5).
- **Found while reviewing, and fixed:** signing out after deleting an account
  created its profile again. Reminders came back although notifications were
  off. Test builds knew the real storage bucket.
- **Second reading of the finished branch, and fixed:** "Back to the timer"
  opened a second timer on top of the running one, so minutes could count twice.
  Restoring reminders could undo an event that was added at that moment. The
  question about notifications paused a friend's timer.
- **Research:** `docs/research/launch-and-sign-in.md`.
