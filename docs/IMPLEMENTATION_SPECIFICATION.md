# Implementation specification

This document records the relevant technical scope for the Support Queue demonstration. The complete project specification was supplied for this build; this summary preserves its implementation, verification, and claim constraints without local machine paths or internal planning text.

## Application contract

- A small Next.js and TypeScript application named Support Queue.
- Fictional in-memory ticket fixtures and same-origin local route handlers only.
- No database, hosted service, account, API key, analytics, or external runtime dependency.
- Search by ticket ID, fictional organization, or subject; filter by status.
- Show ticket ID, organization, subject, requested date, priority, status, and assignee.
- Edit ticket status and notes through an accessible panel or dialog.
- Provide loading, empty, initial-load error, refresh error, retry, save success, and save error states.
- Support desktop and a 390 CSS-pixel mobile viewport.
- Render all fixture strings as text, including harmless HTML-like and formula-like sample content.
- In-memory changes may reset when the application restarts.

## Stack and runtime

- Next.js 16.4.x Active LTS; React 19.3.x; TypeScript.
- Local CSS styling; no remote fonts or stylesheet imports.
- Node.js 24 and 26 LTS support; npm and committed exact-version `package-lock.json`.
- Vitest, React Testing Library, Playwright with Chromium, and ESLint.
- No canary, beta, release-candidate, alpha, Git URL, or Create React App dependencies.

## Required defect progression

Retain a runnable, intentionally broken baseline with exactly these demonstration defects, then repair them on `main`:

| ID | Baseline behavior | Required repair |
| --- | --- | --- |
| BF-01 | Older slow response may overwrite a newer query. | Abort obsolete fetches and guard commits with a request generation or equivalent. Intentional aborts are not errors. |
| BF-02 | Rapid same-tick activation may issue duplicate updates. | Set a synchronous in-flight guard and expose pending/disabled state; release the guard on success and failure. |
| BF-03 | Date-only value may shift a day in a negative UTC offset. | Parse and validate calendar components; format without unintended UTC conversion; handle invalid values visibly. |
| BF-04 | Failed refresh may discard loaded data and lack retry. | Preserve loaded rows, announce a non-destructive error, and provide an accessible recovery action. |
| BF-05 | Desktop table causes document-level mobile overflow and obstructs edit access. | Use an intentional mobile presentation with field labels, priority/status meaning, keyboard access, and visible edit control. |

Do not add unrelated refactors or authentication, authorization, injection, credential, dependency, or remote-code-execution defects.

## Local deterministic scenarios

- `GET /api/tickets`: normal search and status filtering.
- `GET /api/tickets?scenario=empty`: empty results.
- `GET /api/tickets?scenario=stale&q=north`: hold the older response behind a local promise gate. Release it with `POST /api/tickets?release=stale` to reproduce a stale completion without wall-clock delays.
- `PATCH /api/tickets`: update an in-memory fixture and increment the local call counter.
- `POST /api/tickets`: inspect the update call counter.
- `GET /api/tickets?scenario=initial-error` and `?scenario=refresh-error`: fail once, then succeed after retry.
- `PATCH /api/tickets?scenario=save-error`: fail once, then accept a retry.
- `DELETE /api/tickets`: reset fixtures, counters, error scenarios, and the stale-response gate.

All scenario data and request handling remain local. No random values, timers, external calls, or network availability are used to order the scenario tests.

## Regression requirements

Component coverage must include latest-query-wins with out-of-order completion, silent intentional abort, same-tick duplicate prevention, failed-save retry, dates across UTC and a negative-offset named timezone, invalid dates, initial loading and error, empty state, refresh preservation and retry, search/status filtering, save success/failure messaging, inert HTML-like fixture content, and keyboard focus behavior.

Playwright coverage must include mobile overflow and edit access at 390 pixels, the deterministic local out-of-order and update-count scenarios, and at least one desktop edit flow. Browser checks must use local routes only.

## CI and local reporting

- Least-privilege GitHub Actions with `contents: read`.
- Node.js 24 and 26 matrix: `npm ci`, lint, type check, Vitest component tests, and production build.
- Node.js 26 browser job: install Chromium and run desktop/mobile Playwright tests.
- Report actual audit command results, test counts, screenshot viewport and image dimensions, browser errors, external requests, and any environment limitation.
- Hosted run [47479160122](https://github.com/CharlesClarkDev/web-app-bug-fix-case-study/actions/runs/47479160122) succeeded for the pre-remediation commit `81371805c9a2b879b6aa04d8f8bc72f1a4beb85f`. It predates the current uncommitted remediation and does not verify these changes.

## Accessibility, privacy, and claims

- Explicit labels, semantic desktop table headers, labeled mobile card fields, visible focus, non-color status meaning, live save/error messaging, and accessible dialog focus behavior.
- Synthetic organizations and names only; email-like values, if introduced, use `.example` or `.invalid`.
- No secrets, credentials, API keys, private data, or absolute local paths in committed files.
- No client, production, savings, conversion, uptime, performance, revenue, certification, or penetration-testing claims.
- No public repository, remote, push, publication, portfolio graphics, or Upwork materials in this local initial build.
