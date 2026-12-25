# Working on Focus Space

Read `project.md` for how the app is built, then **Resume here** and the current
target in `plan.md`. Older plans in `docs/archive/` are history, not instructions.

## How we work

- Since 2026-12-22 the owner wants full implementation, not mentoring. Explain
  choices briefly and plainly. If the owner asks to learn something or write it
  themself, switch to guiding.
- One target per session. The owner starts it, usually by setting a goal. Stay
  inside the target; put anything else you find into the audit.
- Research before big changes, and ask whether a feature really helps people,
  not only whether it works. Keep sources in `docs/research/`.
- Small details count: every state, every step, every size, light and dark.
- Improve the look freely. Propose a new structure or design direction first.
- Ask before deleting files or features that you did not create.

## Git and GitHub

- One branch and one pull request per target. Review it with `REVIEW.md` before
  pushing. The owner merges.
- Commits and pull requests are in the owner's name and use the git identity
  already configured. Add no assistant attribution or co-author lines.
- Small commits with plain messages that say what changed and why.
- Run `npm run hooks:install` once per clone. Never skip the hooks.
- Never deploy functions or rules without being asked.

## Secrets

- The repository is public. Never commit or print values from `.env`,
  `functions/.env`, `google-services.json` or signing keys.
- Details of security problems that are not fixed go in `docs/private/`, which
  is ignored by git. Public files, commits and pull requests name only the area.
- Do not create accounts or change data in the live Firebase project. Use the
  Firebase emulators.

## Checks

| Command | When |
| --- | --- |
| `npm run review:quick` | Any time; runs on commit |
| `npm run review` | Before every push; runs on push and in CI |
| `npm run review:full` | Before a pull request |

A passing gate does not prove that the app works. Run the changed flow on the
emulator, and say exactly what was not tested. Consider both Android and iOS;
iOS cannot be built on the owner's computer.

## Keeping track

Update **Resume here** in `plan.md` after each milestone and before stopping:
what is true now, what was not checked, and the next step. Add a short entry to
the session record. Update `project.md` when the architecture or setup changes.
