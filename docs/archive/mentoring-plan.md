# Focus Space: mentoring and production roadmap

Prepared September 4, 2026. Status: provisional supplement.

`Project.md` and `Plan.md` were not found in this checkout, its available Git
history, or the filename search under Documents. Reconcile this roadmap with
those documents when located; do not treat their contents or progress as known.

## Working agreement

- The learner writes application code. The mentor explains, asks tracing
  questions, provides progressively stronger hints, and reviews the learner's
  changes. Provide a complete solution only when requested.
- Work on one narrowly defined problem at a time. A problem may span sessions;
  time spent and breaks do not lower the assessment.
- Begin with expected behavior, examples, and failure cases. Then write
  pseudocode, implement, verify, explain the result, and record the next step.
- Teach unfamiliar syntax before using it to assess reasoning. Use short Python
  comparisons where helpful, while explaining JavaScript's different behavior.
- Review correctness and reasoning first, testing and maintainability next,
  and cosmetic wording last. Explain naming issues when they hide a logic bug.
- Avoid broad rewrites and dependency upgrades mixed into feature exercises.
  Separate learning progress from release readiness.

## Initial learning baseline

Evidence: recent Python submissions in the tasks read during this session.
This is a starting hypothesis, not a comprehensive skill score.

- Demonstrated: functions, parameters/returns, list processing, input validation,
  decomposition, and a working two-pointer implementation after feedback.
- Practice needed: tracing the specific item being read or changed, matching
  edge cases to a stated contract, testing multiple paths, and accounting for
  the cost and allocation of slicing and summation.
- Not yet assessed here: TypeScript types, JavaScript runtime behavior,
  promises, React rendering/effects, mobile lifecycle, or Firebase authorization.

Use four evidence levels per skill: not observed, works with guidance, works
independently, and can explain and apply to a new case. Record help used without
penalizing honest requests. Revisit one previously learned idea each session.

## Repository baseline

Read-only inspection found an Expo SDK 54 / React Native 0.81.5 application,
React 19.1, strict TypeScript, Expo Router, Firebase client services, and separate
TypeScript Cloud Functions. Native Android configuration is present.

Existing features include authentication/onboarding, Pomodoro and shared invites,
active recall with AI calls, spaced repetition, calendar, notifications,
statistics, settings, and account deletion. Existing code is not proof that a
feature works correctly or that its author understands every part.

Dependencies are not installed in this checkout. No build, type check, unit
test, emulator test, or device test was run for this review. The only discovered
test is a starter StyledText snapshot test. App scripts do not currently expose
lint or typecheck commands. Backend build configuration is separate.

## Ordered milestones

Each row is a milestone containing multiple small problems, not one session.
Finish and verify the current problem before opening another.

| Order | Outcome and learning | Evidence required |
| --- | --- | --- |
| 0 | Reorientation: trace a small settings function, then establish a reproducible local development environment. Learn values, types, imports, promises, and reading errors. | Explain duration loading/saving; document compatible runtime and setup; obtain an initial development-build launch and record existing check failures. |
| 1 | Establish verification: separate app/backend type checks, a one-shot test command, useful linting, and CI. Learn assertions and regression tests on small real behaviors. | Clean checks or explicit tracked baseline failures; tests that fail for the targeted bug and pass after the fix. Resolve the declared React/test-renderer version mismatch if it affects the test setup. |
| 2 | Protect user data before expanding remote features. Learn authentication versus authorization, existing versus proposed data, and server-side validation. | Firestore emulator tests with users A/B and an unauthenticated client; reject ownership changes; verified Storage rules; invitation identity/state tests; callable input and abuse-limit checks. |
| 3 | Make preferences and stored study data reliable. Learn unions, narrowing, runtime validation, immutable updates, async failure handling, and migrations. | Missing/corrupt data and failed-write cases; consistent UI/cache/storage; an explicit account/device ownership policy; account-switch and migration tests that preserve intended data. |
| 4 | Make Pomodoro behavior predictable. Learn React state, refs, effect cleanup, elapsed time, and state transitions. | Explicit behavior for pause/resume, background/foreground, clock changes, navigation, app termination, auto-start, and repeated completion events; deterministic logic tests plus device checks. |
| 5 | Stabilize authentication, onboarding, navigation, and invitations. Learn async races, subscriptions, trusted server state, and recoverable errors. | Cold-start and deep-link checks; correct sign-in/sign-out routing; expired/duplicate invitation handling; retry/reconnect cases and one authoritative shared-session transition. |
| 6 | Verify study workflows end to end, one feature at a time. Learn data contracts, date/time handling, and separation of UI from logic. | Active recall handles malformed AI output and service failures; spaced repetition preserves schedules and migrations; calendar/timezone boundaries are tested. Plan the legacy Gemini SDK migration independently. |
| 7 | Polish the mobile experience. Learn accessible controls, responsive layouts, permissions, lists, and performance measurement. | Screen-reader and large-text checks; dark/light themes; denied notification permissions; offline/loading/empty/error states; measured startup and list performance on representative devices. |
| 8 | Prepare a release candidate. Learn environment separation, release builds, monitoring, migrations, and recovery. | Pass the release gate below and record the exact version/build tested. |

