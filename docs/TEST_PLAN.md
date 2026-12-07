# Test plan

All tests use synthetic local fixtures or mocked same-origin fetch responses. They do not contact external services or use randomness or timing delays to order the scenarios.

## Component and utility tests

Run with `npm test` (Vitest and React Testing Library).

| Behavior | Coverage |
| --- | --- |
| Date-only behavior | Same output in UTC and America/New_York; impossible and malformed dates render explicitly as invalid. |
| Initial state | Loading, initial-load error, retry recovery, and empty results. |
| Search ordering | Deferred out-of-order responses prove the latest query wins; intentional abort does not become a user-facing error. |
| Filtering | Status selection and searching by ID, organization, and subject. |
| Refresh | A failed refresh keeps the prior rows and retry recovers. |
| Updates | Two same-tick submits make one request; pending state disables save; failure releases the guard; retry succeeds; success is announced. |
| Save/editor lifecycle | A save completion cannot close a newer editor or discard its draft; reopening the same ticket remains disabled until its in-flight save completes. |
| Refresh notice lifecycle | A successful subsequent search clears an obsolete refresh-failure notice. |
| Fixture rendering | HTML-like and formula-like strings remain inert text. |
| Keyboard access | Dialog receives focus, Escape closes it, and focus returns to its trigger. |

Current component suite: 14 tests.

## Browser tests

Run `npm run build` and then `npm run test:e2e` (Playwright with Chromium). The Playwright projects use 1440 × 1000 desktop and 390 × 844 mobile viewports.

- Desktop: edit a ticket, save its status and notes, and verify the changed row and success message.
- Mobile: assert viewport and document widths match at 390 pixels; check card labels, status, priority, visible edit action, and keyboard focus behavior.
- Local stale-response gate: hold the North request, return the newer Paper Kite result, release the old response, and verify it cannot replace the current list.
- Local update counter: dispatch same-tick submits and confirm exactly one PATCH and one counted update.
- Refresh failure: retain the prior rows and recover through the retry action.
- Save/editor race: hold a PATCH, close its editor, verify the same ticket stays guarded when reopened, then open a different ticket and ensure the first completion leaves that editor and draft intact.
- Refresh notice: after a refresh failure, make a successful search and verify the obsolete alert clears.
- Desktop edit coverage captures browser console errors, page errors, and off-origin requests. Mobile coverage captures browser console and page errors; it does not currently assert request origins.

Before this remediation, the browser suite had 8 passing tests and 2 viewport-specific skips. The added editor-session and stale-refresh-message regression cases run on both projects. The current local suite passes 12 tests and skips the 2 viewport-specific cases by design. Hosted run [47479160122](https://github.com/CharlesClarkDev/web-app-bug-fix-case-study/actions/runs/47479160122) succeeded for the prior audited commit `81371805c9a2b879b6aa04d8f8bc72f1a4beb85f`; it predates these local changes and does not verify them.

## Commands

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
git diff --check
```

Run the production server smoke check after build with `npm run start -- --hostname 127.0.0.1 --port 3008`, then request `/`, `/api/tickets`, and the local scenario endpoints. Stop only the server started for this repository after checking it.
