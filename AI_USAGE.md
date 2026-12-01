# AI usage

I designed this system and directed its implementation. Claude Code (model: Claude Opus 5.5, in
VS Code) generated the code, the tests and the drafts of the documents from my specification. I am
responsible for the result.

It covers both repositories:
[warehouse-management-api](https://github.com/Kalp-Shah9820/warehouse-management-api) and
[warehouse-management-ui](https://github.com/Kalp-Shah9820/warehouse-management-ui).

## My part

**1. Specification.** Before any code existed, I turned the brief into a technical specification for
the AI to follow. The main decisions in it:

| Area | What I specified |
|---|---|
| Architecture | Two repositories. Django REST Framework with token authentication, React with TypeScript, polling every 3 seconds. No WebSockets, Redis, Docker or microservices |
| Data model | Users with roles, locations, pallets, an append-only movement history, the shuttle, and daily occupancy snapshots |
| Database safeguards | One pallet per location, pallet number and barcode unique only while in stock, consistent status and location, valid quantity and battery |
| Simultaneous changes | One service layer for every stock change, with a transaction, row locks, and database errors turned into clear 409 answers |
| Permissions | Three permission classes in the API, mirrored in the UI, and a test matrix of every role and endpoint. Admins cannot lock themselves out |
| Occupancy history | Recorded days first, then sample days, then the previous value carried forward. Sample data is fixed and never overwrites recorded days |
| Demo data | Repeatable seeding without default passwords, and a separate, guarded reset |
| Interface | Text and icon besides colour, a name for each cell that screen readers can say, a side panel on desktop and a drawer on phones, no decorative animation |
| Browser tests | Real app and API, one worker, no retries, own test data that is cleaned up, no fixed waiting times, and the scenarios for each file |

**2. Process.** I split the work into 15 levels with a gate after each. The AI had to show real output
before claiming that something works, was not allowed to weaken a test to make it pass, and had to ask
before adding a dependency. I started each level, and I made every commit and push myself.

**3. Decisions along the way.** The AI proposed, I decided. For example:

- Unloading also checks *which* pallet is removed. Unloading by location alone could remove the wrong
  one if it was replaced while the confirmation was open. I had this added.
- A failed login is a 400, because the UI treats every 401 as an ended session.
- Unloading updates the shuttle too, which also keeps the saved occupancy right when operations happen
  at the same time. My specification had this only for loading.
- The connector between the form and validation libraries was added after the AI asked for approval.

**4. Deployment.** I created and configured the Neon database, the Render web service and the static
site, with allowed origins, the rewrite rule, demo accounts and secrets.

**5. Review.** I tested the hosted app by hand with all three roles, on desktop and phone. I read the
service layer, settings, session handling and load form line by line.

## What the AI did

It implemented the levels: project setup, models and seeding, accounts and permissions, stock
operations, hosting settings, the app frame, login, map, load and unload dialogs, shuttle, dashboard
and users pages, small screens, the Playwright suite, and a final check of the documents. It also ran
the verification below. It never committed or pushed.

## How the output was verified

- **Automated tests:** 188 API tests, on SQLite and on real Postgres, and 53 Playwright tests.
- **Breaking the code on purpose:** single rules were removed to see whether a test notices. Where
  none did, a test was added or the code was found to be unnecessary. The final Playwright suite
  caught all 13 changes made to copies of both repositories.
- **Simultaneous requests** against running servers on SQLite and Postgres.
- **Rehearsed deployment** with gunicorn on Linux and a Postgres server that accepts only TLS.
- **Screenshots** at several widths, because passing checks had missed visible problems.
- **A fresh clone** of both repositories, installed, seeded and tested the way the evaluation does it.
  Results, including a run that failed, are in [test-results/summary.md](test-results/summary.md).

## Corrections log

A selection of mistakes in the AI's output, or surprises, and how they were resolved. The complete
list is in the history of this file.

**Design and API**

- 2026-11-29: One token per user means that a logout test with a shared account breaks later tests. Such tests use temporary users.
- 2026-11-29: The database library's own SSL option would weaken a stricter `sslmode`. It is set by hand, with a test.
- 2026-11-30: Changing a demo password left old tokens valid in the specified steps. Seeding now deletes them, but only if the password really changed.
- 2026-11-30: The first error handling for loading raised unknown database errors from themselves. It re-raises the original.
- 2026-11-30: Connections closed by a sleeping database made half of the next requests fail when the connection check was switched off as a test. It is on.

**User interface**

- 2026-11-30: Double-clicking "Unload" sent two requests, so a successful unload looked like a failure. The dialog now keeps its own state instead of relying on the data library's.
- 2026-11-30: When someone else took the chosen destination, the select silently showed another one. It now stays chosen and is marked.
- 2026-11-30: A finishing logout on a slow connection could end a session started meanwhile. It showed only when the response body was delayed on purpose.
- 2026-11-30: The map's red and green look the same to people with red-green colour blindness when they touch in the chart. Measured, and replaced there by a lighter green.
- 2026-11-30: On phones every pallet number was cut to "DEMO-…", although all checks passed. A screenshot showed it.
- 2026-11-30: The keyboard focus was invisible in the title bar (blue on blue). The check had only asked whether an outline exists. It now compares pixels.
- 2026-11-30: The dashboard took 5.1 seconds to show changes by others. Every page now refreshes every 3 seconds.

**Tests and verification**

- 2026-11-30: Several tests passed for the wrong reason, because the database gave the same answer as the removed check. Breaking the code on purpose showed this, and the tests were made stricter.
- 2026-11-30: One of the AI's browser checks was hard-coded to pass, and one passed by coincidence. Both were replaced.
- 2026-11-30: Two verification runs were started at the same time by mistake. Their results were discarded and repeated.
- 2026-12-01: In the first fresh-clone run 2 of 53 tests failed, because the machine went to sleep. The power log confirmed it, and the complete run was repeated.

**Dependencies and deployment**

- 2026-11-30: TypeScript 7 and React Router 8 did not fit the linter and the Node.js version. Packages published within the last days were avoided.
- 2026-12-01: The hosting rule was a redirect instead of a rewrite, so `/login` led to "Page not found". Found by checking the hosted address, and corrected.

## Remaining uncertainty

- The Playwright suite was run on Windows with Chromium only. On Linux, the UI was installed, built
  and started, and the API was run with gunicorn, but the browser tests were not run there.
- A check of the focus after closing the drawer failed once and could not be reproduced.
- The hosted services were not load-tested. Free plans may sleep, restart or change their limits.
- Accessibility was checked with names, focus, contrast and keyboard, not with a screen reader.
- Packages were checked for valid signatures and known vulnerabilities, not read line by line.
