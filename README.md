# AppTrack

A job application tracker with a Kanban board, built with the MERN stack
(MongoDB + Mongoose, Express, React + Vite, Node).

## Screenshots

All screenshots use the fictional sample data from `npm run seed`.

**Board:** one coloured column per status, the stats bar, red labels on due follow-ups, and the
signed-in user with a Log out button in the top bar

![Kanban board with six status columns, a stats bar and the account menu](docs/board.png)

| Login | Edit modal with status history |
| --- | --- |
| ![Login screen](docs/login.png) | ![Edit job modal showing the status history timeline](docs/modal.png) |

**Follow-up filter:** only jobs whose follow-up is due

![Board filtered to jobs whose follow-up is due](docs/follow-up-filter.png)

## Features

- **Accounts** — register and log in with email and password. Each user only sees their own jobs.
  The top bar shows who is signed in and has a Log out button
- One column per status: Wishlist, Applied, Assessment, Interview, Offer, Rejected
- Each column shows its job count and has an "Add job" button that preselects that status
- Drag and drop cards between columns (`@hello-pangea/dnd`). The move shows immediately and is
  saved to the database; if saving fails, the card moves back and an error appears
- Status dropdown in the edit form, so cards can be moved without dragging
- Add, edit and delete jobs in a modal
- Search by company or role
- **Sort** by newest first, company A-Z, or follow-up date
- **Export to CSV** — downloads all jobs as a properly quoted CSV file that opens cleanly in Excel
  and Google Sheets, even when notes contain commas or quotes. The file starts with a UTF-8 BOM so
  Excel shows accented characters correctly, and cells starting with `=`, `+`, `-` or `@` get a `'`
  prefix so they can't run as spreadsheet formulas
- **Import from CSV** — upload a file in the export's format to add jobs in bulk. Each row is
  validated like a normal job; invalid rows are skipped and listed by row number
- **Stats bar** — total jobs, applied, progress rate (share of applied jobs now in Assessment,
  Interview or Offer), interviews and offers
- **Follow-up filter** — click "Follow-ups due" in the stats bar to show only jobs whose follow-up
  is due; click again to show all
- **Status history** — every status change is recorded with its date and shown as a timeline in
  the edit modal
- Cards show role, company (letter avatar), location, applied date, follow-up date, tags and a job
  link; a red "Follow-up due" label appears when the follow-up date is today or earlier
  (not shown for Offer or Rejected)
- Validation on both client and server
- Deleting asks for confirmation in an in-app dialog (Cancel has focus, Escape closes it)
- CSV import skips rows that duplicate an existing job (same company and role, ignoring case)

### Security

- Passwords are hashed with bcrypt; the hash is never sent to the client
- Sessions use a JWT in an `httpOnly`, `SameSite=Lax` cookie (`Secure` when
  `NODE_ENV=production`), so page scripts can't read it. Sessions last 7 days
- Every job query is scoped to the logged-in user; another user's job id returns 404
- Login and register are limited to 20 attempts per 15 minutes per IP, and the whole API to 300
  requests per minute
- Security headers from `helmet`; JSON bodies limited to 100 KB and CSV imports to 1 MB
- Login gives the same error for an unknown email and a wrong password

## Technologies used

| Area | Technology | Used for |
| --- | --- | --- |
| Frontend | React 19, Vite 8 | UI components and the dev server/build |
| | @hello-pangea/dnd | Dragging cards between columns |
| | Plain CSS | All styling (no UI library) |
| Backend | Node.js, Express 5 | REST API; Express 5 passes async errors to the central error handler |
| Database | MongoDB, Mongoose 9 | Storage, schemas and validation |
| Auth and security | bcryptjs, jsonwebtoken, cookie-parser | Password hashing and JWT sessions in an httpOnly cookie |
| | helmet, express-rate-limit, cors | Security headers, rate limits, allowed origin |
| Testing | node:test, Supertest, mongodb-memory-server | API tests against an in-memory database |
| | Vitest, Testing Library, jsdom | Client component and flow tests |
| Tooling | dotenv | Loading `server/.env` |

## Setup and installation

Requirements: Node.js 20+ and a MongoDB instance (local or Atlas).

