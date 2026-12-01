# Design: Warehouse Management System

| Part | Repository |
|---|---|
| API (Django REST Framework) | https://github.com/Kalp-Shah9820/warehouse-management-api |
| UI (Vite, React, TypeScript) | https://github.com/Kalp-Shah9820/warehouse-management-ui |

## 1. What the system does

The warehouse is a 5×5 grid, columns A–E and rows 1–5. `A1` is the transfer point, where
pallets enter and leave. It never stores a pallet. The other 24 cells are storage locations
that hold at most one pallet each. One shuttle moves pallets between A1 and storage.

- **Load:** a pallet is built at A1, then the shuttle moves it to a free storage location.
- **Unload:** the shuttle brings a pallet back to A1 and it leaves stock. There is no
  separate tray-clearing step.

### Roles

| Capability | ADMIN | AUDITOR | TECHNICIAN |
|---|:-:|:-:|:-:|
| Map, pallet details, shuttle page | ✓ | ✓ | ✓ |
| Load and unload | ✓ | – | ✓ |
| Dashboard, movement history | ✓ | ✓ | – |
| Manage users | ✓ | – | – |

The API enforces these rules. The UI repeats them to hide what a user cannot do, but hiding a
button is never the protection.

## 2. Architecture

```
Browser (React SPA) ── HTTPS + JSON, "Authorization: Token …" ──> Django REST API ──> SQLite or Postgres
```

- The UI and API are separate repositories and deploy separately. The API allows the UI's
  origin through CORS.
- SQLite is used locally (file set by `SQLITE_PATH`). Hosted Postgres is used when
  `DATABASE_URL` is set.
- The map polls `GET /api/locations/` every 3 seconds. That meets the 5-second visibility
  requirement with one plain GET, so there is no WebSocket server to run or reconnect.

### Backend layout

| App | Responsibility |
|---|---|
| `config` | Settings, root URLs, error format (`exceptions.py`) |
| `accounts` | Custom user model, login and logout, permission classes, user administration |
| `warehouse` | Locations, pallets, movements, shuttle, snapshots, dashboard |
| `core` | Health check |

All stock changes made by users go through `warehouse/services.py`. Views only validate input,
call a service and serialise the result, so locking and business rules live in one place.

### Frontend layout

| Folder in `src/` | Responsibility |
|---|---|
| `api` | The only code that calls the API: requests, errors, types and data hooks |
| `auth` | The session, protected pages, and what each role may do (mirroring the API) |
| `layout` | Title bar and navigation around every page |
| `pages`, `components` | What the user sees |

Every failed request becomes one `ApiError` with the API's code and field messages, including
when the server cannot be reached. Reads are retried after a lost connection or a server error.
Loads and unloads never are, because the first attempt may have worked.

A 401 ends the session only if the token that was sent is still the current one. A slow request
from before a new login cannot end the new session.

## 3. Data model

| Model | Fields | Constraints enforced by the database |
|---|---|---|
| `User` | Django user + `role` | Username unique, ignoring case |
| `Location` | `code`, `column`, `row`, `kind` (TRANSFER, STORAGE) | `code` unique |
| `Pallet` | `pallet_number`, `barcode`, `product_name`, `quantity`, `status` (STORED, UNLOADED), `location`, `loaded_at/by`, `unloaded_at/by` | One pallet per location. `pallet_number` and `barcode` unique among STORED pallets. `quantity ≥ 1`. STORED has a location, UNLOADED has none |
| `StockMovement` | `pallet`, `type` (LOAD, UNLOAD), `from_location`, `to_location`, `performed_by`, `created_at` | None beyond foreign keys. Append-only by convention: no endpoint edits or deletes rows |
| `Shuttle` | `identifier`, `status` (IDLE, BUSY, CHARGING, MAINTENANCE, OFFLINE), `battery_percent`, `last_operation_at`, `updated_at` | `identifier` unique. Battery between 0 and 100 |
| `OccupancySnapshot` | `date`, `occupied`, `free`, `capacity` (24), `source` (SAMPLE, RECORDED) | `date` unique. `occupied + free = capacity` |

