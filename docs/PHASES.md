# Development milestones

## Phase 1 — Initialization and architecture

- [x] Separate React/TypeScript/Vite and Express/TypeScript packages.
- [x] npm workspaces, lockfile, development commands, production builds.
- [x] Tailwind v4 design tokens, reusable components, cream/green styling.
- [x] Separate role login URLs and prepared role navigation groups.
- [x] Responsive desktop sidebar and mobile/tablet drawer.
- [x] Development-only workspace previews with explicit pending-data states.
- [x] Environment examples and validated backend configuration.
- [x] MariaDB pool, transaction utility, readiness endpoint, diagnostic command.
- [x] MVC folders, authorization gates, input-validation utility, sanitized errors.
- [x] Helmet, origin allowlist, bounded JSON bodies, login/API rate limits.
- [x] Typed API service, session bootstrap, loading/error/empty foundations.
- [x] API integration tests and responsive browser checks.
- [x] Setup and architecture documentation.

**Phase 1 environment follow-up resolved:** XAMPP MariaDB is running, the project database/accounts are provisioned, and the runtime connection/schema check passes.

## Phase 2 — MariaDB schema and integration

- [x] Confirm MariaDB 10.4.32 on XAMPP port 3306.
- [x] Create `research_repository` with separate runtime and migration accounts.
- [x] Add four version-tracked/checksummed migrations with locking and partial-failure detection.
- [x] Create `students`, `admins`, `research`, and `research_members`.
- [x] Create research view/download event tables and student search history.
- [x] Create student/admin audit logs, authentication sessions/challenges, and email history.
- [x] Add unique LRN/email constraints, foreign keys, indexes, timestamps, and archive/status fields.
- [x] Preserve historical uploader ownership and administrative actions.
- [x] Verify schema readiness, transactions, and real database writes/reads.
- [x] Verify exact identity matching and restricted runtime grants.
- [x] Add schema/operations documentation and typed persistence foundations.

`npm run db:verify` passes all 12 live-database checks. Test-only records are rolled back or cleaned up. The local development database now has one Admin and one Student fixture created by `npm run auth:seed`; no research documents are seeded.

## Phase 3 — Authentication and role-based authorization

- [x] Generate and validate local JWT and Super Admin secrets without exposing them to React.
- [x] Add binding migration for session/challenge credential fingerprints and CSRF hashes.
- [x] Implement Student full-name/LRN login with case/space normalization and exact spelling/LRN enforcement.
- [x] Implement Admin email/password login with bcrypt and full-name second step.
- [x] Implement Super Admin secret key/password plus 6-digit verification code from backend environment variables.
- [x] Store only session/challenge digests in MariaDB; session tokens are HTTP-only cookies.
- [x] Add CSRF token bootstrap, validation, rotation, and logout clearing.
- [x] Enforce account status and credential-fingerprint invalidation on every protected request.
- [x] Enforce strict backend role authorization for Student, Admin, and Super Admin routes.
- [x] Log student/admin/superadmin login and logout actions to activity tables.
- [x] Connect frontend login forms, verification steps, protected redirects, profile view, and logout.
- [x] Add local auth fixture seeding and live authentication regression tests.

`npm run test:auth` passes all live-authentication checks. `npm run test:e2e` passes all 15 responsive browser checks after enabling sign-in.

## Phase 4 — Authenticated layout and navigation refinement

- [x] Add a role-aware `/` redirect for signed-in and anonymous users.
- [x] Redirect authenticated users away from the wrong role workspace and back to their own dashboard.
- [x] Add a session-aware topbar account menu with dashboard/profile shortcuts and logout.
- [x] Display current user, role, and live session countdown in authenticated layouts.
- [x] Add a profile page that shows verified account/session details.
- [x] Keep the mobile drawer, preview routes, and protected shell responsive.
- [x] Add browser coverage for signed-in redirects, profile navigation, logout, and post-logout protection.

`npm run test:e2e` now runs 18 browser checks: 16 passing checks plus two intentional skips for the desktop-only signed-in shell scenario on tablet/mobile projects.

## Phase 5 — Student module

- [x] Replace the Student dashboard placeholder with database-driven activity, view/download totals, trends, and popular research cards.
- [x] Add Student research-type selection with available qualitative/quantitative counts.
- [x] Add authenticated Student browsing for qualitative and quantitative research with search, date, grade/year, sort, and pagination support.
- [x] Record Student search/filter activity when repository browsing uses filters.
- [x] Add combined Student history for searches, views, and downloads with filters and pagination.
- [x] Connect Phase 5 pages to real API services and empty/loading states without mock statistics.
- [x] Add live Student module API tests and browser coverage for selection, browsing, empty search, and history.

At Phase 5 completion, `npm run test:auth` passed 7 live authentication/Student-module checks. `npm run check`, `npm run build`, `npm test`, `npm run db:check`, `npm run db:verify`, and `npm run test:e2e` all passed after Phase 5. PDF viewing/downloading and actual download/view actions remained Phase 6.

## Phase 6 — Protected PDF viewer, downloads, and tracking

