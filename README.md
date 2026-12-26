# NEXOPS Lite

A focused MERN cloud operations and incident management console for logging, tracking, and resolving operational incidents.

## Purpose

Small engineering and operations teams often track outages and latency spikes across ad-hoc chat threads, losing visibility into severity, affected services, and resolution state. **NEXOPS Lite** provides a single-pane workflow backed by MongoDB with operator authentication so teams can sign in, review live KPIs and distribution breakdowns, log incidents through an accessible side panel, and move records cleanly through `Open`, `Investigating`, and `Resolved`.

## Features

**Live (Authenticated, MongoDB-backed)**
- Operator registration, sign-in, and session restore with salted `scrypt` password hashing and HMAC-SHA256 bearer tokens (`POST /api/auth/register`, `POST /api/auth/login`, `GET /api/auth/me`)
- Protected incident API routes requiring `Authorization: Bearer <token>` (`GET /api/incidents`, `POST /api/incidents`, `PATCH /api/incidents/:id`)
- Automatic frontend bearer-token attachment and `401` expired-session handling (clears stored token and returns the user to Sign-in with a clear notice)
- **Overview** dashboard with an asymmetric live incident summary (`Active incidents`, `Critical open`, `Total logged`, `Resolved`), prominent **Recent incidents** table (newest first), and full-width **Distribution** breakdown (`By status` and `By severity`) — all derived strictly from live MongoDB records
- **Incidents** management view where the live table is the primary content and incident creation opens inside an accessible **Report incident** side panel (bottom sheet on mobile) with focus trapping, `Escape`/backdrop close, and focus restoration
- Inline status updates between `Open`, `Investigating`, and `Resolved` with explicit loading, empty, search-empty, success, and error states (plus **Retry** and **Refresh**)
- Client-side search across title, service, severity, status, and date with contextual placeholders, a clear button, and filtered counts (`X of Y`)
- Collapsible midnight navigation sidebar separating live **Operations** modules from read-only **Preview · Static** modules

**Preview (Static sample data)**
- **Services** page (`Service Health` card) — read-only static preview
- **Deployments** page (`Deployment History` card) — read-only static preview

Both preview pages are grouped under a dedicated **Preview · Static** section in the sidebar and labeled **Preview** in page headers and cards. Neither page is backed by MongoDB or backend API routes.

## Architecture

```mermaid
flowchart LR
    UI["React + TypeScript (Vite)<br/>http://localhost:5173"] -->|Axios JSON + Bearer Token| API["Express 5 REST API<br/>http://localhost:5000"]
    API -->|requireAuth middleware| INC["/api/incidents"]
    API --> AUTH["/api/auth"]
    INC -->|Mongoose ODM| DB["MongoDB"]
    AUTH -->|Mongoose ODM| DB
```