Uniqueness applies only to STORED pallets, so a pallet number can be used again after the
pallet has been unloaded while its history is kept.

```
User ──< Pallet        (loaded_by, unloaded_by)      Location ──< Pallet         (location, at most one)
User ──< StockMovement (performed_by)                Location ──< StockMovement  (from, to)
Pallet ──< StockMovement                             Shuttle, OccupancySnapshot: no relations
```

Users, locations and pallets that appear in the stock history cannot be deleted (`PROTECT`).

## 4. API

Every error has the same shape:

```json
{"error": {"code": "LOCATION_OCCUPIED", "message": "…", "fields": {}}}
```

`fields` maps input names to messages, so the UI can show errors next to the right input.

| Method | Path | Access | Purpose |
|---|---|---|---|
| GET | `/health/` | Public | 200 when the app and database are ready, otherwise 503 |
| POST | `/api/auth/login/` | Public | Username and password in, token and user out |
| POST | `/api/auth/logout/` | Any role | Delete the current token |
| GET | `/api/auth/me/` | Any role | Current user and role |
| GET | `/api/locations/` | Any role | All 25 locations, each with its pallet or `null` |
| GET | `/api/locations/{code}/` | Any role | One location |
| GET | `/api/pallets/?status=&search=` | Any role | List and search pallets |
| POST | `/api/operations/load/` | Technician, admin | Load a pallet |
| POST | `/api/operations/unload/` | Technician, admin | Unload a location |
| GET | `/api/shuttle/` | Any role | Shuttle identifier, status, battery |
| GET | `/api/dashboard/summary/` | Auditor, admin | Capacity, occupied, free, utilisation, 7-day history, last 10 movements |
| GET | `/api/movements/?limit=` | Auditor, admin | Movement history |
| GET | `/api/users/` | Admin | List users |
| POST | `/api/users/` | Admin | Create an auditor or technician |
| PATCH | `/api/users/{id}/` | Admin | Change `role` or `is_active` |
| POST | `/api/users/{id}/set-password/` | Admin | Reset a password and end that user's session |

### Request bodies

```json
// POST /api/operations/load/
{"pallet_number": "P-1002", "barcode": "8901234567890", "product_name": "Bearings", "quantity": 40, "location_code": "B2"}

// POST /api/operations/unload/
// pallet_number is optional: the pallet the user expects to find there
{"location_code": "B2", "pallet_number": "P-1002"}
```

### Input rules

Text is trimmed. Pallet number and barcode are then converted to upper case.

| Field | Rule |
|---|---|
| `pallet_number` | `^[A-Z0-9-]{3,32}$` |
| `barcode` | `^[A-Z0-9]{4,64}$` (no hyphens) |
| `product_name` | 1–120 characters |
| `quantity` | Whole number, 1–100000 |
| `location_code` | Must exist. To load, it must also be a free storage location |

### Error codes

| HTTP | Code | When |
|---|---|---|
| 400 | `VALIDATION_ERROR` | Input breaks a rule above, including an unknown location code or malformed JSON |
| 400 | `TRANSFER_POINT` | Trying to store at, or unload from, A1 |
| 400 | `SELF_LOCKOUT` | An admin tries to deactivate or demote themselves |
| 400 | `INVALID_CREDENTIALS` | Login failed, for any reason |
| 401 | `NOT_AUTHENTICATED` | Missing, invalid or revoked token |
| 403 | `PERMISSION_DENIED` | The role does not allow this action |
| 404 | `NOT_FOUND` | No such record in the URL |
| 409 | `LOCATION_OCCUPIED` | The destination already holds a pallet |
| 409 | `DUPLICATE_PALLET` | That pallet number is already in stock |
| 409 | `DUPLICATE_BARCODE` | That barcode is already in stock |
| 409 | `LOCATION_EMPTY` | Nothing to unload there |
| 409 | `PALLET_MISMATCH` | Unload named a pallet, but the location now holds another one |
| 400 | `BAD_REQUEST` | Request refused before reaching a view, such as an unknown host name |
| 405 | `METHOD_NOT_ALLOWED` | Wrong HTTP method on an API endpoint |
| 415 | `UNSUPPORTED_MEDIA_TYPE` | Request body is not JSON |
| 500 | `SERVER_ERROR` | Unexpected failure |
| 503 | `NOT_READY` | `/health/` only: the database does not answer or is not migrated |

