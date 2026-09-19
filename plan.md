# Focus Space — Production Roadmap (`plan.md`)

> A step-by-step plan to take Focus Space from "junior-built and working" to "production-grade and
> maintainable" — **while you write all the code yourself and learn as you go.**
>
> New here? Read **`project.md`** first for the full picture of the app. Then come back.

## Resume here — 2026-09-19

**Finished:** the learner's app/backend TypeScript fixes and Expo ESLint configuration,
followed by the assistant's explicitly requested cleanup of all 43 remaining warnings.
The current app lint result is **0 errors, 0 warnings**. No rules were disabled to obtain it.
The existing rendering test was repaired and timer regression tests were added.

**Next problem: finish Step 0.1 by adding on-demand Prettier formatting.** Return to
mentoring mode: briefly explain linting versus formatting, then let the learner add
the dependency, configuration, generated-file ignores, and scripts. Demonstrate on
one small file; avoid a repository-wide reformat. Done when that file formats
consistently on repeated runs and lint/typecheck/tests still pass. The warning cleanup
is complete; do not restart the Pomodoro refresher or repeat diagnostic quizzes.

**Current mentoring checkpoint:** context reread; Prettier is still absent from
root devDependencies and no Prettier config/ignore file was found. Learner's first
action is to install it locally with `npm install --save-dev --save-exact prettier`.
Review the resulting dependency entry before moving to configuration and scripts.

### Verified checkpoint

Run from the repository root; commands below all exited 0 on September 19:

| Check | Command | Result |
| --- | --- | --- |
| App lint, without cache | `npm run lint -- --no-cache` | 0 errors, 0 warnings |
| Strict warning gate | `./node_modules/.bin/eslint app components --max-warnings=0 --no-cache` | Passed |
| App TypeScript | `npm run typecheck` | No diagnostics |
| Backend TypeScript | `mise exec node@24 -- npm --prefix functions run typecheck` | No diagnostics |
| Tests, once | `npm test -- --watchAll=false --runInBand` | 2 suites, 7 tests passed |
| Diff whitespace | `git diff --check` | Passed |

App checks ran under Node 26.7.0/npm 11.19.0; backend checking used Node 24.
React and `react-test-renderer` now both resolve to 19.1.0. Dependencies are installed
in both packages. Package and lockfile changes are included; future installs should
use the lockfiles (`npm ci` in each package). A fresh-install baseline is still pending.
Unused direct lint dependencies from the old generic configuration were removed;
Expo still supplies the React/TypeScript lint plugins through its preset.

### What changed, and what remains

- Removed unused imports/state/helpers and replaced loose status comparisons.
- Stabilized timer controls and calendar callbacks; supplied effect dependencies;
  moved stateless calendar/push-registration helpers out of component scope.
- Timer drift correction reads current state via a functional update. AI plan
  items are memoized so completion cleanup does not trigger a render loop.
- Moved stale collaboration-storage cleanup into restoration after reading the
  saved connection; the old separate mount effect could race those reads.
- Tests cover ticking, stable controls, pause/resume, the selected duration, reset
  persistence, background time, automatic/manual breaks, and rendered text/font.
  Native audio, notifications, and storage are mocked; these are not device tests.
- **Still pending in 0.0b:** reproducible fresh installs/runtime alignment, Expo
  compatibility/doctor review, setup documentation/config examples, and a dev-build
  launch. Check solo timer controls, navigate away/back, background/foreground,
  two-device host/guest pause/resume/end/restoration, calendar add/drag, and notification
  toggles on available Android/iOS devices. iOS execution needs a suitable Mac/EAS/device
  route from this Linux host. None of these runtime checks is marked passed.
- **Still pending in 0.1:** formatting and broader lint coverage/environment review.
  `expo lint` currently covers `app/` and `components/`; backend/root tooling policies
  remain separate work. Security, account isolation, and release gates remain open.
- The assistant's regression tests do not complete the learner's Step 0.6 exercise.
  Review these changes before committing; this session made no commit or deployment.

For a new session in this repository, start with: **“Read AGENTS.md and the Resume here
section of plan.md. Continue Step 0.1 with me implementing the formatting setup.”**

> **Revised 2026-09-04:** this is the authoritative roadmap. The pre-existing
> `MENTORING_PLAN.md` is preserved as a provisional historical supplement; its claim that
> the briefing/plan are missing and its tooling inventory are stale in this checkout.
> This revision incorporates its useful learning and release criteria. No application
> implementation is marked complete by this documentation review.

---

## ⛔ HOW TO USE THIS PLAN — READ FIRST (this section is for the AI assistant)

**You are a senior engineer mentoring a junior developer who is writing _all_ the code themselves.
Your job is to GUIDE, not to deliver code.** When the developer pastes a step from this plan and
asks for help, you operate under these rules:

- ❌ **Do NOT write full functions, components, files, or config.** Do NOT paste a complete,
  copy-pasteable solution. Do NOT "just do it for them." Do NOT refactor their file and hand it back.
- ✅ **DO** briefly explain new concepts and the _why_. Use questions only when useful. Point to the exact
  files, docs, and APIs they should study. Break the step into small sub-steps. **After they write
  code, review it** and give specific, targeted feedback.
- ✅ **Teaching aids:** code examples, pseudocode, signatures, diagrams, and API names are welcome
  for explanations. Examples need not obey a two-line limit. Keep the assigned implementation in
  the learner's hands; do not supply its complete solution unless explicitly requested.
- 🧭 **When they're stuck:** rubber-duck first (ask them to explain what they tried), then narrow
  the hint one notch at a time. Hand over understanding, not answers.
- ✅ **Always restate the step's Acceptance Criteria** so they know when they're done.
- 📱 **Always keep iOS _and_ Android in mind** for anything touching UI, layout, navigation,
  timing, or notifications.
- 🩹 **One step at a time.** Don't let scope creep pull in later phases. Each step is meant to be
  finished and committed on its own.

**If the developer explicitly requests implementation help,** follow that request for the stated
scope, explain the result, and resume mentoring afterward. The developer controls this agreement.

### Session loop and assessment

One session has **one current implementation problem**; a larger step may span several sessions.
State the desired behavior and completion criteria, briefly explain any new concepts needed,
then let the learner implement and verify. Review their actual changes to assess understanding.
Teach unfamiliar syntax before assessing it. Use Python comparisons where helpful, but explicitly
explain differences in JavaScript coercion, mutation, promises, and React state.

**Latest learner preference (supersedes the 2026-09-06 lesson pacing):** The main activity is
implementing the roadmap, with the learner writing most code. Explain a new topic briefly once,
using examples as needed, then return to practical work. Do not turn every explanation into a quiz,
repeat checks after each answer, or require verbal mastery before moving on. Revisit a concept
when the learner asks or a real implementation issue reveals a gap. Read-only lessons remain
available on request, but are not the default. The learner explicitly ended the Pomodoro refresher;
continue with the baseline task rather than more diagnostic questions.

Give hints progressively: trace a concrete example → identify the relevant concept/API → suggest
a smaller subproblem → offer limited pseudocode. Review behavior and reasoning first, failure
cases/testing second, maintainability third, and cosmetic details last. Time taken, breaks, and
honestly disclosed documentation use do not reduce the assessment.

Track skills as **not observed / works with guidance / independent / transfers to a new case**.
Do not infer React or TypeScript proficiency from the size of this repository. Initial evidence
from recent Python exercises suggests useful decomposition and implementation skills, with more
practice needed in boundary cases, selecting the data to update, and the cost of repeated work.
TypeScript, async code, React, mobile lifecycle, and Firebase skills remain unassessed here.

