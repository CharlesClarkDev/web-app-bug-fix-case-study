# Defect report

All records, organizations, application behavior, and observations below belong to a fictional local demonstration. No client or production system is represented.

## Baseline

The deliberately broken baseline is commit `ec31f06b08ddbddcd85cd543d2c9a5c591df4c53`. Its source includes only the five defects listed here. It can be inspected with `git show <full-sha>` and compared with the fixed branch using `git diff <full-sha>..main`.

Start the baseline in a temporary worktree, then run `npm ci` and `npm run dev`. Use a browser at a 390-pixel viewport for BF-05. All steps use local handlers and synthetic data.

## BF-01 — Stale search results

**Reproduction:** Open `/?demo=stale`, search for `North`, then search for `Paper Kite`. The local API holds the North response behind a release gate. Once Paper Kite appears, release the old response from the browser console:

```js
fetch('/api/tickets?release=stale', { method: 'POST' })
```

**Observed:** The search box retains `Paper Kite`, but the older North response replaces the result with Northstar Paper Co. The route gate makes the order explicit and does not depend on elapsed time.

**Expected:** Only results for the current query remain visible.

**Correction and regression:** The fixed component aborts superseded requests and checks a monotonically increasing request generation before writing visible state. A deferred-response test resolves the newer response first and the old response last. A separate test confirms an intentional abort produces no user-facing alert.

## BF-02 — Duplicate update

**Reproduction:** Open a ticket in the baseline and dispatch two submit events in one JavaScript turn, which exercises the same-tick gap before the state-driven disabled button appears:

```js
const form = document.querySelector('.dialog');
const submit = () => form.dispatchEvent(new Event('submit', { bubbles: true, cancelable: true }));
submit();
submit();
```

Observe two `PATCH /api/tickets` requests in the browser Network panel. After both responses, `POST /api/tickets` reports the counted update calls:

```js
fetch('/api/tickets', { method: 'POST' }).then((response) => response.json())
```

**Observed:** Two submissions produce `updateCalls: 2`.

**Expected:** One user activation produces one update request.

**Correction and regression:** An editor-session ref guard is set synchronously before the first `await`, with a per-ticket guard preventing competing writes to the same ticket. The visible button is disabled while that ticket is saving. Component and browser checks dispatch same-tick submissions and assert one request; the additional delayed-completion race and retry behavior are covered by the browser suite and [root-cause analysis](ROOT_CAUSE_ANALYSIS.md).

## BF-03 — Date-only shift

**Reproduction:** Open the baseline with a browser timezone override of `America/New_York`; inspect ticket `SQ-1842`, whose fixture date is `2026-11-28`.

**Observed:** The baseline formats the parsed instant as Nov 27, 2026.

**Expected:** A date-only value retains its calendar date, Nov 28, 2026, in every timezone.

**Correction and regression:** The fixed formatter validates year, month, and day components, constructs a UTC calendar value, and uses an explicit UTC formatting zone. Tests compare UTC and America/New_York and confirm malformed or impossible dates render as `Invalid date`.

## BF-04 — Destructive refresh error

**Reproduction:** Open `/?demo=refresh-error`. Initial load succeeds. Select **Refresh** once.

**Observed:** The failed refresh clears all rows and leaves a generic error without a retry control.

**Expected:** Keep the last successful rows available, describe the failed refresh, and offer a retry.

**Correction and regression:** Initial-load and refresh errors have separate states. Refresh failure preserves the current list, announces the message, and shows **Retry refresh**. The local scenario fails once and then succeeds; component and browser checks cover both outcomes.

## BF-05 — Mobile overflow and edit access

**Reproduction:** Open the baseline at a 390 × 844 CSS-pixel viewport and inspect the document width or scroll horizontally.

**Observed:** `document.documentElement.scrollWidth` measures 867 pixels against a 390-pixel viewport. The fixed-width table is clipped and its far-right edit action is difficult to reach.

**Expected:** No document-level horizontal overflow; all ticket fields and edit access remain available without shrinking table text.

**Correction and regression:** Below the mobile breakpoint, the table is replaced by labeled cards with explicit Organization, Subject, Priority, Requested, and Assignee fields, visible status text, and a full-width edit action. Playwright verifies 390-pixel document width, field presence, and an operable edit dialog.

## Evidence images

- [Baseline mobile, 390 × 844](screenshots/mobile-before.png)
- [Fixed mobile, 390 × 844](screenshots/mobile-after.png)
- [Fixed desktop, 1440 × 1000](screenshots/desktop-after.png)
- [Refresh error and retry, 1440 × 1000](screenshots/refresh-error.png)