- [x] Serve active research PDFs only through authenticated Student API endpoints.
- [x] Keep uploaded PDFs private under `backend/uploads/research`; no public static mount was added.
- [x] Resolve stored PDF paths inside the upload root and reject missing or unsafe document paths.
- [x] Stream PDFs inline for viewing with private no-store caching headers.
- [x] Stream PDFs as attachments for downloads using the stored original filename.
- [x] Record `research_views`, `research_downloads`, and Student activity log rows for protected view/download actions.
- [x] Add a Student document viewer route with embedded PDF display, open-in-new-tab, and download actions.
- [x] Replace Phase 6-disabled card controls with real View PDF and Download controls.
- [x] Add live Student module API coverage for authenticated PDF streaming and tracking.

`npm run test:auth` now passes 8 live authentication/Student-module checks, including temporary private PDF streaming. `npm run check`, `npm run build`, `npm test`, `npm run db:check`, `npm run db:verify`, and `npm run test:e2e` all pass after Phase 6.

## Phase 7 — Admin research management

- [x] Replace Admin research placeholders with authenticated research library, upload, edit, and archive routes.
- [x] Add Admin APIs for paginated active/archived research listing, detail retrieval, upload, metadata editing, PDF replacement, archive, restore, and permanent delete.
- [x] Add multipart PDF handling with bounded in-memory upload, PDF signature validation, generated safe filenames, and private storage under `backend/uploads/research`.
- [x] Keep metadata/member changes transactional and audit all Admin research mutations in `admin_activity_logs`.
- [x] Preserve historical view/download snapshots while allowing archived records to be permanently deleted.
- [x] Delete superseded/replaced PDF files and deleted archived research PDFs from private storage after successful database commits.
- [x] Add Admin frontend pages for Research Library, Archived Research, Upload Research, edit metadata, and replace PDF.
- [x] Add live Admin API tests for upload, edit, PDF replacement, archive, restore, and permanent delete.
- [x] Add browser coverage that verifies the Admin Phase 7 screens are reachable after Admin authentication.

`npm run check`, `npm run build`, `npm test`, `npm run db:check`, `npm run db:verify`, `npm run test:auth`, and `npm run test:e2e` all pass after Phase 7. The live auth suite now includes 9 checks, including Admin research management and Student PDF streaming.

## Phase 8 — Admin student management and activity logs

- [x] Replace Admin Student and Student Logs placeholders with authenticated database-backed modules.
- [x] Add Admin APIs for paginated student listing, detail retrieval, creation, editing, and active/suspended status changes.
- [x] Enforce exact numeric LRN validation and duplicate-LRN conflict responses.
- [x] Add grade/status/search filters and available grade-level options for Admin student lists.
- [x] Add paginated Student activity log browsing with search, action, student, and date filters.
- [x] Audit Admin student creation, updates, activation, and suspension in `admin_activity_logs`.
- [x] Add Admin frontend screens for Students, Create Student, Edit Student, and Student Activity Logs.
- [x] Add live Admin API coverage for create, duplicate validation, edit, suspend/activate, and activity-log review.
- [x] Extend browser coverage for Admin Phase 8 screen reachability after Admin authentication.

`npm run check`, `npm run build`, `npm test`, `npm run db:check`, `npm run db:verify`, `npm run test:auth`, and `npm run test:e2e` all pass after Phase 8. The live auth suite now includes 10 checks, including Admin student management, Admin research management, and Student PDF streaming.

## Phase 9 — Super Admin management and oversight

- [x] Replace Super Admin Admin Management, Create Admin, Students, and Research Overview placeholders with authenticated database-backed screens.
- [x] Add Super Admin APIs for paginated Admin listing, detail retrieval, creation, profile editing, and active/suspended/terminated status changes.
- [x] Add Super Admin APIs for student listing, detail retrieval, creation, editing, and active/suspended status changes.
- [x] Add Super Admin read-only research overview with status, type, search, ownership, view, and download data.
- [x] Enforce duplicate Admin email and duplicate Student LRN conflict responses.
- [x] Audit Super Admin-created Admin/student changes and status transitions in `admin_activity_logs`.
- [x] Add Super Admin frontend screens for Admin Management, Create/Edit Admin, Students, Create/Edit Student, and Research Overview.
- [x] Add live Super Admin API coverage for Admin management, Student controls, and research oversight.
- [x] Extend browser coverage for Super Admin Phase 9 screen reachability after Super Admin authentication.

`npm run check`, `npm run build`, `npm test`, `npm run db:check`, `npm run db:verify`, `npm run test:auth`, and `npm run test:e2e` all pass after Phase 9. The live auth suite now includes 11 checks, including Super Admin management, Admin student/research management, and Student PDF streaming.

## Phase 10 — Administrative audit logs and accountability views

