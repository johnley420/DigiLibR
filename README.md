# DigiLibR — Digital Library for Research, Calinan National Highschool

DigiLibR is the Digital Library for Research of Calinan National Highschool: a school research repository and student research monitoring system organized into Student, Admin, and Super Admin workspaces.

**Completed through Phase 13 — responsive, accessibility, loading, animation, and performance refinements.**

The Student workspace now uses real authenticated sessions and database-backed dashboard, research selection, research browsing, filtering, pagination, search/history screens, protected PDF viewing, downloads, and view/download tracking. Admins can upload research PDFs, edit metadata, replace PDFs, archive, restore, permanently delete archived research, create/edit/suspend/activate students, review paginated student activity logs, and inspect real dashboard analytics for their research and managed students. Super Admins can create/manage Admin accounts, manage students, review research ownership/engagement, inspect persistent Admin activity logs, send SMTP-backed announcements with per-recipient delivery history, and review institution-wide dashboard analytics. Student, Admin, and Super Admin sessions use HTTP-only cookies, CSRF protection, server-side session records, account-status checks, role authorization, and audit logging. Shared dashboard, loading, dialog, navigation, and chart components include responsive and accessibility refinements. There are no fabricated statistics.

## Requirements

- Node.js **22.12+** (verified with Node 24) and npm.
- XAMPP with MariaDB, verified against **MariaDB 10.4.32** on port **3306**. Express connects directly to MariaDB; Apache is only needed for phpMyAdmin or other XAMPP web tools.
- An available local port `5173` for Vite and `4000` for Express.

## Run locally

Open a terminal in `research-repository-system/`:

```powershell
npm install
npm run db:setup
npm run auth:setup
npm run auth:seed
npm run dev
```

Dependencies, the local database, auth secrets, and local sign-in fixtures are already configured in this workspace; you can go straight to `npm run dev`. On a fresh checkout, start XAMPP MySQL and run the setup commands once. The two Node services run together; Ctrl+C stops them.

| Service | Address |
| --- | --- |
| Student portal | http://127.0.0.1:5173/student/login |
| Admin portal | http://127.0.0.1:5173/admin/login |
| Super Admin portal | http://127.0.0.1:5173/superadmin/login |
| API liveness | http://127.0.0.1:4000/api/health |
| Database and schema readiness | http://127.0.0.1:4000/api/health/ready |
| Local database administration | http://localhost/phpmyadmin/ — select `research_repository` |

### Local configuration

`npm run db:setup` creates `backend/.env` from the example **only if it does not already exist**, generates independent random runtime/migration passwords, provisions local database accounts, applies migrations, grants runtime table permissions, and checks runtime readiness. Existing environment files, account passwords, and application records are not overwritten.

`npm run auth:setup` generates missing local JWT and Super Admin secrets in `backend/.env`. `npm run auth:seed` creates one local Admin and one Student for sign-in testing. Their credentials are stored privately in `backend/.env`; they are not printed and are not committed.

### Local test accounts

`npm run auth:test-accounts` (re)creates two dedicated local-only accounts with known credentials so you can test every portal without reading private `.env` values:

| Role | Sign-in portal | Credentials |
| --- | --- | --- |
| Student | http://127.0.0.1:5173/student/login | Full name `Phase Fourteen Student`, LRN `140000000001` |
| Admin | http://127.0.0.1:5173/admin/login | `phase14.admin@example.invalid` / `Admin-Phase14-Test!2026` (then enter the full name `Phase Fourteen Admin` as the second step) |
| Super Admin | http://127.0.0.1:5173/superadmin/login | Use `SUPER_ADMIN_SECRET_KEY`, `SUPER_ADMIN_SECRET_PASSWORD`, and `SUPER_ADMIN_6_DIGIT_CODE` from `backend/.env` |

The Super Admin values are intentionally not printed or documented; open `backend/.env` locally to read them. All three accounts are development fixtures only — never reuse these credentials outside local testing.