Failed login is a 400 rather than a 401 because the UI treats every 401 as "your session
ended" and redirects to the login page. The message is the same for a wrong password, an
unknown user and an inactive user, so it does not reveal which usernames exist.

## 5. Key decisions

### Two users acting on the same cell

Load and unload each run in one database transaction and lock the location row with
`select_for_update()`. The second request waits, then sees the new state and gets a 409.

SQLite has no row locks and Django ignores `select_for_update()` there. Instead, each SQLite
transaction takes the database's single write lock when it starts (`IMMEDIATE`), so one change
waits for another. The database constraints in section 3 are the final guarantee on both. A
constraint failure is translated into the matching 409 code.

### Unloading the pallet the user saw

Another user may replace the pallet in a cell while a confirmation dialog is open. Unload
therefore accepts the expected `pallet_number`. It is compared while the location is locked, and
a different pallet gives 409 `PALLET_MISMATCH` without changing anything. The field is optional,
so a client that only knows the location can still unload.

### Warehouse map

- The map asks for all locations every 3 seconds while its page is visible, stops while it is
  hidden, and asks at once when it becomes visible again. Changes by others were measured to
  appear after at most about 3 seconds.
- If refreshing fails, the last known map stays on the page with a warning and the time of its
  data. It recovers by itself.
- Only the code of the selected location is remembered. Its details come from the newest data, so
  an open details panel follows the map.
- Every cell shows a text and an icon besides its colour, and is a real button with a name such as
  "B2, occupied, pallet P-1002".
- Cells have a fixed height, so the map does not move when pallets come and go.
- Quantities are shown without separators, exactly as the API sends them. Dates are shown in the
  user's own time zone, although the API stores UTC.

### Loading and unloading in the UI

- The load form checks the same rules as the API before sending anything, and sends normalised
  values. The two were compared with 255 inputs: the form accepts nothing that the API refuses. It
  is stricter for a few unusual ways to write a quantity, such as `+1` or `1_000`.
- Errors that name an input are shown at that input. Others are shown above the form. What was
  typed is kept.
- If another user takes the chosen destination, it stays chosen and is marked "no longer free",
  instead of silently becoming another location.
- The unload confirmation keeps naming the pallet it was opened for and sends its number, so it
  cannot remove a pallet that replaced it.
- A double click sends one request. The buttons are disabled in the same step as the first click.
- If no answer arrives, nobody knows whether the operation was done. The dialog says so, the map is
  refreshed, and nothing is repeated automatically. Trying again is safe: a load is refused because
  its location is taken, and an unload because its pallet is gone.
- Clicking beside the load dialog does not close it, so typed data is not lost by accident.

### Dashboard in the UI

- The chart stacks occupied and free locations per day. The table below it has the same numbers, so
  no value depends on the chart, its colours or a tooltip.
- The chart does not use the map's green. A colour-vision simulation showed that it cannot be told
  apart from the red by people with red-green colour blindness (difference 3, at least 8 is needed).
  A lighter green reaches 11. The map can keep its colours because every cell has a text and an icon.
- Days are shown as the API counts them, in UTC. Without that, users west of Greenwich would see
  every day shifted by one.
- If refreshing fails, the last numbers stay with a warning. The summary and the stock fail and
  recover independently.