## Concrete review findings to turn into focused problems

1. **Firestore ownership:** the catch-all `create, update` rule checks only
   `request.resource.data.userId`. An update needs an existing-owner check and
   protection against owner reassignment. Confirm the exact behavior with
   emulator tests before and after the learner's fix. Deployed rules were not
   inspected.
2. **Missing Storage rules:** `firebase.json` points to `storage.rules`, absent
   from this checkout. Define profile-image access and upload constraints, add
   tests, and verify deployment configuration. Live Storage access is unknown.
3. **Async preference consistency:** `autoStartSettings.ts` changes its cache
   before awaiting persistence. Investigate what cache, disk, and subscribers
   observe after a failed write, then define and implement a consistent policy.
4. **Account ownership of local data:** spaced repetition and several settings
   use global local-storage keys; the settings sign-out handler calls signOut.
   Decide which data is per account and which is per device. Trace all cleanup
   paths and verify switching accounts before designing migrations.
5. **Stored data validation:** a TypeScript annotation on parsed JSON does not
   validate stored data at runtime. Audit timer and study-data recovery in small
   steps; do not silently destroy user data to resolve schema disagreements.
6. **Tooling and external services:** verify native build setup, app/backend
   runtime compatibility, dependency compatibility, and current Gemini SDK/model
   support in separate maintenance tasks. Do not bulk-upgrade during reorientation.

## Release gate

All items start unchecked. A plan alone does not establish production readiness.

- [ ] Reproducible install, app/backend checks, and meaningful regression tests pass in CI.
- [ ] Development/test and production environments are distinct; private service
  credentials remain server-side; App Check configuration and enforcement are verified.
- [ ] Firestore, Storage, and callable access tests cover unauthorized clients,
  user isolation, invalid input, and abuse limits.
- [ ] Core flows pass on representative Android and iOS release builds if both
  platforms are in scope; Android-only scope is explicitly documented otherwise.
- [ ] Timer lifecycle, offline/retry behavior, account switching, migrations,
  and account deletion including associated data are verified.
- [ ] Accessibility, permissions, privacy disclosures, and store requirements
  match actual shipped behavior and current platform requirements.
- [ ] Crash/error monitoring avoids sensitive data; service costs have practical
  limits and alerts; support and recovery procedures are documented.
- [ ] Signing/build configuration, staged release, compatible update policy,
  and rollback/recovery approach are documented and exercised where feasible.
- [ ] No unresolved release-blocking defects; remaining limitations are explicit.

## Current problem: understand Pomodoro duration persistence

Status: awaiting learner's diagnostic explanation; no implementation assigned yet.

Read `components/pomodoroSettings.ts`. Trace the getter for stored values
`"50"`, `"25"`, `"banana"`, and `null`, and for a rejected storage read.
Explain the `25 | 50` type, `Number(stored)`, and the purpose of `await`.
Then explain whether the setter reaches its return if the storage write rejects.

The goal is to assess one complete behavior: turning persisted text into a valid
duration and handling storage failure. Teach any unfamiliar syntax first. Use
the explanation to choose the next small implementation step; do not assume a
bug exists in this helper just because it is an exercise.

For each completed problem record: behavior, learner explanation, files changed,
cases actually tested and their results, help used, skills demonstrated, unresolved
questions, and one next problem. Do not mark this diagnostic complete until answered.

## Reference material

- [Expo development builds FAQ](https://docs.expo.dev/develop/development-builds/faq/):
  this app's native Firebase modules require a development build rather than
  relying on the native libraries bundled in Expo Go.
- [Firestore rule conditions](https://firebase.google.com/docs/firestore/security/rules-conditions):
  existing document data and the proposed document have different roles in updates.
- [Firestore field access controls](https://firebase.google.com/docs/firestore/security/rules-fields):
  enforce field-level constraints and test missing-field behavior.
- [Google GenAI SDK migration](https://ai.google.dev/gemini-api/docs/migrate):
  consult when replacing the repository's legacy `@google/generative-ai` dependency.
