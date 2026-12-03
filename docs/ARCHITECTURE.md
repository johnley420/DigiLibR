# Architecture — Phases 1–4

## Request flow

```text
React page
  → typed service
  → centralized Axios client
  → Express request ID, Helmet, CORS, rate limiter, parsers
  → role-specific router
  → authentication / role gate
  → validator
  → controller
  → service
  → model / parameterized SQL
  → MariaDB pool
```

Controllers translate HTTP input/output. Services contain business logic and transaction coordination. Models own database queries. Validators define accepted input. Middleware handles shared HTTP and authorization concerns. No module should put raw SQL into React or turn `server.ts` into a feature controller.

## Stack

- React 19, TypeScript, Vite 7, Tailwind CSS 4, React Router 7, Axios, Lucide, and Sonner.
- Recharts powers the Student, Admin, and Super Admin database-driven dashboard analytics.
- Node.js, Express 5, TypeScript, MariaDB Connector/Node.js, Zod, Helmet, CORS, cookie-parser, and express-rate-limit.
- bcrypt, jsonwebtoken, Multer, and Nodemailer are used for authentication, private PDF uploads/streaming, and SMTP announcement delivery.
- npm workspaces with one committed lockfile and independent frontend/backend packages.

Express 5 forwards rejected async controller promises to the centralized error handler. ESM backend imports use `.js` extensions so both `tsx` development and compiled Node execution work.

## Current API contracts

| Endpoint | Current behavior |
| --- | --- |
| `GET /api/health` | `200`, process liveness only; no database connection needed. |
| `GET /api/health/ready` | `200` only after runtime-account connectivity and schema verification; sanitized `503` on connection failure or incomplete/changed migrations. |
| `GET /api/auth/session` | Bootstraps CSRF and returns the current verified user, expiration, and auth availability. |
| `POST /api/auth/student` | CSRF-protected Student login by normalized full name plus exact LRN. |
| `POST /api/auth/admin` | CSRF-protected Admin email/password step. |
| `POST /api/auth/admin/verify` | Admin full-name second step and session issuance. |
| `POST /api/auth/superadmin` | Environment-backed Super Admin secret key/password step. |
| `POST /api/auth/superadmin/verify` | Super Admin 6-digit verification-code step and session issuance. |
| `POST /api/auth/logout` | CSRF-protected session revocation and cookie clearing. |
| `/api/student/*` | Student authentication/role boundary. |
| `/api/admin/*` | Admin authentication/role boundary. |
| `/api/superadmin/*` | Super Admin authentication/role boundary. |
| `GET /api/admin/dashboard` | Admin-scoped research, student, upload, and engagement analytics. |
| `GET /api/superadmin/dashboard` | Institution-wide research, account, engagement, announcement, and email analytics. |
| `GET /api/superadmin/announcements` | Paginated announcement history with recipient delivery totals. |
| `GET /api/superadmin/announcement-recipients` | All active Admins eligible for individual announcement delivery. |
| `POST /api/superadmin/announcements` | CSRF-protected announcement send to one active Admin or all active Admins. |
| `GET /api/superadmin/announcements/:id` | Announcement detail with per-recipient email delivery logs. |
| `/api/research/*` | Authentication required; additional endpoint-specific role gates. |

Protected routes trust only server-verified JWT/session records and fresh account lookups. No role is taken from a submitted form, query string, header, or local storage. Frontend route guards are navigation controls, not the API security boundary.

Success envelope:

```json
{ "success": true, "data": {} }
```

Error envelope:

```json
{
  "success": false,
  "error": {
    "code": "VALIDATION_ERROR",
    "message": "Please check the highlighted fields.",
    "fields": { "lrn": ["LRN is required."] }
  },
  "requestId": "server-generated-uuid"
}
```

`fields` is optional. Stack traces, submitted credentials, and database error messages are not sent to the browser. Request logging is operational logging. Persistent audit tables and insert models now exist; real feature services will call them alongside their mutations in a shared transaction.

## Database foundation

- `getDatabasePool()` creates a pool only when needed.
- Connections are bounded and have acquisition/query timeouts.
- `withTransaction()` provides commit, rollback, and connection release.
- MariaDB connections use UTC, `utf8mb4`, and strict per-session SQL mode, without altering XAMPP's global settings.
- Models serialize BIGINT IDs as strings; dates remain database date strings instead of being implicitly shifted by JavaScript time zones.
- Multi-statement execution is disabled for normal application queries.
- Models must use placeholder parameters (`?`) for user input. Sorting identifiers must come from fixed server-side allowlists.
- Four versioned migrations under `backend/database/migrations/` define accounts, documents, histories, sessions/challenges, and announcements/delivery history.
- Migrations are explicit CLI operations with advisory locking, checksums, and partial-failure detection. No schema or demonstration records are created at API startup.
- Runtime accounts have table-level DML access, insert/read-only histories, and read-only migration status. Migration accounts have schema-level DDL privileges.
- Schema readiness checks migration integrity and required InnoDB table presence; it is not a full diff of every column/index against the SQL files.
- The student identity lookup uses normalized case/whitespace with a binary-collated name key and an additional binary LRN comparison. MariaDB's padding behavior therefore cannot silently accept a trailing-space LRN.

