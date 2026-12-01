# Warehouse Management System

A warehouse of 5×5 locations: live map, loading and unloading of pallets, shuttle status, a
dashboard with 7 days of history, and user administration, for three roles. This repository is the
React and TypeScript interface. The Django REST Framework API has its own repository.

| | |
|---|---|
| **Hosted app** | https://warehouse-management-ui-htqk.onrender.com |
| **Log in** | https://warehouse-management-ui-htqk.onrender.com/login |
| **Hosted API** | https://warehouse-management-api-1liu.onrender.com ([health check](https://warehouse-management-api-1liu.onrender.com/health/)). It has no page at `/`, so a 404 there is normal |
| **Demo users** | `demo_admin`, `demo_auditor`, `demo_technician` (passwords are given separately) |
| **API repository** | https://github.com/Kalp-Shah9820/warehouse-management-api ([setup instructions](https://github.com/Kalp-Shah9820/warehouse-management-api/blob/277ee78a551f22cb45a19a49b1b84943cf9d158c/README.md)) |
| **Design decisions** | [DESIGN.md](DESIGN.md) |
| **How AI was used** | [AI_USAGE.md](AI_USAGE.md) |
| **Test results** | [test-results/summary.md](test-results/summary.md) |

The hosted API runs on a free plan and sleeps after 15 minutes without visitors. The first page then
takes up to a minute, and the app shows a message meanwhile.

## Requirements

- Node.js 22.13 or newer (see `.nvmrc`), for this repository
- Python 3.12, for the API

## Run locally

**1. The API**, in its own terminal. On Windows with Git Bash, activate with
`. .venv/Scripts/activate` instead.

```bash
git clone https://github.com/Kalp-Shah9820/warehouse-management-api.git
cd warehouse-management-api
python -m venv .venv && . .venv/bin/activate
pip install -r requirements.txt

# Choose the demo passwords. They have no default.
export EVAL_ADMIN_USERNAME=demo_admin EVAL_ADMIN_PASSWORD="<admin-password>"
export EVAL_AUDITOR_USERNAME=demo_auditor EVAL_AUDITOR_PASSWORD="<auditor-password>"
export EVAL_TECHNICIAN_USERNAME=demo_technician EVAL_TECHNICIAN_PASSWORD="<technician-password>"

python manage.py migrate --noinput
python manage.py seed_demo
python manage.py runserver 127.0.0.1:8000 --noreload
```

**2. The app**, in another terminal:

```bash
git clone https://github.com/Kalp-Shah9820/warehouse-management-ui.git
cd warehouse-management-ui
npm install
npm start
```

Open http://127.0.0.1:5173. By default the app uses the API at `http://127.0.0.1:8000`, and the
API accepts the app from that address, so no other settings are needed.

To use another address or port:

```bash
HOST=127.0.0.1 PORT=4321 VITE_API_BASE_URL=http://127.0.0.1:8765 npm start
```

The API must then list the app's address in its `CORS_ALLOWED_ORIGINS`
(here `http://127.0.0.1:4321`). If the port is taken, the app does not start.

## Using it

Log in as `demo_admin`, `demo_auditor` or `demo_technician`, with the passwords set when seeding.

| Page | Address | Roles |
|---|---|---|
| Log in | `/login` | Everyone |
| Warehouse | `/` | All roles |
| Shuttle | `/shuttle` | All roles |
| Dashboard | `/dashboard` | Auditor, admin |
| Users | `/users` | Admin |

Other roles see "Forbidden" on a page that is not theirs. The API checks the role as well.

The map refreshes every 3 seconds while its page is visible, so changes by other users appear
within 5 seconds. Select a location to see its details: beside the map on wide screens, in a
drawer from the bottom on narrow ones.

Technicians and admins can also change the stock:

- **Load:** choose **Load pallet** above the map, or **Load here** in the details of a free
  location. Only free locations are offered as a destination.
- **Unload:** choose **Unload** in the details of an occupied location and confirm.

The other pages:

- **Shuttle:** identifier, status, battery and last operation.
- **Dashboard:** occupied and free locations now and over the past 7 days (chart and table), the
  searchable stock, and the last 10 movements.
- **Users:** create users, change their role, reset their password, deactivate and reactivate them.
  Admins can be created only with the API's `seed_demo` or `createsuperuser` command.

The shuttle and dashboard refresh every 3 seconds, like the map.

## Commands