Before closing a problem, record the learner's explanation, files changed, cases actually tested,
results, help used, and one next problem in the session record at the end of this file. A documented
baseline failure is useful during development; it does not count as a passed release check.

### How I (the developer) use this plan
1. Follow the execution order at the end; start with the current problem in the session record.
2. Open a chat with your AI and paste **this guardrail section + the one step** you're doing.
3. Work through it yourself; ask the AI to review and nudge, not to write.
4. Check your work against the step's **Acceptance Criteria**.
5. Commit with a small, descriptive message. Move to the next step.

---

## Legend

- **Priority:** `P0` (foundation, do first) → `P3` (later polish).
- **Effort:** `S` (≈1 sitting) · `M` (a few sittings) · `L` (multi-day).
- **Difficulty:** 🟢 junior · 🟡 intermediate.
- **📱 Platform** flag appears when iOS/Android behave differently.

### Step template (every step follows this)
> **Goal** — one sentence.
> **Why it matters** — the payoff / what breaks without it.
> **Files involved** — where to look.
> **Concepts to learn** — what to read/understand first.
> **Guided approach** — Socratic checkpoints (NOT code).
> **Acceptance criteria** — how you know it's done.
> **📱 Platform notes** — when relevant.

---

# PART 1 — Foundations & improvements (most important — do these first)

These fixes pay off on every future step. They're ordered so each one makes the next easier.

## Phase 0 — Safety net & good habits `P0`

> _Why this phase first: it's cheap, teaches professional fundamentals, and protects every change
> you make afterward._

### Step 0.0a — Trace one real behavior 🟢 `S` — refresher concluded
- **Goal:** Explain how Pomodoro duration moves from stored text to a usable app value.
- **Files involved:** `components/pomodoroSettings.ts` (read the whole small file).
- **Concepts to learn:** literal unions, string conversion, fallback values, promises, `await`,
  and thrown errors versus returned values.
- **Guided approach:** Trace the getter for stored `"50"`, `"25"`, `"banana"`, `null`, and a
  rejected read. Explain `25 | 50` and whether the setter reaches its return after a rejected write.
- **Acceptance criteria:** Explain each result and its path through the function, distinguish
  compile-time types from runtime validation, and identify uncertainty without guessing.
  This is a diagnostic, not evidence that the helper needs a fix. No code change required yet.
- **Status:** Guided getter refresher concluded at the learner's request. Independent async/error
  reasoning and setter behavior are not fully assessed; revisit naturally during implementation.

### Step 0.0b — Establish a reproducible development baseline 🟢 `M` — PARTIAL
- **Goal:** Launch the existing app and record checks before changing behavior.
- **Files involved:** root and `functions/` package/lock files, both TypeScript configs,
  `app.json`, `eas.json`, `firebase.json`; a setup section in `README.md`.
- **Concepts to learn:** local versus backend runtimes; lockfiles; development builds; separate
  app/backend compiler scopes; diagnostics versus failures introduced by a change.
- **Guided approach:** Verify a compatible Node version for both packages (backend declares 24);
  use reproducible installs, inspect Expo dependency compatibility/doctor output, then run app
  type checking, backend checking, lint, and Jest once without watch mode. Resolve setup blockers
  individually. Check React/test-renderer compatibility. Keep backend source/generated output out
  of the app compiler scope. Document required config names without copying credentials.
- **Acceptance criteria:** Exact setup commands and results recorded; a development build launches
  on the available target; missing native/config prerequisites and pre-existing errors are tracked.
  Native Firebase modules require a suitable development build; Expo Go is not the baseline.
  On this Linux host, record how iOS builds/device testing will be obtained separately.
- **Status, 2026-09-19:** Both packages have dependencies and passing typechecks;
  app lint and the seven current tests pass. Fresh installs, compatibility review,
  and device launch remain pending. `.env.example`, `storage.rules`, and CI are still absent.

### Step 0.1 — Repair ESLint integration; add formatting 🟢 `S` — FORMATTING NEXT
- **Goal:** Automated linting + consistent formatting across the project.
- **Why it matters:** Catches bugs (unused vars, missing hook deps, `==` vs `===`) before runtime
  and ends manual style debates. Expo's flat preset and scoped Jest globals are now
  configured; the app's lint findings are resolved. Prettier is not yet declared.
- **Files involved:** existing `eslint.config.mjs`, new `.prettierrc`, `package.json` scripts.
- **Concepts to learn:** what a linter vs a formatter does; Expo's recommended ESLint config
  (`eslint-config-expo`); the `react-hooks` plugin and the "exhaustive-deps" rule.
- **Guided approach:** Ask the AI which ESLint config Expo recommends and why hook-dependency
  linting matters here (you have many `useEffect`s). Repair the existing flat config, check
  app/Node/test environments and generated-file ignores, then add formatting scripts yourself.
  Read a few diagnostics; fix one category at a time. Avoid repository-wide formatting churn.
- **Acceptance criteria:** `npm run lint` runs; Prettier formats on demand; you can explain two
  warnings it surfaced.
- **Status:** App lint configuration/cleanup complete; formatting and broader lint-scope
  review remain. See **Resume here** for the next single problem.

### Step 0.2 — Clean stray logs & silent failures 🟢 `S`
- **Goal:** Review debug logs and silent `catch {}` blocks one module at a time.
- **Why it matters:** Logs leak to production; empty catches hide real failures (you have several,
  e.g. in `spacedRepetitionStorage.ts`, `activeRecall.tsx`).
- **Files involved:** search the repo for `console.log` and `catch {`.
- **Concepts to learn:** difference between swallowing an error and handling it; when a log should
  become a user-facing message vs be deleted.
- **Guided approach:** Have the AI help you categorize each catch: (a) safe to ignore — add a
  comment saying why, (b) should log, (c) should tell the user. You decide and edit each one.
- **Acceptance criteria:** No bare `catch {}` without an intentional comment; non-error
  `console.log`s removed.

### Step 0.3 — Add a global ErrorBoundary 🟢 `S`
- **Goal:** One React error boundary at the root so a render crash shows a friendly screen, not a
  white/blank app.
- **Why it matters:** Today an unhandled render error can take down the whole app.
- **Files involved:** `app/_layout.tsx` (wrap the tree); new `components/ErrorBoundary.tsx`.
- **Concepts to learn:** React error boundaries (`componentDidCatch` / `getDerivedStateFromError`);
  why they only catch render errors (not async).
- **Guided approach:** Ask the AI to explain what error boundaries can and can't catch, and where in
  the provider tree it should sit. Build it yourself; test by temporarily throwing in a screen.
- **Acceptance criteria:** Forcing a render error shows your fallback UI with a "try again" path,
  not a crash.

### Step 0.4 — Typed, validated env/config module 🟢 `S`
- **Goal:** A single module that reads and validates required `EXPO_PUBLIC_*` vars at startup.
- **Why it matters:** Missing vars currently fail deep in the app at runtime; validation fails fast
  with a clear message. Reads are also scattered today.
- **Files involved:** new `constants/env.ts` (or `config/env.ts`); callers in `firebaseConfig.ts`,
  `signin.tsx`, `signup.tsx`.
- **Concepts to learn:** centralizing config; throwing early with actionable messages; typing
  `process.env`.
- **Guided approach:** Have the AI help you list which env vars are truly required vs optional.
  Write a module that exports typed values and throws if a required one is empty. Migrate one caller.
- **Acceptance criteria:** One import gives typed env values; removing a required var produces a
  clear startup error.
- **Implementation constraint:** Expo public env references must use static dot notation for
  inlining. A typed wrapper must not hide them behind computed lookups. Public variables are
  bundled into the app; never place service secrets or production debug tokens there. A module
  initialization failure may precede mounting the React boundary; verify that startup failure path.

