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
- Capture browser console errors and off-origin requests on edit and mobile paths.

Current browser suite: 8 passed and 2 viewport-specific cases skipped by design. GitHub-hosted execution remains pending; no remote is configured in this initial build.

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
