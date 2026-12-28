# Reviewing a change

Every branch goes through the same stages, in order, before it is pushed. The
cheap ones run first so that reading time is spent on things only a reader can
catch. The shape follows Anthropic's
[Code Review](https://code.claude.com/docs/en/code-review): find widely, verify
each candidate against the code, then rank what survives.

| Stage | How | Catches |
| --- | --- | --- |
| 1. Machine | `npm run review` | secrets, conflict markers, new debt, lint, types, tests |
| 2. Find | read the diff once per lens below | candidate problems, no filtering yet |
| 3. Verify | try to disprove each candidate in the code | false alarms |
| 4. Rank and fix | severity table below | what blocks the merge |
| 5. Run it | the changed flow on the emulator, then a phone | what no reading finds |
| 6. Release shape | `npm run review:full` | version drift, broken bundle, secrets in the bundle |

After a fix, go back to stage 1. A fix is a change like any other.

Turn the hooks on once per clone with `npm run hooks:install`. The commit hook
runs the quick gate and the push hook runs stage 1.

## Stage 2: lenses

Read the diff separately for each lens. Reading once for everything is how
things get missed.

1. **Correctness.** Wrong conditions, stale closures, missing `await`, effects
   that never clean up, state that survives when it should reset.
2. **What was removed.** For every deleted line: what relied on it?
3. **Callers.** Who else uses the changed function, storage key, route or
   endpoint? Old app versions keep calling the deployed backend.
4. **Security and privacy.** Who can call this, with what input, and whose data
   comes back? Rules and callables must hold without help from the UI.
5. **Data safety.** Can a failed read lead to a write that erases data? Does
   existing data on a phone still load?
6. **Every situation.** First launch, returning, signed out, unverified,
   offline, slow network, permission denied, app killed midway, clock or
   timezone change, second account on the same phone.
7. **Feel.** Something visible within 100 ms of a tap, no layout jumps, back
   button works, light and dark, small screen, largest text size, reduced
   motion, screen reader labels.

## Stage 3: verify

Each finding needs a `file:line` and a concrete way to trigger it: this input or
state gives this wrong result. If the code disproves it, drop it. If it cannot
be proven either way, say so and test it in stage 5 instead of guessing.

## Stage 4: rank

| Level | Meaning | Action |
| --- | --- | --- |
| Important | Data loss, security or privacy hole, crash, someone gets stuck, wrong result, broken upgrade | Fix before the PR is ready |
| Nit | Works, but could be clearer or smoother | Fix if quick; list at most five |
| Pre-existing | Real, but not caused by this change | Add to `plan.md`; do not grow the PR |

Do not report formatting, lockfiles, generated files, or anything stage 1
already enforces.

## Always check in this app

- A failed or corrupt storage read never becomes an empty value that is saved.
- A database step that was released is not changed; a new one is added.
- Anything stored per person includes the user id, and sign-out leaves nothing
  behind for the next person.
- Timers are derived from an end timestamp, never from counting ticks.
- A permission is asked for when it is needed, and "no" still leaves a way on.
- AI output is validated before use, and prompts are owned by the server.
- Errors shown to people say what happened and what to do next.
- Changes to rules or functions run through `npm run test:server`, not only read.
- New data that is stored or sent somewhere is in `PRIVACY_POLICY.md`, and goes
  away with the account.
- Rules, functions and the app deploy separately; the PR says which are needed
  and in what order.

## Pull request

Say what changed and why, how it was tested and on which device, what was not
tested, and what needs deploying. Add before and after screenshots when
anything visible changes. Merging stays with the repository owner.