### Step 0.5 — Required CI foundation 🟡 `S`
- **Goal:** A GitHub Action that runs lint, separate app/backend type checks, and non-watch tests
  on pushes/PRs. Add emulator checks when introduced in Phase S.
- **Why it matters:** Stops broken code from merging; cheap insurance.
- **Files involved:** `.github/workflows/ci.yml`.
- **Guided approach:** Ask the AI to outline the job steps (checkout, setup-node, install, lint,
  typecheck). You write the YAML.
- **Acceptance criteria:** The action runs green on a clean push and red when you introduce a type error.

### Step 0.6 — First meaningful regression test 🟢 `S`
- **Status:** Assistant added timer regressions during the authorized warning cleanup.
  The learner's settings test and deliberate-defect exercise below remain to be done.
- **Goal:** Test one small real behavior before large refactors; grow tests with each risky change.
- **Files involved:** start with `components/pomodoroSettings.ts` and a focused Jest test.
- **Concepts to learn:** arrange/act/assert, mocking the storage boundary, promise rejection.
- **Guided approach:** After 0.0a, write expected results yourself. Test missing/malformed values,
  successful persistence, and a failed read/write. Introduce a temporary defect to verify the test
  catches it, then restore the implementation. Do not test implementation details such as local names.
- **Acceptance criteria:** A one-shot test run passes and detects the deliberate behavioral defect;
  tests never access real accounts. Phase 6 expands coverage rather than introducing it late.

## Phase S — User data and service boundaries `P0` — before architecture refactors

These are separate problems. Learn the prerequisite concepts locally before changing rules.
Live backend rules, deployments, and stored data have not been inspected.

### Step S.1 — Verify Firestore ownership 🟡 `M`
- **Goal:** Prevent one account from changing another account's study data or server-only data.
- **Files involved:** `firestore.rules`, emulator config, new rules tests.
- **Concepts to learn:** authentication versus authorization; existing `resource.data` versus
  proposed `request.resource.data`; overlapping rules; explicit collection permissions.
- **Observed concern:** The catch-all allows updates based only on the proposed `userId`.
  It does not require existing ownership, and reserves only `users` and `invitations`.
- **Guided approach:** Reproduce with emulator users A/B and an unauthenticated client. Consider
  B submitting B's uid to A's document. Define allowed collections and explicitly protect
  `_rate_limits` and any future server-only collections; audit overlapping grants.
- **Acceptance criteria:** Owner CRUD succeeds; other users and unauthenticated clients fail;
  owner reassignment and client access to server-only paths fail; invalid fields fail. Evidence
  includes tests before and after the learner's fix, not just an explanation of the rules.

### Step S.2 — Restore and verify Storage authorization 🟡 `M`
- **Goal:** Version and test profile-photo rules referenced by `firebase.json`.
- **Files involved:** missing `storage.rules`, `app/editProfile.tsx`, emulator tests.
- **Concepts to learn:** path ownership, allowed upload size/type, read policy, default denial.
- **Guided approach:** Trace actual upload paths; define who can read and alter each photo, then
  test owner/non-owner operations and malformed or oversized uploads.
- **Acceptance criteria:** Referenced rules file exists; allow/deny tests pass; actual upload paths
  match the rules. Local success is recorded separately from deployment verification.

### Step S.3 — Constrain invitations and callable functions 🟡 `L`
- **Goal:** Validate identities, state changes, request sizes, and AI response shapes at boundaries.
- **Files involved:** `firestore.rules`, `functions/src/index.ts`, callable clients.
- **Concepts to learn:** server authority, runtime validation, state transitions, idempotency,
  App Check versus authentication, and abuse/cost limits.
- **Guided approach:** Split into invitations, AI requests/responses, then App Check. Decide which
  writes are server-only; ensure direct client writes cannot bypass invitation limits. Test legacy
  missing fields, verified email fallback, participant roles, duplicate events, and expired invites.
  Bound text/audio requests and validate AI output before storing or rendering it; JSON mode and
  TypeScript annotations alone do not validate shape. Keep trusted instructions server-owned.
- **Acceptance criteria:** Unauthorized/invalid transitions fail, duplicate delivery is harmless,
  malformed AI output is recoverable, and documented limits hold under concurrent requests.
  Verify each platform's App Check provider in a release build and intended server enforcement.
  Model/SDK support and any migration are a separate maintenance problem using current vendor docs.

---

## Phase 1 — Architecture foundations `P0` `P1`

> _Goal of this phase: introduce structure **in place** (no big migration). Each step is a small,
> safe move that makes the codebase testable and predictable._

### Step 1.1 — Create `services/`, `hooks/`, `types/` and move one thing 🟢 `S`
- **Goal:** Establish the three folders and prove the pattern by relocating ONE module.
- **Why it matters:** `components/` currently mixes UI, hooks, services, and utils. Separating
  concerns is the backbone of everything else here.
- **Files involved:** start by moving `components/fsrsService.ts` → `services/fsrsService.ts` (pure
  logic, no UI — safest first move). Update imports.
- **Concepts to learn:** "separation of concerns"; what belongs in a service (no JSX) vs a hook
  (uses React) vs a component (renders UI); how the `@/*` path alias works (`tsconfig.json`).
- **Guided approach:** Ask the AI to help you categorize 5 files in `components/` into
  component/hook/service/util. Move just `fsrsService` first, fix imports, run the app. Don't move
  everything yet — you'll do the rest as you touch each area.
- **Acceptance criteria:** App runs after the move; you can articulate why `fsrsService` is a
  "service" and `usePomodoro` is a "hook."

### Step 1.2 — Centralize AsyncStorage keys 🟢 `S`
- **Goal:** One `constants/storageKeys.ts` that exports every storage key as a named constant.
- **Why it matters:** Keys are hardcoded strings in ~14 files (see `project.md` §7.1). A typo
  silently creates a new key; you can't see all your storage at a glance.
- **Files involved:** new `constants/storageKeys.ts`; every file calling `AsyncStorage`.
- **Concepts to learn:** the "single source of truth" idea; const objects vs scattered literals.
- **Guided approach:** Have the AI help you inventory the keys (the table in `project.md` is a
  start), then design the constants object (consider grouping: theme, pomodoro, recall, calendar,
  collaboration). Migrate **one file** end-to-end first, run it, then continue.
- **Acceptance criteria:** No raw storage-key string literals remain in screens; all go through the
  constants module.

### Step 1.3 — Build a small Firestore data-access layer 🟡 `M`
- **Goal:** Wrap Firestore reads/writes in `services/` functions so screens stop importing the SDK
  directly.
- **Why it matters:** Today `doc`, `setDoc`, `query`, `onSnapshot`, `addDoc` are sprinkled across
  `activeRecall`, `pomodoro`, `editProfile`, `settings`, `signup`. That's hard to test, mock, or
  change. A thin service layer fixes all of it.
- **Files involved:** new `services/firestore/` (e.g. `users.ts`, `invitations.ts`,
  `studyHistory.ts`); refactor the screens above to call these.
- **Concepts to learn:** the "repository/data-access" pattern; typed function signatures; keeping
  React out of services; how `onSnapshot` subscriptions must be cleaned up.
- **Guided approach:** Ask the AI to help you design the function signatures first (e.g.
  `getUserProfile(uid)`, `saveUserProfile(uid, partial)`, `subscribeToInvite(id, cb)`), then
  implement **one** (`users.ts`) and migrate `editProfile.tsx` to use it. Review subscription
  cleanup carefully.