```text
NEXOPS-Lite/
├── client/                              # React 19 + TypeScript + Vite frontend
│   ├── src/
│   │   ├── api/
│   │   │   ├── auth.ts                  # Login, register, /me, session clear helpers
│   │   │   ├── client.ts                # Axios instance, Bearer interceptor, 401 handler
│   │   │   └── incidents.ts             # Typed incident API helpers
│   │   ├── components/
│   │   │   ├── AuthView.tsx             # Split midnight orbital + white form auth screen
│   │   │   ├── BrandMark.tsx            # Geometric NEXOPS mark
│   │   │   ├── IncidentDistribution.tsx # Live status & severity breakdown panel
│   │   │   ├── IncidentsTable.tsx       # Responsive table & mobile card list
│   │   │   ├── PreviewPanel.tsx         # Static Services & Deployments previews
│   │   │   ├── ProfileMenu.tsx          # Operator popover & sign-out trigger
│   │   │   ├── ReportIncidentDialog.tsx # Accessible report side panel / bottom sheet
│   │   │   └── StatusBanner.tsx         # Inline error, success, and neutral banners
│   │   ├── styles/
│   │   │   ├── tokens.css               # Midnight, porcelain, and cobalt tokens
│   │   │   ├── base.css                 # Reset and shared form/button primitives
│   │   │   ├── auth.css                 # Authentication screen layout
│   │   │   └── app.css                  # Shell, summary band, table, and drawer styles
│   │   ├── App.tsx                      # App state, routing shell, and views
│   │   └── main.tsx                     # Entry point
│   └── .env.example                     # Frontend env var placeholder
├── server/                              # Express 5 + Mongoose 9 backend
│   ├── config/db.js                     # MongoDB connection helper
│   ├── middleware/auth.js               # Shared Bearer token verification middleware
│   ├── models/
│   │   ├── Incident.js                  # Incident schema & validation rules
│   │   └── User.js                      # Operator user schema (passwordHash hidden)
│   ├── routes/
│   │   ├── auth.js                      # /api/auth/register, /login, /me
│   │   └── incidents.js                 # Auth-protected GET, POST, PATCH /api/incidents
│   ├── tests/
│   │   ├── auth.test.js                 # Auth utility & route tests
│   │   └── incidents.test.js            # Incident validation, 401 & CRUD route tests
│   ├── utils/auth.js                    # scrypt hashing & HMAC token sign/verify
│   ├── server.js                        # Express app setup & DB-first startup
│   └── .env.example                     # Backend env var placeholders
├── docs/screenshots/                    # README screenshots
├── .gitignore                           # Excludes .env, node_modules, dist, logs
└── README.md
```

## Tech Stack

- **Frontend:** React 19, TypeScript, Vite, Axios, Lucide React
- **Backend:** Node.js (v20+; tested on v22+), Express 5, Mongoose 9, CORS, dotenv, Node `crypto` (`scrypt` + HMAC-SHA256)
- **Database:** MongoDB (Atlas or local)
- **Testing & Quality:** Node.js built-in test runner (`node --test`), ESLint, TypeScript (`tsc -b`)

## Prerequisites

- Node.js `>= 20`
- npm
- A MongoDB connection string (Atlas cluster or local MongoDB instance)

## Local Setup

1. **Clone the repository**
   ```bash
   git clone <your-public-repo-url>
   cd NEXOPS-Lite
   ```

2. **Install dependencies**
   ```bash
   npm install --prefix server
   npm install --prefix client
   ```

3. **Configure environment variables**

   Copy the example files and fill in your own local values (do **not** commit real `.env` files):

   - Backend (`server/.env`, based on [server/.env.example](server/.env.example)):
     ```env
     PORT=5000
     NODE_ENV=development
     MONGODB_URI=mongodb+srv://<username>:<password>@<cluster-url>/<database-name>?retryWrites=true&w=majority
     AUTH_SECRET=<replace-with-a-strong-random-secret>
     ```

   - Frontend (`client/.env`, optional — defaults to `http://localhost:5000`, based on [client/.env.example](client/.env.example)):
     ```env
     VITE_API_BASE_URL=http://localhost:5000
     ```

## Running & Testing

Start the backend and frontend in separate terminals:

**Backend**
```bash
npm run dev --prefix server    # development with nodemon (http://localhost:5000)
# or
npm start --prefix server      # production-style Node startup
```

**Frontend**
```bash
npm run dev --prefix client    # Vite dev server (http://localhost:5173)
```

**Tests, lint, and build**
```bash
# Backend auth, model & API route tests (mocked Mongoose calls — no DB writes)
npm test --prefix server

# Frontend lint and production build
npm run lint --prefix client
npm run build --prefix client
```

## API Reference

Base URL: `http://localhost:5000`

| Method | Route | Auth | Description | Success Status | Error Statuses |
| --- | --- | --- | --- | --- | --- |
| `GET` | `/` | Public | Health check | `200` | — |
| `POST` | `/api/auth/register` | Public | Create operator account (`name`, `email`, `password`) | `201` (`{ token, user }`) | `400`, `409`, `500` |
| `POST` | `/api/auth/login` | Public | Sign in with email and password | `200` (`{ token, user }`) | `400`, `401`, `500` |
| `GET` | `/api/auth/me` | Bearer | Verify bearer token and return current user | `200` (`{ user }`) | `401`, `500` |
| `GET` | `/api/incidents` | Bearer | List all incidents sorted newest first (`createdAt: -1`) | `200` (array) | `401`, `500` |
| `POST` | `/api/incidents` | Bearer | Create a new incident | `201` (created doc) | `400`, `401`, `500` |
| `PATCH` | `/api/incidents/:id` | Bearer | Update an incident's `status` | `200` (updated doc) | `400`, `401`, `404`, `500` |

