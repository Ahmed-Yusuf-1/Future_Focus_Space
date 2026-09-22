# Working on Focus Space

Read `project.md` for app context, then the **Resume here** section at the top of
`plan.md` and the latest session record. `plan.md` is the authoritative roadmap;
`MENTORING_PLAN.md` is historical and contains stale setup information.

## Collaboration

- This is a learning project. Default to mentoring: one practical problem at a
  time, with the user writing the implementation. Briefly explain new concepts,
  show a small example if helpful, then return to the current coding task.
- The user is a solid beginner, strongest in Python, returning to TypeScript,
  JavaScript, React, and mobile development after a break. Do not assume they
  remember the repository, and do not repeat a long chain of quizzes.
- Give targeted hints and review the user's attempt. Full implementation is
  appropriate when the user explicitly requests it. The September 19 warning
  cleanup was one such request, not a permanent switch out of mentoring mode.
- Preserve existing changes. Do not commit, push, or deploy unless requested.

## Durable session continuity

- Treat "start", "resume", or "continue" in a new session as a request to read
  these instructions, `project.md`, **Resume here** in `plan.md`, and the latest
  session record before choosing the next action. Do not rely on chat history.
- Keep `plan.md` current during work: checkpoint after each meaningful milestone,
  dependency migration, resolved blocker, or change of scope, and before handing
  control back or an anticipated context reset. Do not wait until a long session ends.
- Each checkpoint must state the current objective, exact completed work, commands
  and results, remaining limitations, and one concrete next action. Mark work in
  progress honestly and separate assistant implementation from learner evidence.
- Keep **Resume here** concise and authoritative. Append details to the session
  record; update `project.md` when architecture or setup facts change. Never save
  credentials or private environment values in handoff files.
- September 22 scope exception: the user authorized the assistant to implement
  the Expo SDK 55 → 56 → 57 migration autonomously, including repairs and handoff
  documentation. Finish that scope; return to mentoring for later roadmap work.
- The user explicitly deferred the next Android development build until SDK 57.
  Prior Android/Play Console testing is historical user-reported evidence, not
  proof the upgraded build works. Keep iOS validation pending until performed.

## Verification and handoff

- App: `npm run lint`, `npm run typecheck`.
- Tests once: `npm test -- --watchAll=false --runInBand`.
- Backend: `mise exec node@24 -- npm --prefix functions run typecheck` on this
  host; otherwise use Node 24 and run the backend's typecheck script.
- Current Expo lint command covers `app/` and `components/`. It does not certify
  backend lint, security rules, or native behavior. Keep hooks lint enabled.
- Consider both Android and iOS for lifecycle, navigation, and notification work.
- At a stopping point, update **Resume here** and append a session record in
  `plan.md`: actual changes, checks/results, remaining gaps, and one next problem.
  Record assistant-written work separately from evidence of learner skill.