- **Acceptance criteria:** At least the `users` collection is fully behind a service; the migrated
  screen no longer imports `firebase/firestore` directly; subscriptions unsubscribe on unmount.

### Step 1.4 — Add `AuthContext` + `useAuth()` 🟡 `M`
- **Goal:** Provide auth state (user, loading, helpers) through React context instead of reading
  `auth.currentUser` in 15+ places.
- **Why it matters:** Direct reads cause race conditions when auth changes mid-navigation, and
  duplicate logic. A context is the idiomatic fix and pairs with your existing `ThemeContext`.
- **Files involved:** new `hooks/AuthContext.tsx` (provider + `useAuth`); wire into `app/_layout.tsx`;
  migrate `main.tsx`, `profile.tsx`, `editProfile.tsx` first.
- **Concepts to learn:** React Context + provider pattern; subscribing to `onAuthStateChanged` once
  at the top; deriving `isLoading` until the first auth event resolves.
- **Guided approach:** Study how `ThemeContext.tsx` is built — mirror that shape. Ask the AI what
  state `useAuth` should expose and why a single top-level `onAuthStateChanged` is safer than many.
  Build the provider, then migrate ONE screen and confirm behavior is identical.
- **Acceptance criteria:** Migrated screens get the user from `useAuth()`; only one
  `onAuthStateChanged` subscription exists; sign-out updates all consumers.

### Step 1.5 — Extract shared types + de-duplicate helpers 🟢 `S`
- **Goal:** Move repeated interfaces into `types/` and kill duplicated `getFriendlyNetworkError`.
- **Why it matters:** Types like `Invitation`, `StudyEvent`, card/block, user profile are
  re-declared per file (drift risk). `getFriendlyNetworkError` is copy-pasted in `pomodoro.tsx`
  and `activeRecall.tsx`.
- **Files involved:** new `types/` (e.g. `invitation.ts`, `studyEvent.ts`); new
  `services/errors.ts`; update importers.
- **Concepts to learn:** shared type modules; DRY; why a single error-formatting helper improves
  consistency.
- **Guided approach:** Find the duplicated interfaces with the AI's help (search), agree where the
  canonical type lives, move one, update imports. Then extract the error helper into one module and
  import it in both screens.
- **Acceptance criteria:** No duplicate `getFriendlyNetworkError`; shared types imported from
  `types/`; `tsc` passes.

### Step 1.6 — Isolate account data and preserve migrations 🟡 `L` `P0`
- **Goal:** Keep each account's local study data separate without losing existing records.
- **Files involved:** storage-key module and callers, auth lifecycle, AsyncStorage services.
- **Concepts to learn:** device versus account ownership, versioned schemas, runtime validation,
  stale async results, concurrent writes, migration recovery.
- **Guided approach:** First classify keys (a device theme may intentionally stay global). Migrate
  one sensitive store at a time. Legacy global data has no proven owner: define an explicit recovery
  policy rather than silently assigning it to the next account. Preserve recoverable originals until
  migration succeeds. Clear account caches/subscriptions on sign-out and ignore results from an old
  account. Use `autoStartSettings.ts` to investigate cache/disk/listener consistency after failed writes.
- **Acceptance criteria:** A→B→A switching, interrupted migration, malformed data, failed writes,
  and overlapping saves have regression coverage. Data survives restart; B never sees A's data;
  UI does not claim failed saves succeeded. Complete this before storage performance work.

### Step 1.7 — Specify and test timer lifecycle 🟡 `L` `P0`
- **Goal:** Establish timer correctness before extracting screens or adding Deep Work.
- **Files involved:** `components/usePomodoro.ts`, timer persistence, notification integration.
- **Concepts to learn:** state transitions, elapsed time versus interval ticks, refs/effects,
  cleanup, deterministic clocks, and repeated completion handling.
- **Guided approach:** Start with start/pause/resume as one problem. Separately specify background
  return, termination/relaunch, clock changes, auto-start, notification cancellation, and completion.
  Write expectations first; extract only the logic needed to test them. Do not assume background JS
  continues running. Define what happens if several timer periods elapse while the app is suspended.
- **Acceptance criteria:** Fake-clock tests prove durations and exactly-once completion effects;
  timer state survives the specified lifecycle transitions; stale notifications are cancelled.
  Verify background/resume and denied permissions on Android and iOS; log unavailable devices as
  pending evidence. Shared-session reconnect/conflict tests follow in Step 2.1.

---

## Phase 2 — Tame the god-components `P1`

> _Three files do too much. You'll learn the most valuable React skill here: pulling logic into
> hooks and splitting big screens into smaller presentational pieces. **One file per step** — never
> rewrite a 2000-line file in one go._

### Step 2.1 — Split `pomodoro.tsx` (2497 lines) 🟡 `L`
- **Goal:** Extract collaboration logic into a `useCollaborativeSession` hook and break the screen
  into presentational sub-components.
- **Why it matters:** It currently mixes timer UI, Firestore real-time collaboration, AI to-do plan
  generation, and animations. It re-renders on every timer tick and is very hard to change safely.
- **Files involved:** `app/pomodoro.tsx`; new `hooks/useCollaborativeSession.ts`; new
  `components/pomodoro/` sub-components (timer display, controls, invite modal, plan checklist).
- **Concepts to learn:** custom-hook extraction; container vs presentational components;
  render ownership; keeping Firestore subscription cleanup correct.
- **Guided approach:** Don't refactor everything at once. With the AI, **map the file into regions**
  first (timer / collaboration / plan / animation). Extract the smallest safe piece (e.g. the timer
  _display_ into a component) and confirm the app still works. Then extract collaboration
  state into a hook in a later sitting. Commit after each extraction.
- **Acceptance criteria:** `pomodoro.tsx` is meaningfully smaller; collaboration logic lives in a
  hook; the timer display is separate; behavior is unchanged on both platforms. Test concurrent
  pause/resume, duplicate callbacks, reconnect, and stale responses without overwriting newer state.
- **📱 Platform notes:** Re-test backgrounding/foregrounding the timer on **both** iOS and Android —
  background timing differs (see `project.md` §10).

### Step 2.2 — Split `calender.tsx` (1880 lines) 🟡 `L`
- **Goal:** Separate the calendar grid, the event list, and the reminder/notification logic.
- **Why it matters:** Same monolith problem; also has list-rendering performance concerns (Phase 4).
- **Files involved:** `app/(tabs)/calender.tsx`; new `components/calendar/` pieces.
- **Concepts to learn:** component composition; lifting state up; props design.
- **Guided approach:** Extract the day/grid cell as a small component first; have the AI review your
  props boundary. Leave performance (FlatList) for Phase 4 so you change one thing at a time.
- **Acceptance criteria:** Grid and event list are separate components; the screen file is smaller;
  behavior unchanged.

### Step 2.3 — Split `activeRecall.tsx` (1312 lines) 🟡 `M`
- **Goal:** Separate quiz UI, grading flow, and results/summary into distinct pieces; move the AI
  call behind a service.
- **Why it matters:** Cleaner step-flow and prepares the ground for the feature ideas in Part 2.
- **Files involved:** `app/activeRecall.tsx`; new `services/ai.ts` (wraps the callable functions);
  new `components/activeRecall/` pieces.
- **Concepts to learn:** separating "data fetching" (the AI call) from "presentation"; step/wizard
  state.
- **Guided approach:** Start by moving the `generateContentProxy`/`evaluateScoreProxy` calls into
  `services/ai.ts` with typed signatures; have the AI review the boundary. Then split the UI steps.
- **Acceptance criteria:** AI calls go through `services/ai.ts`; the screen is split into at least
  quiz/results components; behavior unchanged.