- The stock is searched in the browser, because at most 24 pallets are in stock.
- The dashboard's code is loaded when it is first opened. Its chart library is more than a third of
  the app, and technicians never need it.

### User administration in the UI

- Your own row has no role or activation button, because the API refuses both.
- Only AUDITOR and TECHNICIAN can be chosen. Changing an admin's role warns that it cannot be given
  back in the app.
- Resetting your own password logs you out, and the dialog says so beforehand.
- The password rules checked in the form are only the length. The others are checked by the API, and
  its messages are shown at the input.

### Daily occupancy history

- A day's value is the occupancy after the last stock change of that day, in UTC.
- Every load and unload updates today's snapshot in the same transaction.
- A day without a snapshot had no stock change, so it carries the previous value forward and
  is marked `CARRIED`. If there is no earlier snapshot at all, the value is 0 occupied and 24
  free.
- Today is always counted live from the pallet table.
- `seed_demo` fills any of the past six days that has no snapshot, using a fixed pattern
  marked `SAMPLE`. A fresh database therefore always shows the same chart. It never overwrites
  a `RECORDED` day. The UI shows which days are samples.

Both operations update the single shuttle row before counting pallets. That row therefore
serialises them on Postgres: without it, two loads to different cells at the same moment could
each miss the other's uncommitted pallet and save a count that is one too low.

### Authentication

- DRF tokens are used instead of cookies because the UI and API are on different origins.
- The token is kept in `localStorage`, so it survives a refresh. The cost is that any script
  injected into the page could read it.
- DRF allows one token per user. Logging out in one browser therefore ends that user's
  sessions everywhere. Resetting a password or deactivating a user also deletes the token.
- The browser stores only the token. The user and role are always asked from the API, so editing
  `localStorage` cannot change the role. They are asked again when the window regains focus.
- When a session ends, all loaded data is removed from memory, so the next user cannot see it.
- After an expired session the user returns to the page they were on. After a deliberate logout
  the next user starts on the map.
- Logout waits for the API (at most 5 seconds) before showing the login page. Otherwise a quick
  new login would get the same token, which the late logout would then delete. If the API cannot
  be reached, the user is logged out on this device only and the token stays valid on the server.
- Logging in or out in one tab reloads the other tabs, so they never show another user's session.
- A role change applies to the user's next request, because the role is read from the database
  each time and is not stored in the token.
- Only `role` decides what a user may do. Django's `is_staff` and `is_superuser` grant nothing,
  and demoting an admin clears them.
- Usernames created through the API are ASCII, because SQLite ignores case only for ASCII
  letters while Postgres does so for all.

### No Django admin site

The UI uses only the token API. Editing stock in Django admin would bypass the service layer,
its locks and the movement history, so admin and sessions are not installed.

### Hosting

The API is hosted as a Render web service with Neon Postgres, the UI as a Render static site. One gunicorn process with 4
threads fits the free plan's memory and needs only 4 database connections. Neon closes
connections when it sleeps, so each connection is checked before use (`conn_health_checks`).
Without that check, the first request on every closed connection fails. The exact settings are
in the API README.

### Small screens and failures in the UI

- Checked at widths of 320, 375, 768 and 1280 pixels, and on a phone held sideways (667×375). No
  page scrolls sideways. Wide tables scroll inside their own box, with the first column fixed, so it
  stays clear which row a button belongs to.
- If a page cannot be drawn, or its code can no longer be loaded after a new version was deployed, a
  message with a Reload button appears. The navigation keeps working.

### Removing access

Users are deactivated, not deleted, so movement history keeps showing who did what.

## 6. Assumptions

1. An operation completes immediately. The shuttle's status and battery are shown from the
   database but do not block an operation, because the brief does not simulate movement.
2. Admins are created only from the command line (`seed_demo`, or Django's
   `createsuperuser`). The API can create and assign AUDITOR and TECHNICIAN only. One admin may
   change another admin, but cannot deactivate or demote themselves.
   Because AUDITOR and TECHNICIAN are the only roles it can assign, an admin who is demoted can
   only be made an admin again from the command line.