- [x] Replace the Super Admin Admin Activity Logs placeholder with a database-backed accountability view.
- [x] Add a paginated Super Admin API for `admin_activity_logs`.
- [x] Add filters for free-text search, actor role, Admin actor, action, target type, and date range.
- [x] Preserve actor, target, description, timestamp, IP address, user agent, and metadata in API responses.
- [x] Add a Super Admin frontend audit-log screen with persistent log rows and filters.
- [x] Extend live Super Admin API coverage to verify audit rows created by Super Admin account/student actions.
- [x] Extend browser coverage for Super Admin Admin Activity Logs screen reachability.

`npm run check`, `npm run build`, `npm test`, `npm run db:check`, `npm run db:verify`, `npm run test:auth`, and `npm run test:e2e` all pass after Phase 10.

## Phase 11 — SMTP announcements and email delivery history

- [x] Replace the Super Admin Announcements placeholder with a database-backed compose and history screen.
- [x] Add Super Admin APIs for paginated announcement history, announcement detail with delivery rows, and sending announcements.
- [x] Support announcements to all active Admins or one specific active Admin.
- [x] Create `email_announcements` and one `email_logs` row per recipient before delivery attempts.
- [x] Attempt SMTP delivery through backend-only SMTP environment settings and persist sent/failed status, attempts, provider message IDs, and errors.
- [x] Record Super Admin announcement-send actions in `admin_activity_logs`.
- [x] Add browser reachability coverage and live Super Admin API coverage for announcement creation/history without requiring real SMTP credentials.

`npm run check`, `npm run build`, `npm test`, `npm run db:check`, `npm run db:verify`, `npm run test:auth`, and `npm run test:e2e` all pass after Phase 11. The live auth suite includes Phase 11 announcement and email-log coverage.

## Phase 12 — Database-driven dashboards and Recharts analytics

- [x] Replace Admin and Super Admin dashboard placeholders with database-backed analytics screens.
- [x] Add Admin dashboard API data scoped to the signed-in Admin's uploaded research and managed students.
- [x] Add Super Admin dashboard API data across all research, Admins, students, announcements, and email delivery rows.
- [x] Render Recharts engagement trends, monthly uploads, research type distribution, account status charts, and email status charts.
- [x] Keep Student dashboard on real Student activity analytics with Recharts and no mock statistics.
- [x] Add live API coverage for Admin and Super Admin dashboard summaries and chart datasets.

`npm run check`, `npm run build`, `npm test`, `npm run db:check`, `npm run db:verify`, `npm run test:auth`, and `npm run test:e2e` all pass after Phase 12.

## Phase 13 — Responsive, accessibility, loading, animation, and performance refinements

- [x] Improve chart dashboards with mobile-safe horizontal chart regions that do not create page-level overflow.
- [x] Add screen-reader summaries and image semantics for charted dashboard datasets.
- [x] Disable Recharts animation for dashboard charts to reduce motion and render cost.
- [x] Add explicit loading status announcements for Student, Admin, and Super Admin dashboards.
- [x] Improve shared dialog focus behavior by moving focus into dialogs and restoring previous focus on close.
- [x] Tighten shared navigation button/icon semantics and session countdown labeling.
- [x] Extend browser coverage for real Admin/Super Admin dashboard headings and overflow checks.

`npm run check`, `npm run build`, `npm test`, `npm run db:check`, `npm run db:verify`, `npm run test:auth`, and `npm run test:e2e` all pass after Phase 13.

## Phase 14 — Final hardening, regression verification, and local test accounts

- [x] Re-run the complete verification chain against the live local MariaDB database.
- [x] Confirm Student, Admin, and Super Admin authorization boundaries still reject cross-role access.
- [x] Confirm announcement/email history and audit rows remain consistent with database constraints.
- [x] Confirm desktop, tablet, and mobile browser scenarios still pass without page-level horizontal overflow.
- [x] Add a repeatable local-only command that recreates dedicated Student and Admin test accounts.
- [x] Document how to obtain Super Admin test credentials without exposing `backend/.env` secrets.

Final verification after Phase 14:

| Command | Result |
| --- | --- |
| `npm run check` | Passed (typecheck + lint) |
| `npm run build` | Passed (backend + frontend) |
| `npm test` | Passed (7 checks) |
| `npm run db:check` | Passed (schema current, migration version 5) |
| `npm run db:verify` | Passed (12 live-database checks) |
| `npm run test:auth` | Passed (11 live authentication/module checks) |
| `npm run test:e2e` | Passed (18 passed, 6 desktop-only skips) |

Dedicated local testing accounts (recreate with `npm run auth:test-accounts`):

| Role | Credential |
| --- | --- |
| Admin | `phase14.admin@example.invalid` / `Admin-Phase14-Test!2026` |
| Student | Full name `Phase Fourteen Student`, LRN `140000000001` |
| Super Admin | Secret key, secret password, and 6-digit code stored only in `backend/.env` |

These accounts are local development fixtures only. The Super Admin values are intentionally never printed or committed; read them directly from the local `backend/.env` when testing the Super Admin sign-in flow.

## Subsequent phases

| Phase | Deliverable |
| --- | --- |
| 15 | Deployment packaging, environment hardening review, and operator runbook. |

No permanent mock statistics or seeded authentication secrets should be introduced as these milestones are implemented.