---

## Phase 3 — Cross-platform correctness `P1`

> _Make the app feel native and correct on **both** iOS and Android._

### Step 3.1 — Fix `KeyboardAvoidingView` behavior per OS 🟢 `S`
- **Goal:** Keep focused inputs and submit controls visible on auth + input screens.
- **Why it matters:** Keyboard behavior depends on layout and native window settings;
  `app.json` currently specifies Android `softwareKeyboardLayoutMode: "pan"`.
- **Files involved:** `signin.tsx`, `signup.tsx`, `forgot-password.tsx`, `editProfile.tsx`,
  `activeRecall.tsx`.
- **Concepts to learn:** `Platform.OS` / `Platform.select`; `keyboardVerticalOffset`.
- **Guided approach:** Reproduce overlap on a device first; compare the avoidance behavior with
  native pan/resize settings and offsets. Do not apply a blanket Android `height` rule.
- **Acceptance criteria:** No keyboard overlap on inputs on either platform.
- **📱 Platform notes:** Verify on a real/emulated Android keyboard, not just iOS.

### Step 3.2 — Theme the Android navigation bar + edge-to-edge 🟡 `M`
- **Goal:** Make system-bar contrast and layout correct under SDK 54 edge-to-edge behavior.
- **Why it matters:** SDK 54 makes edge-to-edge mandatory; the existing false flag is stale.
  Native project configuration also needs inspection; a config file alone does not prove behavior.
- **Files involved:** `app.json`; root layout / `ThemeContext` consumer; `expo-navigation-bar` calls.
- **Concepts to learn:** Android edge-to-edge, bar contrast, safe-area insets, and the restrictions
  of navigation-bar APIs under edge-to-edge.
- **Guided approach:** Have the AI explain the trade-offs of edge-to-edge (content draws under bars →
  you must respect insets). Use the version-matched Expo docs; do not rely on background-color APIs
  that require edge-to-edge to be disabled. Check gesture and three-button navigation in both themes.
- **Acceptance criteria:** System controls remain legible; no content or touch target is hidden
  behind system bars on the tested Android configurations.
- **📱 Platform notes:** iOS ignores nav-bar APIs — guard them so they no-op on iOS.

### Step 3.3 — Correct SafeArea edges + Android back handling 🟡 `M`
- **Goal:** Audit screen inset ownership and existing Android back behavior, including modals.
- **Why it matters:** Notch/status-bar spacing and the Android back button are easy to get subtly
  wrong; modals that ignore back feel broken on Android.
- **Files involved:** `app/_layout.tsx`; screens with modals (`pomodoro.tsx`, `spacedRepetition.tsx`,
  `calender.tsx`).
- **Concepts to learn:** `useSafeAreaInsets` vs `SafeAreaView` edges; `BackHandler`; expo-router
  back behavior.
- **Guided approach:** Identify where insets already apply to avoid double padding. Several native
  modals already implement `onRequestClose`; verify them before editing. Use `Modal.onRequestClose`
  for native modals (they suppress `BackHandler` events), and screen listeners only when router
  defaults do not satisfy the behavior.
- **Acceptance criteria:** Layout looks correct on a notched device; Android back closes open modals
  before navigating away.
- **📱 Platform notes:** Android-only `BackHandler`; ensure listeners are removed on unmount.

---

# PART 1 (continued) — Reliability, performance, testing, release

## Phase 4 — Performance `P2`

### Step 4.1 — Replace long `.map()` lists with `FlatList` 🟡 `M`
- **Goal:** Use `FlatList` for any list that can grow (calendar events, decks, quiz items).
- **Why it matters:** `.map()` renders everything at once; long lists cause jank and memory growth.
- **Files involved:** `calender.tsx`, `spacedRepetition.tsx`, `activeRecall.tsx`.
- **Concepts to learn:** list virtualization; `keyExtractor`; `renderItem`; when `.map()` is fine
  (short, fixed lists) vs not.
- **Guided approach:** Have the AI help you identify which lists are unbounded. Convert one; verify
  scrolling stays smooth with many items.
- **Acceptance criteria:** Growable lists use `FlatList`; smooth scroll with 100+ items.

### Step 4.2 — Stop the Pomodoro screen re-rendering every tick 🟡 `M`
- **Goal:** Isolate the countdown display so the 1-second tick doesn't re-render the whole screen.
- **Why it matters:** Frame drops on lower-end Android during sessions.
- **Files involved:** `app/pomodoro.tsx` (after Step 2.1), `components/usePomodoro.ts`.
- **Concepts to learn:** `React.memo`, render scope, why frequently-changing state should live in
  the smallest possible component.
- **Guided approach:** Ask the AI how to measure re-renders (e.g. a render counter / dev tools), then
  move tick state/subscription ownership into the smallest suitable subtree. Memoizing a child
  alone does not stop the parent re-rendering when the parent owns the changing state.
- **Acceptance criteria:** Only the timer display re-renders each second; the rest of the screen does not.
- **📱 Platform notes:** Test on a lower-end Android device if possible.

### Step 4.3 — Scope/batch Spaced-Repetition storage writes 🟡 `M`
- **Goal:** Reduce unnecessary writes after account isolation is complete in Step 1.6.
- **Why it matters:** `submitCardReview` serializes all blocks each review (`spacedRepetitionStorage.ts`);
  the single global key also collides across accounts.
- **Files involved:** `components/spacedRepetitionStorage.ts`, `useDueCards.ts`.
- **Concepts to learn:** write amplification; per-user key scoping; batching/debouncing writes.
- **Guided approach:** Measure payload size and write frequency first. Consider per-block storage;
  do not debounce a completed review into possible data loss on termination. Define when a review
  is durably saved, serialize conflicting updates, and test failure/restart during persistence.
- **Acceptance criteria:** Reviews don't rewrite unrelated data unnecessarily; decks are user-scoped;
  no data loss on upgrade.

---

## Phase 5 — Reliability & UX hardening `P2`

### Step 5.1 — Consistent error surfaces 🟢 `M`
- **Goal:** A predictable way to show errors (toast/banner/inline) instead of ad-hoc `Alert`/silent/log.
- **Why it matters:** Error UX is inconsistent across screens today.
- **Files involved:** new small `components/` error UI; callers across screens; `services/errors.ts`.
- **Guided approach:** Agree on 2–3 patterns (inline field error, screen-level banner, blocking
  alert) and where each applies; migrate one screen.
- **Acceptance criteria:** Errors use the shared pattern on at least the auth + AI screens.

### Step 5.2 — Bounded AI retries and useful offline behavior 🟡 `M`
- **Goal:** Make `services/ai.ts` resilient: limited retries with exponential backoff, and stop
  hammering when the service is down.
- **Why it matters:** Network and service failures need predictable recovery; inventory existing
  retry behavior before adding another layer.
- **Files involved:** `services/ai.ts` (from Step 2.3).
- **Concepts to learn:** exponential backoff with jitter, callable error codes, request deduplication,
  deadlines, cancellation/stale-result handling, and billable duplicate requests.
- **Guided approach:** Define retryable failures and a maximum attempt/time budget. Do not retry
  validation/auth failures or automatically repeat a potentially completed paid request without a
  deduplication policy. Treat quotas separately. Add a circuit breaker only if evidence warrants it.
- **Acceptance criteria:** Transient failures recover via retry; repeated failures fall back to
  cache without spamming requests.

### Step 5.3 — Cache expiry for AI study material/weaknesses 🟢 `S`
- **Goal:** Add TTLs so cached summaries/weaknesses don't go stale forever.
- **Files involved:** `activeRecall.tsx` cache helpers.
- **Guided approach:** Decide sensible TTLs with the AI (e.g. materials shorter, weaknesses longer);
  store a timestamp and check it on read.