3. Capacity is fixed at 24 and dates are in UTC.
4. Case and surrounding spaces are not significant in pallet numbers and barcodes.
5. `/api/pallets/` without `status` returns stored and unloaded pallets, newest first. Lists
   are capped at 200 rows instead of paginated, since at most 24 pallets are in stock at once.
   Older unloaded pallets can still be found by searching.
6. A pallet cannot be moved directly between two storage cells. It must be unloaded and
   loaded again.

## 7. Known limitations

- Tokens do not expire on their own.
- Login attempts are not rate limited.
- On the free hosting plan the API sleeps after 15 minutes without traffic, and the next request
  takes about a minute.
- If two admins demote or deactivate each other at the same moment, no admin may be left. Running
  `seed_demo` restores one.
- Running `seed_demo` again after a gap writes `SAMPLE` values for past days that have no
  snapshot. Without it those days would carry the real value forward.
- When a drawer closes, the component library returns the focus a moment before it makes the page
  visible to screen readers again, and Chromium logs a warning about it. The final state is right.
- Browser tests leave behind deactivated `e2e_*` users, because users are never deleted.
- The API reports an unknown location, or a weak password, only after the other fields are valid. The
  forms make this rare, because they offer only existing locations and check most rules themselves.
- The health check reads the database. If the database is unreachable for long, the host restarts
  the API although a restart does not help.

## 8. Trade-offs

| Decision | Gain | Cost |
|---|---|---|
| Polling every 3 seconds instead of WebSockets | No extra server, nothing to reconnect, meets the 5 seconds | A request per open page every 3 seconds, even if nothing changed |
| Token in `localStorage` instead of a cookie | Works across the two origins without CSRF handling | A script injected into the page could read it |
| One token per user (DRF's own) | Nothing to build, a password reset ends every session at once | Logging out on one device logs out all of them |
| Deactivating instead of deleting users | History stays complete | Old users stay in the list |
| Rules in the service layer and again in the database | No bug or race can put two pallets in one location | Some rules exist twice |
| Rules checked in the form and again in the API | Immediate messages, and safety | They must be kept the same. A test compared them |
| SQLite locally, Postgres hosted | No database server needed for evaluation | Row locks can only be tested on Postgres (six tests) |
| No Django admin | Nobody can bypass the stock rules | Corrections need the command line |
| Occupancy stored per day instead of derived from movements | Simple and fast to read, can be seeded | Must be updated with every change |

## 9. Deferred work

- Rate limiting of logins and expiring tokens, one per device.
- Editing the shuttle's status, and blocking operations while it is offline or empty.
- Moving a pallet directly between two locations.
- A page for the complete movement history. The API has it (`/api/movements/`), the app shows the
  last ten.
- Paging and searching in the list of users.
- Making someone an admin in the app, and guarding against the last admin losing the role.
- Running the browser tests on Firefox, WebKit, Linux and in continuous integration.

## 10. Tests

- **API:** Django tests for seeding, the role × endpoint matrix (401 and 403), load and unload
  including failures, pallet number reuse, snapshots and the health check.
- **UI:** Playwright on Chromium against the running app and API, covering login, map, stock
  operations, role rules, two-browser sync, shuttle, dashboard, user administration and a phone
  screen.

How the browser tests are built:

- **Real system.** Nothing is mocked. Only two tests interfere with the network, to lose an answer
  or the connection. What the app shows is compared with what the API reports.
- **One after the other, without retries.** They share one warehouse, and a test that passes only
  sometimes should be visible.
- **Own data.** Each test creates the pallets and users it needs through the API, so none depends on
  another or on the state of the warehouse. A fixture unloads the pallets after each test, also
  after a failed one.
- **Shared logins.** Each role is logged in once, and its token is reused. Tests that log out or end
  a session use their own user, because the API has one token per user.
- **No fixed waiting times.** Tests wait for what a user would see.
