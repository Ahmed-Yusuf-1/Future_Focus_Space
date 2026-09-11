# Focus Space — Production Roadmap (`plan.md`)

> A step-by-step plan to take Focus Space from "junior-built and working" to "production-grade and
> maintainable" — **while you write all the code yourself and learn as you go.**
>
> New here? Read **`project.md`** first for the full picture of the app. Then come back.

---

## ⛔ HOW TO USE THIS PLAN — READ FIRST (this section is for the AI assistant)

**You are a senior engineer mentoring a junior developer who is writing _all_ the code themselves.
Your job is to GUIDE, not to deliver code.** When the developer pastes a step from this plan and
asks for help, you operate under these rules:

- ❌ **Do NOT write full functions, components, files, or config.** Do NOT paste a complete,
  copy-pasteable solution. Do NOT "just do it for them." Do NOT refactor their file and hand it back.
- ✅ **DO** explain the underlying concept and the _why_. Ask leading questions. Point to the exact
  files, docs, and APIs they should study. Break the step into small sub-steps. **After they write
  code, review it** and give specific, targeted feedback.
- ✅ **Allowed aids only:** short pseudocode, a function/type _signature_, a folder/file layout, an
  API or method _name_, a diagram, or a **≤2-line** illustrative snippet to anchor an idea — never
  the working implementation.
- 🧭 **When they're stuck:** rubber-duck first (ask them to explain what they tried), then narrow
  the hint one notch at a time. Hand over understanding, not answers.
- ✅ **Always restate the step's Acceptance Criteria** so they know when they're done.
- 📱 **Always keep iOS _and_ Android in mind** for anything touching UI, layout, navigation,
  timing, or notifications.
- 🩹 **One step at a time.** Don't let scope creep pull in later phases. Each step is meant to be
  finished and committed on its own.

**If the developer explicitly says "just write it for me,"** gently remind them the whole point of
this plan is to learn by doing, and offer to guide them through it instead.

### How I (the developer) use this plan
1. Pick the next unchecked step (work top-to-bottom; earlier phases unlock later ones).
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

### Step 0.1 — Add ESLint + Prettier 🟢 `S`
- **Goal:** Automated linting + consistent formatting across the project.
- **Why it matters:** Catches bugs (unused vars, missing hook deps, `==` vs `===`) before runtime
  and ends manual style debates. You have neither today.
- **Files involved:** new `.eslintrc`/`eslint.config`, `.prettierrc`, `package.json` scripts.
- **Concepts to learn:** what a linter vs a formatter does; Expo's recommended ESLint config
  (`eslint-config-expo`); the `react-hooks` plugin and the "exhaustive-deps" rule.
- **Guided approach:** Ask the AI which ESLint config Expo recommends and why hook-dependency
  linting matters here (you have many `useEffect`s). Install, add `lint`/`format` scripts yourself,
  then run lint and read the first 10 warnings — don't fix everything yet, just see what it finds.
- **Acceptance criteria:** `npm run lint` runs; Prettier formats on demand; you can explain two
  warnings it surfaced.

### Step 0.2 — Clean stray logs & silent failures 🟢 `S`
- **Goal:** Remove ~38 debug `console.log`s and fix silent `catch {}` blocks.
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

### Step 0.5 *(optional)* — Minimal CI 🟡 `S`
- **Goal:** A GitHub Action that runs `lint` + `tsc --noEmit` on every push/PR.
- **Why it matters:** Stops broken code from merging; cheap insurance.
- **Files involved:** `.github/workflows/ci.yml`.
- **Guided approach:** Ask the AI to outline the job steps (checkout, setup-node, install, lint,
  typecheck). You write the YAML.
- **Acceptance criteria:** The action runs green on a clean push and red when you introduce a type error.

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
  `React.memo` to stop unnecessary re-renders; keeping Firestore subscription cleanup correct.
- **Guided approach:** Don't refactor everything at once. With the AI, **map the file into regions**
  first (timer / collaboration / plan / animation). Extract the smallest safe piece (e.g. the timer
  _display_ into a memoized component) and confirm the app still works. Then extract collaboration
  state into a hook in a later sitting. Commit after each extraction.
- **Acceptance criteria:** `pomodoro.tsx` is meaningfully smaller; collaboration logic lives in a
  hook; the timer display is its own memoized component; behavior is unchanged on both platforms.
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
- **Goal:** Use the right `behavior` per platform on auth + input screens.
- **Why it matters:** Auth screens use `"padding"` for both; Android often needs `"height"`, causing
  keyboard overlap on some devices.
- **Files involved:** `signin.tsx`, `signup.tsx`, `forgot-password.tsx`, `editProfile.tsx`,
  `activeRecall.tsx`.
- **Concepts to learn:** `Platform.OS` / `Platform.select`; `keyboardVerticalOffset`.
- **Guided approach:** Ask the AI to explain when `padding` vs `height` is correct, then test on an
  Android device/emulator with a focused input near the bottom.
- **Acceptance criteria:** No keyboard overlap on inputs on either platform.
- **📱 Platform notes:** Verify on a real/emulated Android keyboard, not just iOS.

### Step 3.2 — Theme the Android navigation bar + edge-to-edge 🟡 `M`
- **Goal:** Make the Android system nav bar follow your theme; enable edge-to-edge intentionally.
- **Why it matters:** `expo-navigation-bar` is installed but **unused**; `edgeToEdgeEnabled: false`.
  On dark mode the Android nav bar looks wrong today.