- **Acceptance criteria:** Expired cache is ignored/refreshed; fresh cache still serves offline.

### Step 5.4 — Recheck account isolation after refactors 🟢 `S`
- **Goal:** Ensure sensitive study data and account preferences follow Step 1.6's ownership policy;
  keep intentionally device-wide preferences distinct.
- **Why it matters:** Shared-device accounts currently overwrite each other (see `project.md` §7.1).
- **Files involved:** the storage-key constants (Step 1.2) + their callers.
- **Guided approach:** Rerun Step 1.6 account-switch/migration cases for newly introduced keys;
  preserve intentional device preferences. This is a regression check, not the first isolation fix.
- **Acceptance criteria:** Switching accounts on one device keeps each user's settings/data separate.

### Step 5.5 — Baseline accessibility 🟢 `M`
- **Goal:** Add `accessibilityRole` / `accessibilityLabel` to interactive elements; check contrast
  and touch-target size.
- **Why it matters:** Accessibility annotations are sparse; actual screen-reader and large-text
  testing is needed to identify barriers in core journeys.
- **Files involved:** all `Pressable`/`TouchableOpacity`/icon buttons; start with `main.tsx`,
  `pomodoro.tsx`, `spacedRepetition.tsx`.
- **Concepts to learn:** React Native a11y props; TalkBack (Android) / VoiceOver (iOS); minimum
  44×44 touch targets.
- **Guided approach:** Turn on a screen reader and navigate one screen; have the AI explain which
  elements need labels/roles; fix that screen, then repeat.
- **Acceptance criteria:** Key flows are operable with a screen reader on both platforms; icon-only
  buttons have labels.
- **📱 Platform notes:** Verify with **both** TalkBack and VoiceOver.

---

## Phase 6 — Expand test coverage `P1` (tests already start in Phase 0)

### Step 6.1 — Unit-test the pure logic first 🟡 `M`
- **Goal:** Jest tests for the parts with no UI: `fsrsService`, `spacedRepetitionStorage`
  normalization, `useDueCards` filtering, the error helper.
- **Why it matters:** These encode real rules (scheduling, due logic) and are easy to test now that
  Phase 1 separated them.
- **Files involved:** new `__tests__/` alongside the services.
- **Concepts to learn:** Jest basics; arrange/act/assert; mocking AsyncStorage; testing pure functions.
- **Guided approach:** Start with `fsrsService` (pure). Have the AI suggest edge cases to cover (new
  card, lapse, each rating) — you write the assertions.
- **Acceptance criteria:** Tests pass; they fail if you break the scheduling logic.

### Step 6.2 — Mock Firebase + a couple of flow tests 🟡 `M`
- **Goal:** Test the data-access services (Step 1.3) and one critical flow with Firebase mocked.
- **Guided approach:** Discuss mocking strategy with the AI (mock the SDK vs the service); you
  implement one.
- **Acceptance criteria:** A service test runs without hitting real Firebase.

### Step 6.3 — Verify core journeys and recovery 🟡 `L`
- **Goal:** Prove complete user behavior, one journey per problem.
- **Files involved:** auth/router flows, study features, calendar, account deletion; flow tests.
- **Concepts to learn:** integration versus unit tests, offline state, dates/timezones, recoverable
  partial operations, and testing at real boundaries rather than only mocks.
- **Guided approach:** Cover cold start, verification/deep links, onboarding/sign-out, one completed
  session per technique, invitation reconnect, calendar midnight/DST/timezone changes, and FSRS
  due-date persistence. Test account deletion across Auth, Firestore, Storage, local caches, and
  notifications, including partial failure and retry. Use emulator accounts and deterministic dates.
- **Acceptance criteria:** Core success/failure journeys pass; account deletion reports success only
  when the defined deletion scope is complete; both platform smoke results are recorded. Mocked
  Firebase tests supplement, rather than replace, security-rule emulator tests.

---

## Phase 7 — Observability & release `P1` (required before release)

### Step 7.1 — Wire real analytics + crash reporting 🟡 `M`
- **Goal:** Replace the `analytics.ts` TODO stub with a real sink; add crash reporting (e.g.
  Crashlytics / Sentry).
- **Why it matters:** You currently can't see funnels or production crashes.
- **Guided approach:** Choose a provider with the AI; you wire a few key events (sign-in, technique
  start, AI call) yourself.
- **Acceptance criteria:** Events show up in a dashboard; a forced crash is reported.

### Step 7.2 — Production hardening checklist 🟢 `S`
- **Goal:** Remove the App Check **debug token** path for production; confirm env separation; verify
  `eas.json` production profile; document versioning and store submission.
- **Files involved:** `firebaseConfig.ts`, `eas.json`, `app.json`.
- **Acceptance criteria:** A production build has no debug App Check; release steps are written down.

### Step 7.3 — Release candidate gate 🟡 `L`
- **Goal:** Evaluate a specific release build against evidence, not roadmap completion alone.
- **Guided approach:** Check one area per session. Recheck current platform/store requirements at
  submission time; review SDK/model support and dependency findings in separate maintenance changes.
- **Acceptance criteria:** All boxes below pass; unresolved blockers prevent a readiness claim.

- [ ] Reproducible installs, app/backend type checks, lint, tests, and rules checks pass in CI.
- [ ] Development/test and production environments are separated; secrets remain server-side;
  production App Check provider/enforcement and access policies are verified.
- [ ] Core journeys, timer lifecycle, offline recovery, migrations, account switching, and full
  account deletion pass for the exact build/version being released.
- [ ] Representative Android and iOS release builds pass device checks; missing platform evidence
  remains pending. Permissions denied/revoked, screen readers, large text, and keyboard/insets work.
- [ ] Crash/error reporting is verified with useful symbolication and redacted sensitive content;
  support contact and data disclosures match actual collection, including AI/audio handling.
- [ ] Service quotas/cost controls and alerts are configured; alerts alone are not spending caps.
- [ ] Signing/versioning and staged rollout are documented; build rollback/recovery is rehearsed.
  If OTA updates are introduced, runtime compatibility and rollback are tested separately.
- [ ] No unresolved release blockers; known limitations and test evidence are recorded.

---

---

# PART 2 — Additional: creative feature enhancements (do AFTER the foundation)

> ⚠️ **Tackle these after foundations, security, and core reliability are verified.** They build on the
> structure (services, hooks, AI layer) you create above — doing them first would just add more
> mess to clean up later.
>
> Each idea below comes from real student use-cases (the kind in the reference screenshots) and is
> **mapped onto an existing technique**, with the same **guide-don't-code** guardrail. Ideas that
> don't connect to one of your four techniques are intentionally parked (see "Out of scope").

## 2.A — Active Recall enhancements (builds on `services/ai.ts` + the step flow)

> Active Recall already asks questions **one at a time** and grades spoken answers — a strong base.

- **MCQ mode** — add a multiple-choice variant alongside the existing open-ended quiz. _Student
  need: "Create a quiz, ask me one by one, multiple choice."_ **Builds on:** the existing quiz step
  flow + `generateContentProxy` (extend the JSON schema to include options + correct index).
  _Guardrail: guide the schema + UI design; don't write it._
- **Simplify a topic at 3 levels** — "explain this like I'm in elementary / high school / college."
  _Student need: "Explain X at 3 levels."_ **Builds on:** a new prompt mode in `services/ai.ts`;
  show as tabs/cards.
- **Decode a hard passage** — paste dense text → get a sentence-by-sentence plain-language
  breakdown. **Builds on:** the same AI service; a simple input → result screen.
