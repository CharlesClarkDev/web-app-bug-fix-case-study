# Support Queue

> **Original portfolio demonstration. This repository, application, defect report, and all included records are fictional and synthetic. It is not client work and has not been used in production.**

Support Queue is a small Next.js ticket dashboard built to show an inspectable bug-fix progression. The synthetic starting version has five reproducible defects. The current `main` branch contains bounded fixes, regression coverage, and browser evidence. No database, account, API key, hosted service, or external runtime service is needed.

## Fictional problem

A fictional support team uses a queue to find tickets and update status and notes. In the starting version, fast searches could show results for an older query, rapid submissions could create duplicate updates, date-only values shifted by a day in some time zones, a refresh failure discarded loaded tickets, and a wide table was difficult to use on mobile.

## Defects and repairs

| ID | Defect | Repair |
| --- | --- | --- |
| BF-01 | An older search response can replace the latest results. | Abort superseded requests and guard state updates with a request generation. |
| BF-02 | Same-tick form submissions can send duplicate updates. | Set a synchronous in-flight ref before awaiting and show a pending disabled state. |
| BF-03 | Parsing `YYYY-MM-DD` as an instant shifts its calendar day. | Validate calendar components and format the date in UTC without instant conversion. |
| BF-04 | A refresh failure clears usable rows and has no retry. | Preserve loaded rows, announce the refresh error, and expose a retry action. |
| BF-05 | The desktop table overflows at narrow widths. | Use labeled mobile ticket cards with visible edit controls and no document overflow. |

See [the defect report](docs/DEFECT_REPORT.md), [root-cause analysis](docs/ROOT_CAUSE_ANALYSIS.md), and [test plan](docs/TEST_PLAN.md) for reproductions and coverage.

## Before and after

The baseline is commit `ec31f06b08ddbddcd85cd543d2c9a5c591df4c53`. The screenshot dimensions below match their browser viewport sizes.

| Baseline at 390 × 844 | Fixed at 390 × 844 |
| --- | --- |
| ![Baseline mobile view: desktop table is cut off at the viewport edge](docs/screenshots/mobile-before.png) | ![Fixed mobile view: labeled ticket card and edit action fit the viewport](docs/screenshots/mobile-after.png) |

**Fixed desktop dashboard (1440 × 1000):**

![Support Queue desktop dashboard with six synthetic tickets](docs/screenshots/desktop-after.png)

**Refresh error and retry state (1440 × 1000):**

![Refresh failure notice with six existing rows retained and a retry button](docs/screenshots/refresh-error.png)

## Quick start

Use Node.js 24 or 26 and npm:

```sh
npm ci
npm run dev
```

Open `http://localhost:3000`. Ticket data and edits live in local in-memory fixtures. Restarting the application resets them.

## Verification

```sh
npm ci
npm run lint
npm run typecheck
npm test
npm run build
npx playwright install chromium
npm run test:e2e
npm audit --omit=dev
npm audit
```

The browser suite starts the production server on port 3008, so build before running `npm run test:e2e`. The workflow in `.github/workflows/ci.yml` checks Node.js 24 and 26 and runs Chromium desktop/mobile coverage on Node.js 26. Hosted run [47479160122](https://github.com/CharlesClarkDev/web-app-bug-fix-case-study/actions/runs/47479160122) completed successfully for commit `81371805c9a2b879b6aa04d8f8bc72f1a4beb85f`; that historical run predates the current uncommitted remediation and does not verify it. The historical zero-vulnerability `npm audit` result is likewise time-bound and does not establish current advisory status.

## Reproduce the original baseline

Inspect the baseline or compare it with the fixed branch:

```sh
git show ec31f06b08ddbddcd85cd543d2c9a5c591df4c53
git diff ec31f06b08ddbddcd85cd543d2c9a5c591df4c53..main
```

The SHA identifies a fictional, deliberately broken demonstration baseline. It does not represent a customer or production system. See [the defect report](docs/DEFECT_REPORT.md) for exact baseline reproduction steps and observed-versus-expected evidence.

## Repository map

```text
app/                         Next.js page, local API handler, fixtures, date helper
tests/unit/                  Vitest and React Testing Library regression tests
tests/e2e/                   Playwright browser tests
docs/                        Case study, defect evidence, security notes, screenshots
.github/workflows/ci.yml     Node.js matrix and Chromium CI jobs
```

The complete technical scope is recorded in [the implementation specification](docs/IMPLEMENTATION_SPECIFICATION.md).

## Limitations and out of scope

- Fictional local records only; in-memory state resets on restart.
- No authentication, authorization, database, hosted backend, notifications, analytics, payments, or production deployment.
- No client-work, production, savings, conversion, uptime, performance, revenue, security-certification, or penetration-testing claims.
- Screenshots are synthetic demonstration evidence, not customer or production captures.