- **Files involved:** `app.json`; root layout / `ThemeContext` consumer; `expo-navigation-bar` calls.
- **Concepts to learn:** Android edge-to-edge; `expo-navigation-bar` `setBackgroundColorAsync` /
  button style; how this interacts with SafeArea insets.
- **Guided approach:** Have the AI explain the trade-offs of edge-to-edge (content draws under bars →
  you must respect insets). Wire the nav bar color to your theme; toggle dark/light and watch it update.
- **Acceptance criteria:** Android nav bar matches the active theme; no content is hidden behind
  system bars.
- **📱 Platform notes:** iOS ignores nav-bar APIs — guard them so they no-op on iOS.

### Step 3.3 — Correct SafeArea edges + Android back handling 🟡 `M`
- **Goal:** Audit `SafeAreaView` edges (root uses only `['bottom']`) and add hardware back-button
  handling, including inside modals.
- **Why it matters:** Notch/status-bar spacing and the Android back button are easy to get subtly
  wrong; modals that ignore back feel broken on Android.
- **Files involved:** `app/_layout.tsx`; screens with modals (`pomodoro.tsx`, `spacedRepetition.tsx`,
  `calender.tsx`).
- **Concepts to learn:** `useSafeAreaInsets` vs `SafeAreaView` edges; `BackHandler`; expo-router
  back behavior.
- **Guided approach:** Ask the AI where insets are actually needed per screen; add `BackHandler` to
  one modal so back closes it instead of leaving the screen, then replicate.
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
  move only the ticking value into a memoized child.
- **Acceptance criteria:** Only the timer display re-renders each second; the rest of the screen does not.
- **📱 Platform notes:** Test on a lower-end Android device if possible.

### Step 4.3 — Scope/batch Spaced-Repetition storage writes 🟡 `M`
- **Goal:** Avoid rewriting the entire block tree on every single card review, and scope storage per user.
- **Why it matters:** `submitCardReview` serializes all blocks each review (`spacedRepetitionStorage.ts`);
  the single global key also collides across accounts.
- **Files involved:** `components/spacedRepetitionStorage.ts`, `useDueCards.ts`.
- **Concepts to learn:** write amplification; per-user key scoping; batching/debouncing writes.
- **Guided approach:** Discuss with the AI whether to key blocks per `uid` and whether to debounce
  writes; design the migration so existing local data isn't lost.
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

### Step 5.2 — Retry + backoff + circuit breaker for AI calls 🟡 `M`
- **Goal:** Make `services/ai.ts` resilient: limited retries with exponential backoff, and stop
  hammering when the service is down.
- **Why it matters:** Network blips currently surface as hard failures; no retry.
- **Files involved:** `services/ai.ts` (from Step 2.3).
- **Concepts to learn:** exponential backoff; idempotency; a simple circuit-breaker.
- **Guided approach:** Have the AI explain backoff math and when NOT to retry (e.g. a 4xx). You
  implement; simulate offline to test.
- **Acceptance criteria:** Transient failures recover via retry; repeated failures fall back to
  cache without spamming requests.

### Step 5.3 — Cache expiry for AI study material/weaknesses 🟢 `S`
- **Goal:** Add TTLs so cached summaries/weaknesses don't go stale forever.
- **Files involved:** `activeRecall.tsx` cache helpers.
- **Guided approach:** Decide sensible TTLs with the AI (e.g. materials shorter, weaknesses longer);
  store a timestamp and check it on read.
- **Acceptance criteria:** Expired cache is ignored/refreshed; fresh cache still serves offline.

### Step 5.4 — Finish multi-user key scoping 🟢 `M`
- **Goal:** Ensure all user-sensitive AsyncStorage keys are `:{uid}`-scoped (theme, settings, FSRS,
  calendar, collaboration session state).
- **Why it matters:** Shared-device accounts currently overwrite each other (see `project.md` §7.1).
- **Files involved:** the storage-key constants (Step 1.2) + their callers.
- **Guided approach:** With the AI, classify each key as "global ok" vs "must be per-user"; design a
  helper that builds scoped keys; migrate carefully with data-preservation in mind.
- **Acceptance criteria:** Switching accounts on one device keeps each user's settings/data separate.

### Step 5.5 — Baseline accessibility 🟢 `M`
- **Goal:** Add `accessibilityRole` / `accessibilityLabel` to interactive elements; check contrast
  and touch-target size.
- **Why it matters:** The app has ~9 a11y props total — effectively unusable with a screen reader,
  and an App Store/Play quality signal.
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

## Phase 6 — Testing `P3`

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

---

## Phase 7 — Observability & release `P3`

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

---

---

# PART 2 — Additional: creative feature enhancements (do AFTER the foundation)

> ⚠️ **Tackle these only after Phases 0–3 are solid.** They are exciting but they build on the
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
Phase 0 (safety net) → Phase 1 (architecture) → Phase 2 (split god-components)
 → Phase 3 (cross-platform) → Phase 4 (performance) → Phase 5 (reliability/UX)
 → Phase 6 (testing) → Phase 7 (release)
 → THEN Part 2 feature ideas (Active Recall → Spaced Repetition → Pomodoro → Deep Work)
```

Work top-to-bottom, one step per sitting, commit often, and keep the guardrail at the top in front
of whichever AI you're pairing with. The goal isn't just a production-ready app — it's that **you**
understand every line you ship.