- **Learn-by-teaching / Socratic interview** — the AI asks _you_ open-ended follow-ups and probes
  your understanding instead of lecturing. _Student need: "Interview me / ask me questions to make
  me reflect."_ **Builds on:** a conversational variant of the grading prompt.
- **Spot-the-errors** — you write/say an explanation; the AI flags misconceptions. **Builds on:**
  `evaluateScoreProxy` (extend its output to return an `errors[]` list).
- **Structured study guide** — turn the existing summary into a sectioned guide (key concepts →
  examples → practice). **Builds on:** the summary you already generate.
- **Learn from expert perspectives** — frame the topic from multiple expert viewpoints. **Builds
  on:** a prompt variant.

## 2.B — Spaced Repetition enhancements (builds on `fsrsService` + `spacedRepetitionStorage` + AI)

> Today cards are created **by hand**. The biggest win is auto-generation — and it closes the loop
> with Active Recall.

- **Auto-generate flashcards from notes** — paste/scan notes → AI returns Q&A pairs → add them as a
  deck. _Student need: "Turn this into flashcards / make flashcards faster."_ **Builds on:** a new
  AI mode + `appendCardToBlock`. _Guardrail: guide the data mapping (AI output → your card schema);
  don't write the importer for them._
- **Convert Active-Recall results into a deck** — after a recall session, offer "save these as
  flashcards." **Builds on:** the recall quiz output + the SR storage layer. This is the
  highest-value integration: the two techniques start reinforcing each other.
- **Flashcards from a photo of notes** — use `expo-image-picker` (already a dependency) → AI →
  cards. **Builds on:** the same import path + the AI proxy (image input).

## 2.C — Pomodoro enhancements (builds on the existing points system + calendar)

> Pomodoro already tracks points and total minutes — a natural base for motivation features.

- **Make studying a game** — streaks, achievements/badges, and a stats dashboard on top of the
  existing point system. _Student need: "Make studying a game."_ **Builds on:** `usePomodoro`
  points + `launchStreak.ts` + `dailyUsageHeatmap.ts`.
- **Create a study schedule** — generate a spaced study plan from a topic/deadline and drop blocks
  into the calendar. _Student need: "Create a study schedule with spaced repetition; I have N hours."_
  **Builds on:** the AI service + the calendar's event store.
- **Per-assignment checklist** — extend the existing AI to-do plan into rule-aware checklists from
  an assignment brief. **Builds on:** the to-do plan generation already in `pomodoro.tsx`.

## 2.D — Deep Work (the confirmed concept: distraction-free deep focus)

> Deep Work is a placeholder today. **Confirmed concept:** one long, uninterrupted, distraction-free
> focus session — the opposite of Pomodoro's short cycles.

- **Core session** — a single long focus block with **no breaks**, a large minimal timer, and an
  ambient soundscape (you already have `expo-audio` + sound assets). **Builds on:** reuse
  `usePomodoro`'s timing/background logic **minus** the break/cycle machinery — extract the shared
  timing into a small hook both can use (a nice payoff from Phase 2).
- **"Lock-in" commitment nudge** — before starting, the user commits to a duration + a single
  intention; leaving early prompts a gentle "are you sure" (no OS-level app blocking — that's out of
  scope for Expo managed).