The local setup uses XAMPP's default `root` account without a password. If your XAMPP administrative account differs, supply `DB_SETUP_USER` and `DB_SETUP_PASSWORD` as process environment variables for the setup command. Those administrative credentials are never copied into the application's `.env`.

If you already copied `.env.example` manually, populate its blank `DB_PASSWORD` and `DB_MIGRATION_PASSWORD` with distinct random values before setup. Both `.env` files are ignored by Git. `frontend/.env` is optional; copy its example only when changing the default API URL.

Verify the installed database:

```powershell
npm run db:check
npm run db:status
npm run db:verify
npm run test:auth
```

`db:check` and `/api/health/ready` verify connectivity, migration checksums/history, pending versions, and required InnoDB tables. They fail if the database/schema is not ready. `/api/health` only reports that Express is alive. See [database setup, migrations, and permissions](docs/DATABASE.md) for the full workflow.

Only `VITE_API_URL` is exposed to the frontend. No database, JWT, Super Admin, or SMTP secret belongs in a `VITE_` variable. Keep all real credentials in the backend environment.

### Research PDFs and announcement email

Admin research uploads and PDF replacements accept files up to **100 MB**. The local `backend/.env` and `backend/.env.example` set `MAX_PDF_SIZE_MB=100`; the upload forms also check this limit before sending. Add each research member in a separate field using the **+** button (up to 100 members).

Nodemailer is already connected to the Super Admin announcement service. To enable real email delivery:

1. Obtain SMTP details from your email provider: host, port, encryption mode, username/password (often an app password), and an approved sender address. Enable SMTP access with your provider if required.
2. Set `SMTP_HOST`, `SMTP_PORT`, `SMTP_SECURE`, `SMTP_USER`, `SMTP_PASS`, and `SMTP_FROM` in **`backend/.env`**, not the frontend. For STARTTLS on port 587 use `SMTP_SECURE=false`; for implicit TLS on port 465 use `SMTP_SECURE=true`. If your SMTP server does not require authentication, leave `SMTP_USER` and `SMTP_PASS` empty.
3. Use real, deliverable email addresses for active Admin accounts. Local `@example.invalid` test accounts cannot receive mail.
4. Run `npm run smtp:check` to verify SMTP connection and authentication (this does not send mail). Restart the backend (`npm run dev`) so it picks up the new settings. From Super Admin → Announcements, select an active Admin, send a test message, and confirm its status is **SENT** in the delivery history. **FAILED** entries include the SMTP error; check credentials, sender authorization, network access, and provider settings if delivery fails.

Without configured SMTP settings, announcements still record each attempted delivery as **FAILED**; they do not send mail. Do not commit `backend/.env` or share SMTP passwords.

By default, the frontend sends requests to `/api`, which Vite proxies to `http://127.0.0.1:4000`. If changing the backend port, also change the development proxy in `frontend/vite.config.ts`. For separately hosted services, set `VITE_API_URL` to the complete API base URL and configure `FRONTEND_ORIGIN` accordingly.

## Phase 1 layout previews

During `npm run dev`, these **development-only** routes let you inspect the layout without an account:

- `/preview/student/dashboard`
- `/preview/admin/dashboard`
- `/preview/superadmin/dashboard`

Preview sidebars navigate to clearly labeled module placeholders. They contain no authenticated identity or protected repository data. These routes and the preview page are excluded from the production build. The regular `/{role}/dashboard` routes require a session and redirect anonymous visitors to the matching login page.

All login submit buttons are intentionally disabled until Phase 3. The API session endpoint currently returns an anonymous session. Credential endpoints return `501 AUTHENTICATION_PENDING`; protected API routes return `401`. Headers, query parameters, cookies, and forged tokens cannot grant access.

## Resulting folder structure