```bash
git clone https://github.com/Swarup-Valvi/AppTrack.git
cd AppTrack

# API
cd server
npm install
cp .env.example .env      # then set MONGO_URI and JWT_SECRET
npm run seed              # optional: demo account with fictional sample jobs

# Client
cd ../client
npm install
```

The seed script is safe to run again. It also upgrades data from before accounts existed: jobs
without an owner are given to the demo account, and jobs without a status history get one entry
with their current status.

### Environment variables

| Variable | Where | Purpose |
| --- | --- | --- |
| `PORT` | server | API port (default 5001) |
| `MONGO_URI` | server | MongoDB connection string (required) |
| `JWT_SECRET` | server | Long random string for signing login tokens (required), e.g. `openssl rand -hex 32` |
| `NODE_ENV` | server | Set to `production` to mark the cookie `Secure` (HTTPS only) |
| `AUTH_RATE_LIMIT` | server | Login/register attempts per 15 minutes per IP (default 20) |
| `API_RATE_LIMIT` | server | API requests per minute per IP (default 300) |
| `CLIENT_ORIGIN` | server | Allowed CORS origin (default `http://localhost:5173`) |
| `VITE_API_URL` | client | API base URL; leave empty to use the dev proxy |

## Running the app

Start the API and the client in two terminals:

```bash
cd server && npm run dev   # API on http://localhost:5001 (restarts on file changes)
cd client && npm run dev   # app on http://localhost:5173
```

Open http://localhost:5173 and create an account. If you ran the seed, you can also log in as
`demo@apptrack.test` with the password `demo-password`.

In development, Vite proxies `/api` to `http://localhost:5001`, so the client needs no
configuration.

> The API defaults to port 5001 because macOS uses port 5000 for AirPlay Receiver.

### Production build

```bash
cd client && npm run build   # static files in client/dist
cd server && npm start       # API without file watching
```

Set `NODE_ENV=production` on the server so the login cookie is marked `Secure`. If the client and
API are deployed separately, set `VITE_API_URL` in `client/.env` before building and
`CLIENT_ORIGIN` in `server/.env` (used for CORS). Serve them from the same site (for example
`app.example.com` and `api.example.com`), because the login cookie is `SameSite=Lax`.

