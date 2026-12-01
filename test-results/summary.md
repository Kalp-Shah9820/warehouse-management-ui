# Test results

Recorded on 2026-12-01. Every number is from an actual run.

## Browser tests (Playwright, Chromium)

A fresh clone of both repositories from GitHub, a new virtual environment, `npm install`, migrations,
`seed_demo` twice, both servers started, then `npm test` twice without seeding again.

- API commit `62a0861d92b4076145c8af87aabf91ea8f5b0f10`
- UI commit `2434ee5a485c36aa0787245e02cc946001dbbd79`. Later commits change documents only.
- Windows 11, Python 3.12.6, Node.js 22.19.0, SQLite, Playwright 1.65.1

| Run | Start (UTC) | Passed | Failed | Skipped | Flaky | Duration |
|---|---|---|---|---|---|---|
| 1 | 2026-12-01 12:26 | 53 | 0 | 0 | 0 | 3.9 min |
| 2 | 2026-12-01 12:30 | 53 | 0 | 0 | 0 | 5.8 min |

| File | Passed in run 1 | Passed in run 2 |
|---|---|---|
| `admin-users.spec.ts` | 5 | 5 |
| `auth.spec.ts` | 7 | 7 |
| `mobile.spec.ts` | 5 | 5 |
| `rbac.spec.ts` | 7 | 7 |
| `shuttle-dashboard.spec.ts` | 8 | 8 |
| `stock-operations.spec.ts` | 15 | 15 |
| `sync.spec.ts` | 1 | 1 |
| `warehouse-map.spec.ts` | 5 | 5 |
| **Total** | **53** | **53** |

After both runs, no errors were in the API's log, and neither clone had changed files. Retries are
turned off, so no failure is hidden by a repetition.

### Earlier run that failed

An earlier fresh-clone simulation on the same commits had 2 failed tests of 53 in its first run
(`rbac.spec.ts`: "sees Forbidden on /dashboard" and "/users") and none in its second. The errors were
`net::ERR_NETWORK_IO_SUSPENDED` and a browser that did not start within 180 seconds. The power log of
the machine shows that it went to sleep at 17:39:13 local time, and the two tests had started at
17:39:12 and 17:39:15. The complete simulation was therefore repeated from a new clone, with the
machine kept awake. That is the run recorded above.

### Does the suite notice mistakes?

Before it was committed, 13 rules were broken one at a time on copies of the repositories: 6 in the
API (for example, letting auditors load pallets) and 7 in the UI (for example, refreshing too slowly).
The suite failed all 13 times.

## API tests (Django)

| Database | Run | Passed | Failed | Skipped |
|---|---|---|---|---|
| SQLite | 188 | 182 | 0 | 6 |
| Postgres 18 over TLS | 188 | 188 | 0 | 0 |

The 6 skipped tests check simultaneous changes with real row locks, which SQLite does not have.

## Other checks

| Check | Result |
|---|---|
| UI on Linux (Ubuntu 24.04, Node.js 22.23.5): `npm install`, types, lint, build, `npm start` | Passed |
| API on Linux with gunicorn 27 and Postgres 16, with the host's environment variables | Passed |
| `python manage.py check --deploy` with hosted settings | No issues (3 silenced, with reasons in `settings.py`) |
| Hosted: health check, HTTPS redirect, allowed and refused origins, direct addresses | Passed |
| `npm audit` | 0 vulnerabilities |

## Known gaps

- The browser tests themselves were run on Windows with Chromium only.
- They were not run against the hosted services, because they change data there.
- No load test and no test with a screen reader.
