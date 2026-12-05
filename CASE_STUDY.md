# Support Queue: stabilization case study

## Project context

This is an original, fictional portfolio demonstration. The sample application and all records are synthetic. It is not client work and has not been used in production.

A fictional support operations team needs to search tickets, review priority and status, and change ticket status and notes. The case study starts with a runnable dashboard that exhibits five bounded defects, then retains the baseline commit and repairs the behavior with focused regression coverage.

## What changed

- Superseded ticket searches are aborted; a request-generation check prevents stale completions from changing visible state.
- Update submission uses a synchronous in-flight guard alongside a pending disabled button.
- Date-only strings are validated as calendar components and formatted without UTC-offset shifts.
- Refresh errors preserve loaded rows, announce the issue, and expose a retry action.
- Mobile uses labeled ticket cards with visible priority, status, requested date, assignee, and edit access. The desktop layout remains a semantic table.
- Synthetic route scenarios exercise out-of-order searches, counted updates, empty results, and recoverable initial, refresh, and save failures.

## Evidence

The original baseline commit is:

`ec31f06b08ddbddcd85cd543d2c9a5c591df4c53`

It is a deliberately broken fictional demonstration, not a customer or production snapshot. Compare the baseline with `main` using:

```sh
git diff ec31f06b08ddbddcd85cd543d2c9a5c591df4c53..main
```

See [mobile before](screenshots/mobile-before.png) (390 × 844), [mobile after](screenshots/mobile-after.png) (390 × 844), [desktop after](screenshots/desktop-after.png) (1440 × 1000), and [refresh error with retry](screenshots/refresh-error.png) (1440 × 1000). All images use the local synthetic fixture set.

At the baseline mobile viewport, the document width measured 867 CSS pixels against a 390-pixel viewport. In the corrected mobile viewport, document width measured 390 pixels and the first ticket’s edit control was visible. The baseline date `2026-11-28` displayed as Nov 27, 2026 under America/New_York. The fixed display shows Nov 28, 2026.

## Verification state

The source includes Vitest and React Testing Library tests, Playwright desktop/mobile tests, and a least-privilege CI workflow for Node.js 24 and 26. Local command results and their limits are recorded in the initial-build report; GitHub-hosted CI has not run because the repository has no remote and has not been pushed.

## Boundaries

This demonstration does not claim customer delivery, production deployment, or measured business results. It does not include real authentication, a database, hosted services, analytics, or security certification. Fixture changes exist only in memory and reset when the application restarts.