To run the tests, see [Testing](#testing).

## Architecture

```
server/
  src/
    server.js            connects to MongoDB, starts the HTTP server
    app.js               Express app (middleware + routes), exported for tests
    constants.js         statuses and tag limits
    seed.js              demo account, sample jobs, upgrade of older data
    models/              Job (schema, validation, status history hook) and User (password hashing)
    controllers/         authController (register, login, logout, me) and jobController
                         (list/search, get, create, update, delete, CSV export/import)
    utils/csv.js         CSV cell quoting, formula guard and parser
    routes/              authRoutes (with rate limit) and jobRoutes
    middleware/          requireAuth (reads the cookie), id validation, 404 and central error handler
  test/
    setup.js             in-memory MongoDB and a logged-in test agent
    auth.test.js         accounts, cookies, tokens, rate limit, headers
    jobs.test.js         jobs API, CSV, status history, per-user isolation
client/
  src/
    App.jsx              shows the login screen or the board, based on the session
    api.js               fetch wrapper (sends the cookie; a 401 returns to the login screen)
    constants.js         statuses with column colours
    utils.js             date helpers, tag parsing, client-side validation
    components/          AuthPage, BoardPage (jobs state, optimistic moves with rollback), Sidebar, AccountMenu,
                         TopBar, ImportButton, StatsBar, Board, Column, JobCard, JobModal,
                         StatusHistory, ConfirmDialog, Field
    test/                Vitest + Testing Library tests
```

### API

| Method | Path | Description |
| --- | --- | --- |
| POST | `/api/auth/register` | Create an account (`{ email, password }`, password 8–72 characters) and log in |
| POST | `/api/auth/login` | Log in; sets the session cookie |
| POST | `/api/auth/logout` | Clear the session cookie |
| GET | `/api/auth/me` | The logged-in user, or 401 |
| GET | `/api/jobs?search=&sort=` | List jobs, optionally filtered by company or role and sorted (`newest`, `company`, `followup`) |
| GET | `/api/jobs/export.csv` | Download all jobs as a CSV file |
| POST | `/api/jobs/import` | Import jobs from CSV text (`Content-Type: text/csv`, max 500 rows / 1 MB). Returns `{ imported, skipped: [{ row, errors }] }` |
| GET | `/api/jobs/:id` | Get one job |
| POST | `/api/jobs` | Create a job |
| PUT | `/api/jobs/:id` | Update a job (partial updates allowed, e.g. `{ "status": "Offer" }`) |
| DELETE | `/api/jobs/:id` | Delete a job |

All `/api/jobs` routes need a login and only see the user's own jobs.

Errors are JSON: `{ "message": "...", "errors": { "field": "..." } }`. Validation errors and
malformed ids or JSON return 400, a missing or invalid session returns 401, an email that's
already registered returns 409, too many attempts return 429, oversized payloads return 413, missing jobs and unknown routes
return 404, and anything unexpected returns 500. Express 5 forwards errors from async handlers to
the central error handler, so the controllers don't need try/catch.

### Validation rules

- `company` and `role`: required, max 100 characters
- `status`: one of the six statuses (default Wishlist)
- `jobLink`: empty or starting with `http://` / `https://`
- `tags`: at most 5, each at most 20 characters
- `notes`: max 2000 characters
- Unknown fields in the request body are ignored
- `statusHistory` and the job's owner are managed by the server and can't be set by clients
- `email`: required, valid format, unique (case-insensitive); `password`: 8–72 characters

## Testing

```bash
cd server && npm test     # API: 40 tests
cd client && npm test     # client: 16 tests
```

**API** tests use `node:test` and Supertest against an in-memory MongoDB
(`mongodb-memory-server`), so no database setup is needed. The first run downloads a MongoDB
binary. They cover:

- Accounts: register, login, logout, duplicate email (409), email and password validation, the
  `httpOnly` cookie, forged and expired tokens, the login rate limit (429), and helmet headers
- Per-user isolation: another user can't list, read, update, delete or export your jobs, and a
  job's owner can't be changed
- Create, defaults, validation (required fields, status enum, empty-string status, tags, link)
- List, search, sort (newest, company, follow-up date)
- Update, invalid status on update, delete
- CSV export with commas and quotes in fields, UTF-8 BOM, and formula neutralising
- CSV import (valid and invalid rows, multi-line cells, missing columns, duplicates) and an
  export → import round trip
- Status history on create and on status changes, and that clients can't set it
- Oversized JSON body rejection (413), invalid and missing ids, unknown routes

**Client** tests use Vitest and Testing Library with a mocked `fetch`. They cover form validation,
tag parsing, the follow-up due date, the stats bar and its filter toggle, the job modal (errors,
preselected status, status history), the confirm dialog, and the login flow (login screen, wrong
password, register validation, board after login, delete confirmation).

## Known limitations

- Card order within a column isn't saved; cards follow the selected sort option (newest, company or
  follow-up date). A saved manual order would conflict with those sort options
- Drag and drop and the rollback after a failed move aren't covered by automated tests, because
  jsdom can't simulate dragging; check them by hand in the browser
- Search uses a case-insensitive regex, which is fine for one person's jobs but would need a text
  index for much larger data
- Stats and the follow-up filter count the jobs currently loaded, so they follow the search box
- No password reset or email verification
- Status history for jobs created before it existed starts at their status when the seed script
  upgraded them; earlier changes weren't recorded

## AI development experience

Claude Code built the first version. I then used the Code0 VS Code extension
to plan and carry out these changes, approving its plan first.

| Task | How Code0 helped | What I verified | Outcome |
|---|---|---|---|
| CSV export | Added the endpoint and button | Opened the exported file; commas in notes stayed in one column | Working CSV export |
| Sort option | Added API sorting and a picker | Switched each sort option and checked the card order | Sort by newest, company or follow-up date |
| Security review | Led to a JSON body size limit | Ran the server tests | Oversized requests are rejected |
| Invalid status tests | Added tests for invalid updates | Ran the server tests and saw them pass | Invalid statuses are covered |