See [database operations](DATABASE.md) and [schema relationships](DATABASE_SCHEMA.md).

## Session behavior

The frontend bootstraps its session from the server and stores no identity token in local storage. Session JWTs and challenge tokens are HTTP-only cookies. The browser receives only a CSRF token, public user data, and expiration metadata.

Multi-stage Admin and Super Admin login use short-lived server-validated challenges. No role session is issued before the final successful verification step. bcrypt is used for Admin password hashes. Student name normalization changes only case and redundant spaces, never spelling; LRN must match exactly. Suspended/terminated accounts are denied both login and protected API access.

The current in-memory rate-limit store is for a single development API instance. Use a shared store if deployment later requires multiple API instances.

## File storage plan

`backend/uploads/research/` and `backend/uploads/profiles/` are private storage directories, not publicly mounted static routes. Admin research upload and PDF replacement validate PDF signatures, enforce configured size limits, generate safe filenames, and store files privately. Student PDF viewing and downloading stream active research files through authenticated API endpoints, resolve stored paths inside the research upload root, and record view/download events before streaming. The generic campus photograph under `frontend/public/` is a public design asset, not an uploaded repository document.

## Frontend composition

- Root layout: auth context, suspense, toasts.
- Role layout: navigation, drawer, topbar, content container.
- Authenticated shell: role-aware redirects, account menu, profile shortcut, logout, and session countdown.
- Student dashboard: database-backed activity, analytics, recent history, and popular research presentation.
- Student document viewer: authenticated shell page embedding the protected PDF stream with open-in-new-tab and download actions.
- Admin research management: authenticated upload, metadata edit, PDF replacement, archive, restore, permanent delete, and audit-backed library screens.
- Admin student management: authenticated create/edit/status controls and paginated student activity-log browsing.
- Super Admin oversight: authenticated Admin account management, student controls, and read-only research ownership/engagement overview.
- Super Admin accountability: paginated, filtered administrative audit-log views backed by `admin_activity_logs`.
- Super Admin announcements: SMTP-backed compose flow, individual/all-active-Admin recipients, and persisted delivery history backed by `email_announcements` and `email_logs`.
- Admin and Super Admin dashboards: Recharts-based real database analytics for research, engagement, account status, uploads, and email delivery history.
- Dashboard accessibility/responsiveness: charts use mobile-contained horizontal scrolling, reduced chart animation, and screen-reader data summaries.
- Module placeholders: explicit development-phase status where a phase is not implemented yet, not incomplete-looking empty records.
- API services: transport and error normalization independent of page presentation.
- Shared UI: one button/field/dialog/empty-state implementation for all roles.
- Shared loading and dialog behavior: skeleton states expose status text, dialogs move focus into the modal surface and restore previous focus on close.
- Router: lazy-loaded login/module/dashboard pages, anonymous redirects, role mismatch page, recovery routes.
- Preview route: registered only in Vite development mode, excluded from production, no authenticated data fetching.

Use real paginated backend responses for research, student, admin, history, and log lists. Student research browsing and history already use `PaginatedData<T>` with debounced search inputs.

## Verification boundary

The default backend suite covers the current API security boundary and migration integrity without requiring a running database. The separate `db:verify` suite verifies real local MariaDB commits, reads, rollback, identity matching, constraints, preserved history, restricted runtime grants, and HTTP schema readiness. It cleans up or rolls back its own fixtures. Auth tests cover role login, authorization, dashboard analytics, Student module API behavior, protected PDF streaming/tracking, Admin research/student management, Super Admin management/oversight, administrative audit-log access, and announcement/email-history creation against the live database. The browser suite covers responsive foundations, signed-in shell behavior, the Student selection/search/history flow, Admin/Super Admin dashboard overflow, and Admin/Super Admin management/audit/announcement screen reachability. Real external SMTP success depends on deployment credentials; local tests verify persisted delivery attempts and failure recording without sending real mail.

## Local development fixtures

`npm run auth:setup` and `npm run auth:seed` provision private local sign-in values in `backend/.env`. `npm run auth:test-accounts` is a separate, idempotent local-only script that upserts two dedicated development fixtures — an Admin and a Student — with documented, non-secret credentials so the portals can be exercised without reading private environment values. It is safe to re-run and does not modify Super Admin secrets, which remain environment-only and are never printed, logged, or committed. These fixtures are development conveniences and must not be reused in any deployed environment.
