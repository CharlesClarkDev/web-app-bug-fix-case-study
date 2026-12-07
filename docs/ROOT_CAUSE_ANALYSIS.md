# Root-cause analysis

The five findings below describe only the fictional baseline implementation in this repository.

## BF-01 — Request completion was treated as request currency

The baseline started a fetch for each query and committed every successful response. The code had no cancellation and no current-request check, so completion order—not the search box’s latest value—determined what rows appeared. The repair aborts the prior request and checks a generation number before committing either rows or errors. Abort failures exit without changing error state.

## BF-02 — Rendered state was the only submission guard

The baseline used rendered `saving` state to disable the submit button after an asynchronous step. Two same-turn submit events could both observe the pre-save state and issue requests before React committed the disabled state. The repair adds the editor session to `saveInFlight.current` synchronously before awaiting. It retains `savingTickets` for visible pending feedback and clears both guards on success and failure.

## BF-03 — A calendar date was parsed as a timestamp

`new Date('YYYY-MM-DD')` represents midnight UTC. Formatting that instant in a timezone west of UTC can show the preceding local date. The repair accepts only a four-digit year, two-digit month, and two-digit day; verifies the constructed UTC components match the input; and formats with `timeZone: 'UTC'`. Invalid values remain visible as `Invalid date` rather than silently shifting.

## BF-04 — Refresh replaced known-good state with failure state

The baseline cleared the current rows when a request failed and used one generic error state for both initial load and later refresh. That discarded useful data and gave the user no way to recover in place. The repair distinguishes initial failure from refresh failure. It only reports an initial error before any successful load; after data exists, a failed refresh leaves those rows in state and exposes a retry notice.

## BF-05 — A wide table was retained at a narrow viewport

The baseline table had a desktop minimum width and no mobile presentation. At 390 pixels, the document expanded beyond the viewport, pushing the final action outside the readily visible area. The repair switches to ticket cards below the breakpoint and labels all fields directly. The semantic table remains on desktop.

## Scope control

The repair keeps the local API, fixture fields, and application purpose. It does not introduce a backend, authentication, unrelated feature work, performance claims, or production claims. The API scenarios use promise gates and one-shot fixture failures so the reproduction order is controlled by test actions rather than clocks or random data.

## Additional asynchronous safeguards

A save can finish after its editor has been closed and another ticket's editor opened. The completion now updates or closes the dialog only when it belongs to the active editor session. Pending writes are also tracked by ticket ID so reopening the same ticket cannot start a competing write before the first completes; a different ticket remains editable. The post-save refresh uses the latest search/filter callback.

A successful later query or refresh clears an obsolete refresh-failure notice. Failed refreshes still preserve the displayed rows and keep the retry action available.