### Incident Schema
- `title` (`string`, required, trimmed, max 120 chars)
- `service` (`string`, required, trimmed)
- `severity` (`Low` | `Medium` | `High` | `Critical`, default `Medium`)
- `status` (`Open` | `Investigating` | `Resolved`, default `Open`)
- `createdAt`, `updatedAt` (Mongoose timestamps)

### Example Requests

Sign in to obtain a bearer token:
```bash
curl -X POST http://localhost:5000/api/auth/login \
  -H "Content-Type: application/json" \
  -d '{"email":"operator@example.com","password":"<your-password>"}'
```

Create an incident (authenticated):
```bash
curl -X POST http://localhost:5000/api/incidents \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer <token>" \
  -d '{"title":"Checkout API latency spike","service":"Payment Service","severity":"Critical","status":"Open"}'
```

Update incident status (authenticated):
```bash
curl -X PATCH http://localhost:5000/api/incidents/<incident-id> \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer <token>" \
  -d '{"status":"Investigating"}'
```

## Known Limitations

- **Services and Deployments are static previews:** They display sample read-only data and are not backed by MongoDB or backend routes.
- **No per-user ownership or RBAC enforcement:** Any authenticated operator can view, create, and update all incident records; role-based permissions are not enforced yet.
- **Local fallback signing secret:** If `AUTH_SECRET` is omitted from `server/.env`, `server/utils/auth.js` derives a SHA-256 fallback key from `MONGODB_URI` (or a static string). Always set a strong random `AUTH_SECRET` in production.
- **No full-edit or delete UI:** Incident workflows support creation, listing, search filtering, and inline status updates (`Open` / `Investigating` / `Resolved`).
- **Mocked DB in automated backend tests:** Backend unit and route tests mock Mongoose methods rather than starting an ephemeral MongoDB instance.
- **No automated frontend test suite:** Frontend verification relies on ESLint, TypeScript (`tsc -b`), Vite production builds, and manual browser checks.
- **Permissive local CORS:** `cors()` is configured without origin restrictions for local development and should be locked down to deployed origins in production.
- **No `localStorage` CSRF/XSS hardening beyond standard React escaping:** Tokens are stored in `localStorage` rather than `HttpOnly` cookies.

## Screenshots

Captured from the running application (relative paths under `docs/screenshots/`):

### Sign in
![NEXOPS Lite sign-in screen](docs/screenshots/auth-signin.png)

### Overview (Live)
Asymmetric live incident summary derived from MongoDB records above the prominent **Recent incidents** table.
![NEXOPS Lite overview dashboard](docs/screenshots/overview.png)

### Incidents (Live)
Live incident list ordered newest first with inline status controls and **Preview · Static** navigation separated in the sidebar.
![NEXOPS Lite incidents table](docs/screenshots/incidents-table.png)

### Report incident dialog (Live)
Accessible slide-over dialog (bottom sheet on mobile) opened by **Report incident**, preserving validation, focus trapping, and MongoDB persistence.
![NEXOPS Lite report incident side panel](docs/screenshots/report-incident-dialog.png)

### Services *(Preview screen — static sample data, not a live integration)*
Read-only preview screen displaying sample service health rows.
![NEXOPS Lite services preview screen](docs/screenshots/service.png)

### Deployments *(Preview screen — static sample data, not a live integration)*
Read-only preview screen displaying sample deployment version history.
![NEXOPS Lite deployments preview screen](docs/screenshots/deployment.png)

## Code0 Activities

I attempted to run four Code0 reviews covering incident form validation, status updates, backend test coverage, and dashboard counts. Code0 reported “Not logged in · Please run /login,” but `/login` was unavailable in this environment. No Code0 reviews were completed.
