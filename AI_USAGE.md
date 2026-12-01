# AI usage

This file records how AI was used to build both repositories:
[warehouse-management-api](https://github.com/Kalp-Shah9820/warehouse-management-api) and
[warehouse-management-ui](https://github.com/Kalp-Shah9820/warehouse-management-ui).

## Tool

Claude Code (model: Claude Opus 5.5), used inside VS Code.

## How it is used

- The developer supplied a detailed specification with the requirements, design decisions and
  verification steps. The AI implements it one level at a time and stops after each level.
- The AI may run commands and edit files. It does not commit or push. The developer does both.
- The AI must run a command before claiming that something works.
- Passwords are kept in a file outside both repositories and are never printed or committed.

## What AI produced

| Level | Output |
|---|---|
| 0 | First draft of `DESIGN.md` and this file |
| 1 | Repository skeletons: ignore rules, environment examples, README stubs, version files |
| 2 | Django project, user model, settings, error format, health check and their tests |
| 3 | Warehouse models and constraints, grid migration, `seed_demo`, `reset_demo`, `evaluation.json` and their tests |
| 4 | Login, logout, permission classes, user administration, and the role × endpoint tests |
| 5 | Load and unload service, warehouse endpoints, dashboard figures, concurrency tests |
| 6 | Unload check for the expected pallet, hosted settings, deployment instructions |
| 7 | Vite app, theme, API client, page frame with navigation, server wake-up banner |
| 8 | Login page, session handling, protected routes, Forbidden page |
| 9 | Warehouse map with legend, details panel, 3-second refresh |
| 10 | Load and unload dialogs, form rules, success and error messages |
| 11 | Shuttle, dashboard (chart, history, stock, movements) and users pages |
| 12 | Error page, fixed first column in tables, checks at every screen size, UI deployment settings |
| 13 | Playwright suite: 53 tests in 8 files, with helpers and reports |

## Corrections log

Mistakes and surprises found along the way, one line each.

- 2026-11-29: Design: a failed login returning 401 would trigger the UI's "Session ended" redirect, so it returns 400 `INVALID_CREDENTIALS`.
- 2026-11-29: Design: the specification updated the shuttle only on load. Unload must update it too, otherwise concurrent operations could save a wrong occupancy snapshot.
- 2026-11-29: Design: DRF keeps one token per user, so a logout test using a shared demo account would break later tests. It needs its own temporary user.
- 2026-11-29: Design: barcodes cannot contain hyphens, so the `E2E-<timestamp>-<n>` test identifier is valid as a pallet number but not as a barcode.
- 2026-11-29: Design: Playwright empties its default output folder `test-results/` on every run, which would delete `test-results/summary.md`. Its output goes under `reports/` instead.
- 2026-11-29: Environment: on the Windows development machine `python3` is only a Microsoft Store placeholder, so local commands use `python` (3.12).
- 2026-11-29: Process: one large shell command meant to create every project file failed to parse and wrote nothing. The files were created individually instead.
- 2026-11-29: API: `dj_database_url`'s `ssl_require` option was not used, so that a stricter `sslmode` in `DATABASE_URL` is kept. A test covers it.
- 2026-11-30: Tests: the first full run took 266 seconds because each seed hashes passwords with the slow production hasher. A test-only runner with a fast hasher brought it to 23 seconds.
- 2026-11-30: Seeding: the specified steps would have left old tokens valid after a demo password change. `seed_demo` deletes them, but only when the password really changed, so re-seeding does not sign people out.
- 2026-11-30: Tests: the first weak-password examples (`passwordpassword`, `worker_worker`) are accepted by Django's validators, so the tests failed although the code was right. They were replaced by passwords Django rejects, and the test now also checks which rule rejected each one.
- 2026-11-30: Tests: removing the case-insensitive username check was not noticed, because the database fallback gives the same answer. A test for several errors at once now covers it.
- 2026-11-30: API: the first draft of the load error handling raised unknown database errors from themselves. It now re-raises the original error.
- 2026-11-30: Tests: the constraint tests only accepted SQLite's error text. They now accept both databases' names, so the whole suite also runs on Postgres.
- 2026-11-30: Tests: removing the "location occupied" check was not noticed, because the database constraint gives the same answer. A test that sends the same load twice now covers it.
- 2026-11-30: API: unloading by location alone could remove the wrong pallet if it was replaced while the confirmation was open. The developer approved an optional `pallet_number` check, answered with 409 `PALLET_MISMATCH`.
- 2026-11-30: Deployment: turning on HSTS made Django's deployment check report two more warnings. The new test caught it. They do not apply to a shared domain and are silenced with the reason.
- 2026-11-30: Deployment: Render's current default is Python 3.14, so `.python-version` is required to get 3.12.
- 2026-11-30: Verification: a script for a temporary TLS database continued after the server failed to start and stalled on timeouts. It was rewritten to stop at the first failure and always clean up.
- 2026-11-30: Dependencies: the newest TypeScript (7) is not supported by `typescript-eslint`, and React Router 8 needs a newer Node than the development machine has. TypeScript 6 and React Router 7 are used.
- 2026-11-30: UI: the keyboard focus outline had the same blue as the title bar, so it was invisible there. The automated check passed because it only looked for an outline. It now compares pixels, and the outline is white on the bar.
- 2026-11-30: UI: the navigation drawer slid in, although the specification rules out decorative animation. Drawers and dialogs now open at once.
- 2026-11-30: Verification: one browser check was hard-coded to pass. It was replaced by a real check that only the app and the API are contacted.
- 2026-11-30: Dependencies: the newest `@hookform/resolvers` had been published that same day. An older release (7.0.7) is used, because a compromised release is most likely to be found in its first days.
- 2026-11-30: UI: logging out with an expired token counted as an expired session, so on a slow connection the next user landed on the previous user's page. The first check did not show the problem. It appeared only once the response body was delayed.
- 2026-11-30: UI: on a slow connection, a finishing logout could also end a session started meanwhile. Logout now ends the session only if its token is still the current one.
- 2026-11-30: UI: loaded data was cleared both at login and at the end of a session, so a check could not tell whether either worked. The duplicate was removed and the check now looks for leftover data directly.
- 2026-11-30: Verification: nine browser checks failed although the app was right, because they looked before the page was drawn. They now wait for the page and measure how long it takes.
- 2026-11-30: UI: on phones every pallet number on the map was cut to "DEMO-…". All automated checks passed, and only looking at a screenshot showed it. Numbers now wrap onto two lines, and a check requires them to be readable.
- 2026-11-30: UI: map cells used the browser's button font, and the "Last updated" text was black instead of grey because this MUI version ignores the older `color` shortcut. Both were found by looking at screenshots.
- 2026-11-30: UI: a long pallet number made its row taller, so the map moved. Cells now have a fixed height.
- 2026-11-30: Verification: two runs that break the code on purpose were started at the same time by mistake, which made their results worthless. Every file was checked to be intact, and the script now refuses to run twice.
- 2026-11-30: Verification: a check that the map refreshes when the page becomes visible passed by coincidence. It now samples several moments of the polling cycle.
- 2026-11-30: Verification: one check of the focus after closing the drawer failed once and did not fail again in 116 further tries. The cause is unknown.
- 2026-11-30: UI: double-clicking "Unload" sent two requests. The first worked, and the refusal of the second was shown, so a successful unload looked like a failure. The data library reports "pending" too late to disable the button. The dialog now keeps that state itself.
- 2026-11-30: UI: when another user took the chosen destination, the select silently showed another option while the form kept the old value. The chosen location now stays in the list, marked as no longer free.
- 2026-11-30: UI: on a 320×568 screen the Load button was below the edge, because a form inside the dialog broke its scrolling layout.
- 2026-11-30: UI: the map's red and green, planned for the chart too, cannot be told apart with red-green colour blindness when they touch. Measured before building the chart, which uses a lighter green.
- 2026-11-30: UI: the chart library sorted the legend alphabetically, the opposite order of the bars, and its axis titles were larger than all other text. Both were found by looking at a screenshot.
- 2026-11-30: UI: on a 320 px screen the history table was 3 px too wide, which hid its last column. Measuring it showed that one long word was the cause.
- 2026-11-30: Dependencies: two packages that the chart library brings along had been published the day before. They were installed with a cut-off date, which selects slightly older releases.
- 2026-11-30: Verification: a browser tab crashed during a run. Measurements showed no leak or loop in the app. The likely cause is that the test script never closed its tabs while little memory was free. It now closes them.
- 2026-11-30: Verification: one check expected the API to report a weak password together with a taken username. The API checks the username first, so the expectation was wrong.
- 2026-11-30: UI: on phones, scrolling to a user's actions hid the username, so it was unclear whom they belonged to. The first column of tables now stays in place.
- 2026-11-30: UI: an unexpected answer from the API, or page code that could not be loaded, would have left an empty page. An error page with a Reload button now appears.
- 2026-11-30: UI: the dashboard refreshed every 5 seconds, so changes by others took 5.1 seconds to appear. Every page now refreshes every 3 seconds.
- 2026-12-01: Tests: one full run of the Playwright suite took 7.6 minutes, with the same tests taking 2 or 20 seconds. Comparing it with a later run (2.1 minutes) and the load of the machine showed that the machine was short of memory. No time limit was changed.
- 2026-12-01: Deployment: the hosting rule for the single-page app had been entered as a redirect instead of a rewrite, so `/login` led to "Page not found" after logging in. Checking the hosted address directly showed it.