```text
research-repository-system/
├── frontend/
│   ├── public/
│   │   ├── campus-background.jpg
│   │   ├── school-logo.png
│   │   └── favicon.svg
│   ├── src/
│   │   ├── assets/
│   │   ├── components/
│   │   │   ├── brand/
│   │   │   ├── navigation/
│   │   │   ├── ui/
│   │   │   └── workspace/
│   │   ├── contexts/
│   │   ├── hooks/
│   │   ├── layouts/
│   │   ├── pages/
│   │   │   ├── auth/
│   │   │   ├── student/
│   │   │   ├── admin/
│   │   │   ├── superadmin/
│   │   │   └── shared/
│   │   ├── router/
│   │   ├── services/
│   │   ├── types/
│   │   ├── utils/
│   │   ├── App.tsx
│   │   ├── main.tsx
│   │   └── styles.css
│   ├── .env.example
│   ├── eslint.config.js
│   ├── index.html
│   ├── package.json
│   ├── tsconfig.json
│   ├── tsconfig.app.json
│   ├── tsconfig.node.json
│   └── vite.config.ts
├── backend/
│   ├── database/migrations/
│   │   ├── 001_accounts.sql
│   │   ├── 002_research.sql
│   │   ├── 003_activity.sql
│   │   ├── 004_sessions_and_email.sql
│   │   └── 005_authentication_bindings.sql
│   ├── src/
│   │   ├── config/
│   │   ├── controllers/
│   │   ├── database/
│   │   ├── middleware/
│   │   ├── models/
│   │   ├── routes/
│   │   ├── scripts/
│   │   ├── services/
│   │   ├── types/
│   │   ├── utils/
│   │   ├── validators/
│   │   ├── app.ts
│   │   └── server.ts
│   ├── tests/
│   │   ├── database/
│   │   ├── foundation.test.ts
│   │   └── migrationIntegrity.test.ts
│   ├── uploads/
│   │   ├── research/
│   │   └── profiles/
│   ├── .env.example
│   ├── package.json
│   ├── tsconfig.tests.json
│   └── tsconfig.json
├── docs/
│   ├── ARCHITECTURE.md
│   ├── DATABASE.md
│   ├── DATABASE_SCHEMA.md
│   └── PHASES.md
├── tests/e2e/foundation.spec.ts
├── .editorconfig
├── .gitignore
├── package.json
├── package-lock.json
├── playwright.config.ts
└── README.md
```

`models/` now contains Admin, Student, Research, and activity persistence foundations. `validators/` is reserved for feature request contracts. Generated `.env`, `node_modules/`, `dist/`, and test artifacts are omitted above.

## Important files

All paths below are relative to this project root.