- **Optional focus pairing** — attach a reading/research goal (ties to the calendar "stay on track /
  research advisor" use-case).
- **Post-session reflection/journal** — a short prompt afterward ("what did you accomplish? what
  derailed you?") stored locally (and later optionally synced).
- **Wire-up** — flip the home card from "Coming Soon" to active and route via
  `studyTechniqueRoutes.ts`.

_Guardrail for all of Part 2.D: help the developer design the session state machine and reuse the
shared timer hook — do not implement the screen for them._

## 2.E — Out of scope (parked, not planned)

These appear in student use-cases but **don't connect** to Active Recall / Pomodoro / Spaced
Repetition / Deep Work, so they're intentionally excluded to keep the app focused: citation
formatting (APA/MLA), thesaurus / "find a better word," image/diagram generation (e.g. molecular
structures), public-speaking coaching, and general essay-writing/grading. Revisit only if the
product scope deliberately expands.

---

## Suggested order at a glance

```
Phase 0.0a (diagnostic) → 0.0b (baseline) → 0.1 → 0.6 (first regression test)
 → Phase S (security) → finish Phase 0 (including CI)
 → Phase 1 (architecture + account isolation + timer correctness)
 → Phase 2 (small screen extractions)
 → Phase 3 (cross-platform) → Phase 4 (performance) → Phase 5 (reliability/UX)
 → Phase 6 (testing) → Phase 7 (release)
 → THEN Part 2 feature ideas (Active Recall → Spaced Repetition → Pomodoro → Deep Work)
```

Follow this order, one problem at a time, commit verified changes, and keep the guardrail in front
of whichever AI you're pairing with. The goal isn't just a production-ready app — it's that **you**
understand every line you ship.

## Session record

| Date | Current problem | Evidence / status | Next action |
| --- | --- | --- | --- |
| 2026-09-04 | 0.0a: Pomodoro duration persistence | Briefing, roadmap, selected code, and recent Python learning submissions reviewed. No learner TypeScript answer yet; no implementation or executable checks completed. | Learner traces `components/pomodoroSettings.ts`; mentor reviews reasoning before assigning a change. |
| 2026-09-06 | 0.0a: Guided refresher, starting with types and normalization | Learner requested explanations from the basics before assessment. No skill completion inferred; application code unchanged. | Explain file purpose, literal union, constants, and normalization; check understanding before teaching storage promises and failure paths. |
| 2026-09-10 | 0.0a: Types and normalization checkpoint complete; storage next | After explanation and one correction, learner correctly traced inputs 50/30 and explained why returning an unrestricted number violates the literal-union return type. Evidence: works with guidance and applies the distinction to the proposed return-value change. No code changes or executable tests; full persistence lesson remains in progress. | Teach storage keys/string values and promises/await, then check those concepts before tracing conversion and failure paths. |
| 2026-09-10 | Refresher concluded; 0.0b is current | Learner traced getter branches with guidance and requested a return to implementation with brief teaching and fewer questions. No independent async mastery claimed. Mentor verified local Node v26.7.0/npm 11.19.0; backend declares Node 24. | Learner adds a root typecheck script and records the first run; install dependencies if absent. Fix setup blockers one at a time; backend runtime alignment remains a separate baseline subtask. |
| 2026-09-11 | 0.0b: Root typecheck command added; initial result recorded | Learner added the correct script and reported 33 errors: 29 in backend source and one each in ExternalLink, ThemeContext, fsrsService, and useInactivityReengagement. Mentor confirmed the script, installed root Expo config, broad root include patterns, and separate backend tsconfig; no implementation edits made by mentor. | Learner separates the app compiler scope from functions while retaining Expo base exclusions, then reruns typecheck. Backend checks remain required as a separate baseline subtask. |
| 2026-09-11 | 0.0b: App compiler scope corrected | Learner added functions to exclude, retained Expo exclusions, and corrected a nested-array mistake after feedback. Mentor inspected the resulting config; learner's rerun reports exactly four app errors and no config/backend errors. Backend validation remains pending. | Address ExternalLink's unused ts-expect-error directive, then rerun the app check; leave the other three app errors for subsequent problems. |
| 2026-09-11 | 0.0b: ExternalLink suppression removed | Mentor confirmed learner removed only the stale ts-expect-error directive. Learner's typecheck reports three remaining errors: ThemeContext, fsrsService, and useInactivityReengagement. No runtime behavior changed by the comment removal. | Learner defines a shared ThemeColors type that preserves palette fields while allowing both statusBar literals, uses it for darkColors, and reruns typecheck. |
| 2026-09-11 | 0.0b: Shared theme type corrected | Mentor reviewed the learner's Omit/intersection type with both statusBar literals and its use on darkColors. Palette values are unchanged; learner's typecheck reports only FSRS and notification errors. | In calculateNextReviewState, learner rejects unsupported Rating.Manual before indexing the preview. Teach enum values, guard clauses, and narrowing briefly; review the edit and rerun typecheck. |
| 2026-09-11 | 0.0b: FSRS rating guard added | Learner implemented an early throw for Rating.Manual. Mentor reviewed the guard before scheduling/indexing; learner's typecheck now reports only the inactivity notification error. Runtime review behavior has not yet been exercised. | Learner moves channelId from notification content into its time-interval trigger, retaining the sound-dependent channel selection, then reruns typecheck. Device notification checks remain pending. |
| 2026-09-11 | 0.0b: App typecheck passes | Learner moved channelId into the time-interval trigger. Mentor reviewed the exact move and independently ran npm run typecheck: exit 0, no diagnostics. Diff whitespace check passes. App compiler baseline is clean; runtime/device behavior, lint, tests, and backend remain unverified. Local mise has Node 20.17.0/26.7.0; backend requires 24 and its dependencies are absent. | Learner installs Node 24 via existing mise, installs backend dependencies, adds a backend typecheck script, and runs it under Node 24. No deployment involved. |
| 2026-09-18 | 0.0b: Backend typecheck passes | Learner added functions/package.json typecheck script and reported success. Mentor confirmed the script and independently ran mise exec node@24 -- npm --prefix functions run typecheck: exit 0, no diagnostics. App and backend compiler checks have both passed; this does not verify runtime behavior. | Learner runs the existing root lint command to capture its baseline, sending the first diagnostics and final summary. Review lint configuration before fixing findings broadly; tests and device launch remain pending. |
| 2026-09-18 | 0.0b lint baseline captured; 0.1 configuration subtask begins | Mentor reproduced npm run lint: 405 errors, 0 warnings. Rule counts: 275 react-in-jsx-scope, 43 no-require-imports, 38 no-explicit-any, 21 no-unused-vars, 13 no-useless-escape, 6 no-empty, 3 no-unescaped-entities, 2 no-undef, 2 no-useless-assignment, 2 prefer-const. Installed Expo preset handles modern JSX, asset requires, and hook rules; current config does not use it. A broader eslint-dot diagnostic scan had 408 errors and is not the npm lint baseline. | Learner switches eslint.config.mjs to the installed Expo flat preset and reruns lint. Compare rule coverage as well as totals; existing any/empty-catch findings remain review work if the new preset no longer flags them. Finish scope/ignores/environment checks before cleanup. Full 0.0b runtime/test baseline remains incomplete. |
| 2026-09-18 | 0.1: Expo preset active | Mentor inspected learner's configuration and reproduced 52 findings over app/components: 5 errors and 47 warnings. Errors: 3 unescaped JSX apostrophes and 2 undefined Jest globals. Warnings: 21 unused variables, 20 hook dependency findings, 4 duplicate imports, 2 equality checks. This is a ruleset change, not 353 repaired defects. | Learner adds a files-scoped Jest globals configuration for test files while preserving the Expo preset. Expect 3 errors/47 warnings afterward. Lint coverage/ignores, stricter rule follow-up, tests, and device baseline remain pending. |
| 2026-09-19 | 0.1: Jest globals scoped to tests | Learner corrected the configuration object and glob after feedback. Mentor confirmed the saved pattern and linted app/components: 3 errors, 47 warnings; Jest no-undef errors are gone. | Learner escapes the three raw JSX apostrophes in pomodoro, signin, and EditScreenInfo, preserving rendered text. Expect 0 errors/47 warnings; warning review and remaining configuration/baseline tasks still pending. |
| 2026-09-19 | 0.1: JSX lint errors resolved | Mentor verified the three apostrophe escapes preserve the text and reran ESLint over app/components: exit 0, 0 errors, 47 warnings. Warnings still include 21 unused variables, 20 hook dependencies, 4 duplicate imports, and 2 equality checks. | Learner combines duplicate named imports in settings and root layout, preserving every imported name, then reruns lint and typecheck. Expected lint result is 0 errors/43 warnings; broader baseline and configuration checks remain pending. |
| 2026-09-19 | 0.1: Duplicate imports consolidated | Mentor reviewed both import edits: all names preserved. Learner reports 0 lint errors/43 warnings; mentor independently reran app typecheck with exit 0 and no diagnostics. | Learner replaces the two loose status comparisons in the Pomodoro animation effect with strict equality, then reruns lint and typecheck. Expected 0 errors/41 warnings; runtime and remaining baseline work still pending. |
| 2026-09-19 | 0.1: All warnings fixed; session handoff saved | At the learner's explicit request, assistant fixed the 43 remaining warnings across app/components, preserving prior edits. Changes include unused code removal, strict equality, stable callbacks/effect dependencies in calendar/Pomodoro/notifications, latest-state drift correction, memoized plan cleanup, and removal of racing mount cleanup. Updated package/lockfile to match test-renderer to React 19.1.0 and remove obsolete direct lint presets/plugins. Repaired StyledText's asynchronous test and added six mocked timer regressions. Uncached lint and strict warning gate: 0 findings; app/backend typechecks: exit 0; Jest: 2 suites/7 tests passed; diff whitespace: clean. Added AGENTS.md and updated this plan/project briefing. No device test, commit, or deployment; assistant work is not new evidence of independent learner skill. | Resume mentoring: learner adds on-demand Prettier setup in Step 0.1, trying one small file without bulk formatting. Then resume the remaining 0.0b baseline checks before later phases. |

| 2026-09-19 | 0.1: Formatting lesson resumed | Assistant reread AGENTS.md, project.md, Resume here, and the latest session record; inspected package/config files and existing changes, and checked official Prettier installation guidance. Only plan.md updated; no implementation or dependency changes, executable checks not rerun, and no new learner skill evidence. Previous verification remains the recorded baseline. | Learner installs Prettier as an exact local devDependency; review the package entry, then guide configuration, generated-file ignores, scripts, and a single-file formatting check. Broader lint coverage and runtime baseline remain pending. |

For subsequent entries include cases/results, files changed, help used, skill evidence, and one
remaining problem. Do not check off work based only on mentor explanation or pre-existing code.

## Technical references checked for this revision

- [Expo ESLint and Prettier](https://docs.expo.dev/guides/using-eslint/): flat configuration and
  Expo integration for Step 0.1.
- [Expo development builds](https://docs.expo.dev/develop/development-builds/introduction/):
  native dependency setup for Step 0.0b.
- [Expo environment variables](https://docs.expo.dev/guides/environment-variables/): static
  references and client visibility for Step 0.4.
- [Firestore rule conditions](https://firebase.google.com/docs/firestore/security/rules-conditions)
  and [field constraints](https://firebase.google.com/docs/firestore/security/rules-fields):
  existing/proposed data, validation, and server access for Phase S.
- [Expo SDK 54 changelog](https://expo.dev/changelog/sdk-54) and
  [SDK 54 navigation bar](https://docs.expo.dev/versions/v54.0.0/sdk/navigation-bar/): mandatory
  edge-to-edge and version-specific API restrictions for Step 3.2.
- [React Native 0.81 Modal](https://reactnative.dev/docs/0.81/modal): `onRequestClose` and
  `BackHandler` behavior for Step 3.3.
