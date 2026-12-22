# AppTrack

A job application tracker with a Kanban board, built with the MERN stack
(MongoDB + Mongoose, Express, React + Vite, Node).

## Screenshots

<!-- Replace each path below with an actual screenshot, e.g. docs/board.png -->

| Board view | Add / Edit modal |
| --- | --- |
| ![Kanban board](docs/board.png) | ![Job modal](docs/modal.png) |

| CSV export | Sort picker |
| --- | --- |
| ![CSV export button in top bar](docs/export.png) | ![Sort dropdown](docs/sort.png) |

## Features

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
- JSON body size limit (100 KB) to prevent oversized payloads

## Setup

Requirements: Node.js 20+ and a MongoDB instance (local or Atlas).

```bash
# API
cd server
npm install
cp .env.example .env      # then set MONGO_URI
npm run seed              # optional: adds fictional sample jobs if the board is empty
npm run dev               # http://localhost:5001

# Client (in a second terminal)
cd client
npm install
npm run dev               # http://localhost:5173
```

In development, Vite proxies `/api` to `http://localhost:5001`, so the client needs no
configuration. For a separate deployment, set `VITE_API_URL` in `client/.env` and
`CLIENT_ORIGIN` in `server/.env` (used for CORS).

> The API defaults to port 5001 because macOS uses port 5000 for AirPlay Receiver.

### Environment variables

| Variable | Where | Purpose |
| --- | --- | --- |
| `PORT` | server | API port (default 5001) |
| `MONGO_URI` | server | MongoDB connection string (required) |
| `CLIENT_ORIGIN` | server | Allowed CORS origin (default `http://localhost:5173`) |
| `VITE_API_URL` | client | API base URL; leave empty to use the dev proxy |

## Architecture

```
server/
  src/
    server.js            connects to MongoDB, starts the HTTP server
    app.js               Express app (middleware + routes), exported for tests
    constants.js         statuses and tag limits
    seed.js              inserts fictional sample jobs into an empty database
    models/Job.js        Mongoose schema and validation rules
    controllers/         request handlers (list/search, get, create, update, delete, CSV export/import)
    utils/csv.js         CSV cell quoting, formula guard and parser
    routes/jobRoutes.js  maps URLs to controllers
    middleware/          id validation, 404 handler, central error handler
  test/jobs.test.js      API tests
client/
  src/
    App.jsx              state, data loading, optimistic moves with rollback
    api.js               fetch wrapper for the REST API
    constants.js         statuses with column colours
    utils.js             date helpers, tag parsing, client-side validation
    components/          Sidebar, TopBar (search, sort, import, export), ImportButton, StatsBar,
                         Board, Column, JobCard, JobModal, StatusHistory, Field
```

### API

| Method | Path | Description |
| --- | --- | --- |
| GET | `/api/jobs?search=&sort=` | List jobs, optionally filtered by company or role and sorted (`newest`, `company`, `followup`) |
| GET | `/api/jobs/export.csv` | Download all jobs as a CSV file |
| POST | `/api/jobs/import` | Import jobs from CSV text (`Content-Type: text/csv`, max 500 rows / 1 MB). Returns `{ imported, skipped: [{ row, errors }] }` |
| GET | `/api/jobs/:id` | Get one job |
| POST | `/api/jobs` | Create a job |
| PUT | `/api/jobs/:id` | Update a job (partial updates allowed, e.g. `{ "status": "Offer" }`) |
| DELETE | `/api/jobs/:id` | Delete a job |

Errors are JSON: `{ "message": "...", "errors": { "field": "..." } }`. Validation errors and
malformed ids or JSON return 400, oversized payloads return 413, missing jobs and unknown routes
return 404, and anything unexpected returns 500. Express 5 forwards errors from async handlers to
the central error handler, so the controllers don't need try/catch.

### Validation rules

- `company` and `role`: required, max 100 characters
- `status`: one of the six statuses (default Wishlist)
- `jobLink`: empty or starting with `http://` / `https://`
- `tags`: at most 5, each at most 20 characters
- `notes`: max 2000 characters
- Unknown fields in the request body are ignored
- `statusHistory` is managed by the server and can't be set by clients

## Testing

```bash
cd server
npm test
```

The tests use `node:test` and Supertest against an in-memory MongoDB
(`mongodb-memory-server`), so no database setup is needed. The first run downloads a MongoDB
binary. They cover:

- Create, defaults, validation (required fields, status enum, empty-string status, tags, link)
- List, search, sort (newest, company, follow-up date)
- Update, invalid status on update, delete
- CSV export with commas and quotes in fields, UTF-8 BOM, and formula neutralising
- CSV import (valid and invalid rows, multi-line cells, missing columns) and an export → import
  round trip
- Status history on create and on status changes, and that clients can't set it
- Oversized JSON body rejection (413)
- Invalid and missing ids, unknown routes

## Known limitations

- No authentication: everyone using the same API shares one board
- Card order within a column isn't saved; cards are sorted by the selected sort option
- Client components have no automated tests; the UI was checked by building it
- Search runs on the server with a case-insensitive regex, which is fine for a personal board
  but would need a text index at scale
- Jobs created before status history was added start with an empty history; their earlier
  statuses can't be recovered
- CSV import adds new jobs only; it doesn't detect duplicates or update existing jobs
- Stats and the follow-up filter use the jobs currently loaded, so they follow the search box
- Deleting asks for confirmation with the browser's `confirm` dialog
- No rate limiting or security headers (Helmet) — add these before deploying publicly