| File | Responsibility |
| --- | --- |
| `package.json` | npm workspaces and shared development, build, and verification commands. |
| `frontend/vite.config.ts` | React and Tailwind v4 integration, frontend port, and local API proxy. Tailwind v4 uses CSS-first configuration; a separate `tailwind.config.js` is unnecessary. |
| `frontend/src/styles.css` | Cream/dark-green design tokens, typography, buttons, forms, modals, login visuals, responsive rules, and reduced-motion support. |
| `frontend/src/main.tsx` / `App.tsx` | Minimal React entry point and router mount. |
| `frontend/src/router/index.tsx` | Lazy-loaded role route groups, public login routes, error routes, and development-only previews. |
| `frontend/src/router/navigation.ts` | Central sidebar configuration for all roles, including planned module destinations. |
| `frontend/src/router/RequireRole.tsx` | Session loading, anonymous redirects, connection errors, and role mismatch handling. |
| `frontend/src/router/HomeRedirect.tsx` | Sends signed-in users to their own dashboard and anonymous visitors to the Student login page. |
| `frontend/src/contexts/AuthProvider.tsx` | Central session bootstrap and expired-session handling; no local-storage identity or fake login. |
| `frontend/src/services/api.ts` | Axios client with environment-based URL, credentials, timeouts, and safe error messages. |
| `frontend/src/services/authService.ts` | Typed session request contract. |
| `frontend/src/layouts/RootLayout.tsx` | Shared auth provider, page-loading fallback, and Sonner notifications. |
| `frontend/src/layouts/WorkspaceLayout.tsx` | Desktop sidebar, sticky topbar, responsive drawer, and shared page container. |
| `frontend/src/components/navigation/AccountMenu.tsx` | Session countdown, profile/dashboard shortcuts, and logout from the authenticated topbar. |
| `frontend/src/pages/auth/LoginPage.tsx` / `LoginFields.tsx` | Role-specific login presentations and fields, access-help dialog, and preview links. |
| `frontend/src/components/brand/Brand.tsx` | Shared brand and placeholder academic emblem. |
| `frontend/src/components/ui/` | Reusable buttons, labeled fields, modal, confirmation dialog, skeleton, empty state, page header, panel, and status badge. |
| `frontend/src/components/workspace/WorkspaceOverview.tsx` | Shared dashboard layout foundation with role-specific content and explicit pending-data states. |
| `frontend/src/pages/shared/ErrorPage.tsx` | Accessible 401, 403, 404, and connection/server-error presentation. |
| `backend/src/app.ts` | Express composition, secure headers, CORS, body limits, API routes, and centralized errors. |
| `backend/src/server.ts` | HTTP listener and graceful HTTP/database shutdown. |
| `backend/src/config/env.ts` | Typed Zod environment validation; environment errors never print secret values. |
| `backend/src/config/database.ts` | Lazy MariaDB connection pool, transaction helper, and shutdown helper. |
| `backend/src/config/databaseOptions.ts` | Per-connection strict SQL mode, UTC, UTF-8, date strings, and lossless BIGINT handling. |
| `backend/src/config/migrationConnection.ts` | Separate migration account connection; not used by the API runtime. |
| `backend/database/migrations/*.sql` | Four immutable SQL migrations defining all 13 application tables. |
| `backend/src/database/` | Migration loader/checksums, table catalog, and schema status verification. |
| `backend/src/services/migrationService.ts` | Locked, tracked migration execution with durable partial-failure markers. |
| `backend/src/services/databaseSetupService.ts` | Local XAMPP database/account provisioning and table-level runtime grants. |
| `backend/src/scripts/setupDatabase.ts` | One-time local environment generation and setup command. |
| `backend/src/scripts/migrateDatabase.ts` / `databaseStatus.ts` | Explicit migration application and status commands. |
| `backend/src/models/` | Parameterized account/research inserts and lookups; transactional audit inserts. |
| `backend/src/routes/` | Separate auth, student, admin, superadmin, research, and health route groups. |
| `backend/src/controllers/healthController.ts` | HTTP adapter for API liveness and database connectivity checks. |
| `backend/src/services/healthService.ts` | Actual connection and migration/schema readiness checks with released connections. |
| `backend/src/controllers/foundationController.ts` | Explicit anonymous-session and not-yet-implemented responses. |
| `backend/src/middleware/authorization.ts` | Fail-closed authentication and role gates; identity verification will be supplied in Phase 3. |
| `backend/src/middleware/authentication.ts` | Verified session-cookie parsing, JWT validation, database session lookup, and account-status checks. |
| `backend/src/middleware/csrf.ts` | CSRF validation for authenticated mutations and login/verification endpoints. |
| `backend/src/middleware/validate.ts` | Reusable request-body validation and field-level error mapping. |
| `backend/src/middleware/errorHandler.ts` | Consistent, sanitized API error responses and 404 handling. |
| `backend/src/middleware/rateLimiters.ts` | API request limiter and shared multi-stage login attempt limiter. |
| `backend/src/middleware/requestContext.ts` | Server-generated request IDs and credential-free request logging. |
| `backend/src/scripts/checkDatabase.ts` | Explicit MariaDB connectivity and schema diagnostic. |
| `backend/.env.example` / `frontend/.env.example` | Safe configuration templates without actual credentials. |
| `backend/tests/foundation.test.ts` | API boundary, error, CORS, authentication-pending, and rate-limit checks. |
| `backend/tests/migrationIntegrity.test.ts` | Changed-file and interrupted-migration safeguards without a live database. |
| `backend/tests/database/` | Real MariaDB persistence, rollback, identity, history, constraints, grants, and readiness verification. |
| `backend/tests/auth/` | Real student/admin/superadmin login, CSRF, logout, and cross-role authorization verification. |
| `playwright.config.ts` / `tests/e2e/foundation.spec.ts` | Chromium checks at desktop, tablet, and mobile sizes. |

