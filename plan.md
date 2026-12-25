# Focus Space plan

One target per session, starting with the first thing a person sees and moving
inward. The full list of findings is in [docs/audit-2026-12.md](docs/audit-2026-12.md).
Earlier plans are in [docs/archive](docs/archive).

## Resume here

**Updated:** 2026-12-23

**Now:** Targets 1 and 2 are built, tested on the emulator and reviewed. Nothing
of Target 2 is live: the owner deploys it with [docs/deploy.md](docs/deploy.md).
Next is **Target 3, Safe local data**, when the owner sets the goal.

**Branches, to merge in this order**

1. `chore/baseline-and-review-tooling`: Android builds again, review gate, plan.
2. `chore/expo-sdk-58`: Expo 58, React Native 0.88, Firebase 13.
3. `feat/launch-and-first-run`: Target 1.
4. `feat/server-lockdown`: Target 2.

**Waiting on the owner**

- Review and merge the pull requests, then follow `docs/deploy.md` from the top
  soon after. AI features do not work until the new Gemini key is there. It is a
  secret now and does not go into `functions/.env`.
- Decide who the app is for, see the decisions of Target 2.
- Read `PRIVACY_POLICY.md` and `DELETE_ACCOUNT.md`, and put them on the website.
- Measure the launch on the phone. Connect it with USB debugging on, then run
  `node scripts/test-apk.mjs --phone --live --install` and
  `node scripts/launch-check.mjs --phone`. Under 2 seconds finishes Target 1.
- The first section of `docs/private/security-findings.md`, which exists only on
  the owner's computer.
- Register the local debug signature in Firebase and download a new
  `google-services.json`. Until then "Continue with Google" fails in builds made
  on this computer and says so. Email sign-in is not affected.

**Never checked so far:** a physical phone, iOS, a real Google sign-in, real
emails, real notifications, answers from the real Gemini, App Check with a real
proof, and the deployed backend.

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

### Done when

- No fixed waits remain. A release build reaches a usable screen in under 2
  seconds on the owner's phone, with before and after numbers recorded.
- Ten of ten recorded launches show no wrong or blank frame, for each of signed
  out, signed in and offline.
- Every situation was tried, and the routing function has a test for each.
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

## Target 2: Server and data lockdown

**Goal.** Their data is theirs, and nobody can misuse the AI quota.

**Covers.** Database and storage rules, the functions, App Check, account
deletion, and a privacy policy that says what happens.

### Done when

- Every collection and file path is named in the rules, and every rule has a test
  that runs on the emulators, also against people who are not allowed.
- The instructions for the AI are on the server, with limits for each person and
  for everybody. Answers are checked before the app gets them.
- Deleting an account leaves nothing behind, on the server or on the phone.
- The app people have today keeps working with the new server.
- Every error in these flows says what happened and what to do.
- `npm run review:full` passes and the reading pass has nothing important left.

### Decisions

- **Open, for the owner: who is the app for?** Google does not allow Gemini in
  apps that are made for, or likely to be used by, people under 18. A study app
  is close to that line. Three ways: say 18 and older and ask for the age, offer
  the AI features only to adults, or use another AI provider with other rules.
  This has to be clear before the next release in the Play Store.
- **Paid Gemini.** The key belongs in the project with billing. Otherwise Google
  may use what people say and write to improve its products.
- An invitation gives the same answer for every address. A mistyped one is
  therefore not noticed, so the app says when it shows up and for whom.
- App Check starts in a mode that only watches, so that nobody is locked out by a
  wrong setting. The steps are in `docs/deploy.md`.

### Result, 2026-12-23

| | Now |
| --- | --- |
| Tests of rules and functions | 61, in about a minute. CI has a job for them, which first runs with the pull request |
| Unit tests | 127 |
| AI requests | 10 a minute, 60 a day for each person, 1,500 a day for all |
| Forty deletions, some at the same moment | all complete, the slowest 2.5 s |
| The code of version 1.0.4 with the new server | quiz, plan, both kinds of invitation and a shared session work |
| Ten launches after all changes | signed out 622 ms, signed in 516 ms (medians), all 20 good |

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

### 2026-12-23: Target 2, server and data lockdown

- **Rules.** Rewritten with every collection by name, and the first rules for
  storage in this repository. What someone found difficult is saved with their
  account now; the old rules refused it even to its owner.
- **Functions.** One for each task in `functions/src/`, on the current Gemini
  package and a model that is not a preview. The old names still answer.
- **App Check** on Android and iOS, on by default on the server.
- **Active Recall.** Topics in any language. The countdown stops the recording,
  "Try Again" uses the same recording, and leaving the page throws it away.
- **Studying together.** Clear words when an invitation was declined, ran out or
  is for another address, and when the other account is gone. The dialog shows
  the address behind a name.
- **Deleting.** Everything goes, including pictures, and the phone forgets the
  invited addresses. A replaced profile picture is deleted as well.
- **Large text.** Buttons grow with it and Home scrolls. At normal size, five
  pages are the same to the pixel.
- **Policy.** `PRIVACY_POLICY.md` is new, and `DELETE_ACCOUNT.md` is the page
  Google Play asks for.
- **Tried on the emulator** with a local server: Active Recall from topic to
  result, microphone refused, no connection, daily limit, an answer that Gemini
  refuses; the to-do plan; inviting, accepting, declining, pausing, leaving, an
  old and a wrong link, a host who deletes the account; pictures; deleting with
  and without a connection; an address confirmed a moment ago; dark and large.
  A build for the real project starts App Check and reaches the real sign-in.
- **Found while testing, and fixed:** labels of small buttons were cut off at
  large text. A wrong password left an uploaded picture behind. A recording
  stayed on the phone when someone left in the middle.
- **Research:** `docs/research/server-and-data.md`.