| Command | What it does |
|---|---|
| `npm start` | Development server |
| `npm run build` | Checks types and writes the production files to `dist/` |
| `npm run typecheck` | Checks types only |
| `npm run lint` | Checks the code with ESLint |
| `npm test` | Runs the browser tests, see [Tests](#tests) |

## Environment variables

| Variable | Default | Purpose |
|---|---|---|
| `HOST` | `127.0.0.1` | Address of the development server |
| `PORT` | `5173` | Port of the development server |
| `VITE_API_BASE_URL` | – | API address, first choice |
| `REACT_APP_API_BASE_URL` | – | API address, if the one above is not set |
| `API_BASE_URL` | `http://127.0.0.1:8000` | API address, if neither of the above is set |

They can also be put in a `.env` file: [.env.example](.env.example) is a template. For the same
name, a variable set in the shell wins over the file. An empty variable counts as not set. The
order of the three API names comes first, so `VITE_API_BASE_URL` in `.env` wins over
`API_BASE_URL` in the shell. `npm run build` writes the API address into the files, so it must be
set when building.

## Source layout

| Path | Contents |
|---|---|
| `src/api/` | Requests to the API, its types, and the data hooks |
| `src/auth/` | The session, protected pages and what each role may do |
| `src/layout/` | The frame around every page |
| `src/pages/` | One file per page |
| `src/components/` | Parts used by the pages |
| `src/utils/` | Date formatting and showing the API's errors in forms |
| `src/theme.ts` | Colours and fonts |
| `e2e/` | Browser tests |

## Tests

The Playwright tests use the running app and the running API, with a real database. They do not
start either of them. `npm test` needs no input and ends with exit code 0 only if every test passed.

> Run them against a local database only. They load and unload pallets and create users.

1. Start the API and the app, as described in [Run locally](#run-locally).
2. In a third terminal, in this repository, set the same six `EVAL_*` variables and run:

   ```bash
   npx playwright install chromium     # only the first time
   export UI_BASE_URL=http://127.0.0.1:5173 API_BASE_URL=http://127.0.0.1:8000
   npm test
   ```

Latest result: **53 of 53 passed**, twice in a row on a fresh clone (3.9 min and 5.8 min, 2026-12-01). Details, including failed runs, are in
[test-results/summary.md](test-results/summary.md).

| Variable | Purpose |
|---|---|
| `UI_BASE_URL`, or `BASE_URL` | Address of the app |
| `API_BASE_URL` | Address of the API |
| `EVAL_<ROLE>_USERNAME`, `EVAL_<ROLE>_PASSWORD` | The seeded accounts. `<ROLE>` is `ADMIN`, `AUDITOR` or `TECHNICIAN` |
| `PLAYWRIGHT_JSON_OUTPUT_FILE` | The full JSON report. Default: `reports/playwright-results.json` |

A missing variable, a wrong password or a server that does not answer stops the run with a message
that names it. Besides the JSON report there is an HTML report (`npx playwright show-report`). Traces
and screenshots of failed tests are in `reports/artifacts/`. They can contain the passwords typed
into the login form, so they are not committed.

| File in `e2e/` | What it covers |
|---|---|
| `auth.spec.ts` | Login per role, failed logins, logout, ended sessions |
| `warehouse-map.spec.ts` | Every cell against the API, legend, details, lost connection |
| `stock-operations.spec.ts` | Loading, unloading, wrong input, duplicates, conflicts, double click, lost answer |
| `rbac.spec.ts` | What each role may do, in the app and in the API |
| `sync.spec.ts` | A change in one browser appears in another within 5 seconds |
| `shuttle-dashboard.spec.ts` | Shuttle, current numbers, 7-day history, chart, stock search |
| `admin-users.spec.ts` | Creating, deactivating, roles, passwords, no self-lockout |
| `mobile.spec.ts` | All pages at 390×844 |

The tests can be repeated without seeding again. They use their own pallets (`E2E-…`), unload them
afterwards and never touch others. Users they create (`e2e_…`) are deactivated, because the app does
not delete users.

## Deployment

The UI is a static site. These settings are for a Render **Static Site**:

| Setting | Value |
|---|---|
| Branch | `main` |
| Root Directory | (empty) |
| Build Command | `npm install --include=dev && npm run build` |
| Publish Directory | `dist` |
| Environment variable | `VITE_API_BASE_URL` = the API's address, such as `https://<api-host>` |
| Redirects/Rewrites | Source `/*`, destination `/index.html`, action **Rewrite** |

- The API address is written into the files when building. After changing it, build again.
- `--include=dev` is needed because the build tools are development dependencies, which npm skips
  when `NODE_ENV` is `production`.
- The action must be **Rewrite**. Without the rule, opening or reloading `/login` or `/dashboard`
  gives a 404. With a redirect, the app opens at `/index.html`, which is not one of its pages.
- `.nvmrc` selects Node.js 22.

Afterwards, set `CORS_ALLOWED_ORIGINS` on the API to the address of the UI, without a slash at the
end. Until then the browser blocks every request to the API.

## Known limitations

- The hosted API sleeps when nobody uses it, and needs up to a minute to wake up.
- Login attempts are not rate limited, and tokens do not expire by themselves.
- Logging out ends all sessions of that user, because there is one token per user.
- An admin whose role was changed can become an admin again only from the command line.
- The tests run on Chromium only. The suite was run on Windows, not on Linux or macOS.

More limitations, trade-offs and deferred work are in [DESIGN.md](DESIGN.md).