## Design and school branding

- Primary cream: **`#FEE9C2`**.
- Primary dark green: **`#455D33`**.
- Neutral paper, sage, muted text, and subtle borders are defined centrally.
- Academic serif headings pair with system sans-serif UI text; no third-party font download is required.
- Keyboard focus indicators, skip links, labeled inputs, reduced-motion rules, and native-dialog focus containment are included.
- Desktop navigation becomes a modal drawer below 1024px.
- `frontend/public/campus-background.jpg` is the login-page background photograph. It currently holds a temporary placeholder image and should be replaced with the approved Calinan National Highschool photograph. Current file source: [Unsplash image](https://images.unsplash.com/photo-1562774053-701939374585); [Unsplash license](https://unsplash.com/license).
- `frontend/public/school-logo.png` is the school logo used in the header, sidebar, and login seal. Replace it with the official Calinan National Highschool logo; a square image with a transparent background works best. Keep the filename unchanged or update `Brand.tsx` and `index.html` to match.
- Branding text is fixed in `frontend/src/components/brand/Brand.tsx` and `frontend/src/pages/auth/LoginPage.tsx`.

## Checks and builds

```powershell
npm run check       # Both TypeScript projects + frontend ESLint
npm run build       # backend/dist + frontend/dist
npm test            # API + migration integrity tests; no database required
npm audit           # Dependency audit
npm run db:check    # Runtime connection + schema readiness
npm run db:status   # Applied/pending migrations
npm run db:verify   # Live local database tests; temporary fixtures are cleaned up
npm run test:auth    # Live authentication flow tests; temporary fixtures are cleaned up
```

Browser checks (stop running dev servers first; the tests start their own):

```powershell
npx playwright install chromium
npm run test:e2e
```

During the initial build, Chromium was installed under `C:\Users\Johnley\AppData\Local\Temp\opencode\browsers`. To reuse that installation in this workspace:

```powershell
$env:PLAYWRIGHT_BROWSERS_PATH="C:\Users\Johnley\AppData\Local\Temp\opencode\browsers"
npm run test:e2e
```

Tests cover 1440px desktop, 768px tablet, and 390px mobile layouts. Screenshots are generated in the ignored `test-results/` directory. They verify responsive foundations, authenticated shell behavior, the current Student selection/search/history flow, and Admin/Super Admin management/audit screen reachability. Live API tests verify protected PDF streaming/tracking, Admin research/student workflows, Super Admin Admin/student/research-oversight workflows, and persistent Admin audit-log access. Cross-browser compatibility is not covered yet.

Production frontend output requires an SPA fallback to `index.html` for React Router and an `/api` reverse proxy (or a configured API URL). Start the compiled API with `npm run start -w backend`; configure its host, origin, secrets, and production environment first. Include `backend/database/migrations/` alongside `backend/dist/` so readiness can verify migration checksums. Phases 1–10 provide the architecture, persistence, authentication, Student browse/history/PDF access, Admin research/student management, Super Admin oversight, and administrative audit-log foundation, not the complete production system.

## Next milestone

**Phase 11 — SMTP announcements:** individual/mass-send confirmations and email delivery history. See [the architecture](docs/ARCHITECTURE.md) and [phase roadmap](docs/PHASES.md).
