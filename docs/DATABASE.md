# Database setup and operations

## Current installation

- Server: **XAMPP MariaDB 10.4.32**, `127.0.0.1:3306`.
- Database: **`research_repository`**.
- Runtime account: **`research_app@localhost`**.
- Migration account: **`research_migrator@localhost`**.
- Schema version: **5**, with 13 application tables and `schema_migrations`.
- Credentials: generated into the ignored **`backend/.env`**, never printed or shipped to React.
- Local administration: open **http://localhost/phpmyadmin/** and select the project database.

Apache serves phpMyAdmin. The Node API connects directly to MariaDB through the `mariadb` connector, not through Apache or PHP.

## Commands

Run these from the project root:

| Command | Purpose | Connection |
| --- | --- | --- |
| `npm run db:setup` | Provision local database/accounts, apply pending migrations, grant runtime table permissions, verify runtime schema access. | Local XAMPP administrator, then migration/runtime accounts. |
| `npm run db:migrate` | Apply pending versioned SQL migrations. | Migration account. |
| `npm run db:status` | List applied versions and report missing/pending migrations/tables. | Migration account. |
| `npm run db:check` | Verify the actual runtime connection and schema integrity. | Runtime account. |
| `npm run db:verify` | Run live local-database integration checks. | Runtime account, with migration account for inspection/cleanup. |

No migration command runs automatically when starting the API.

### Fresh local setup

1. Start XAMPP MySQL.
2. Install dependencies with `npm install`.
3. Run `npm run db:setup` before manually creating `.env`.
4. Run `npm run db:check`.
5. Start the application with `npm run dev`.

When `.env` is absent, setup copies the environment template and generates two independent 32-byte random passwords. Existing `.env` files are preserved, including existing blank values: fill blank database passwords before setup if you created the file manually. Existing database accounts are not reset; a password mismatch produces a connection failure rather than changing an existing password.

Setup is restricted to `NODE_ENV=development` and a loopback database host. It uses the standard local XAMPP `root` account with an empty password unless `DB_SETUP_USER` / `DB_SETUP_PASSWORD` are supplied in the process environment. These administrative credentials are not stored in the project's environment file.

### Existing local installation

Repeated `db:setup` reuses accounts/configuration and applied migrations. It does not insert demo records, reset IDs, or empty any table. In this workspace, a repeat run reported **0 migrations applied**.

For future new migrations, run `db:migrate`, then refresh runtime grants through `db:setup` if new tables were added to the table catalog. `db:setup` itself also applies pending migrations, so it can perform both steps locally.

## Account permissions

The API reads only `DB_USER` / `DB_PASSWORD`. The migration commands use `DB_MIGRATION_USER` / `DB_MIGRATION_PASSWORD`.

| Tables | Runtime privileges |
| --- | --- |
| `admins`, `students`, `research`, `research_members`, `auth_sessions`, `auth_challenges`, `email_announcements`, `email_logs` | SELECT, INSERT, UPDATE, DELETE |
| `research_views`, `research_downloads`, `student_search_history`, `student_activity_logs`, `admin_activity_logs` | SELECT, INSERT |
| `schema_migrations` | SELECT |

The runtime account has no CREATE, ALTER, DROP, GRANT, or migration-ledger UPDATE permission. The migration account has SELECT, INSERT, UPDATE, DELETE, CREATE, ALTER, INDEX, DROP, and REFERENCES permissions scoped to this database, and no GRANT permission. Historical research FK cleanup still works through MariaDB's `ON DELETE SET NULL` referential action.

For production, provision accounts through the database administrator, expose migration credentials only to the migration/deployment job, and give the running API only runtime credentials. The local `.env` contains both accounts for development convenience.

## Migration behavior

Files live in `backend/database/migrations/`:

1. `001_accounts.sql`
2. `002_research.sql`
3. `003_activity.sql`
4. `004_sessions_and_email.sql`
5. `005_authentication_bindings.sql`

Each file uses `-- statement-breakpoint` between complete SQL statements. The runner executes one statement per query; multi-statement queries remain disabled. SQL files can be inspected in phpMyAdmin, but use the runner to apply them so migration history is maintained.

Migration execution:

1. Acquire a database-specific MariaDB advisory lock.
2. Create the migration ledger if absent.
3. Validate applied versions, filenames, checksums, and completed-statement counts.
4. Mark a pending migration `APPLYING`.
5. Execute statements and record progress after each one.
6. Mark the migration `APPLIED`, recording completion time and duration.
7. Release the advisory lock.

SHA-256 checksums normalize CRLF to LF, allowing the same files on Windows and Linux. Applied migrations are immutable; create a new numbered migration for future changes.

### Interrupted or failed migration

MariaDB DDL implicitly commits. The runner therefore does not pretend that a whole migration can roll back. Failed statements mark the version `FAILED`; a lost connection/process may leave `APPLYING`. Later migration runs refuse to replay either state automatically.

Inspect `schema_migrations.status`, `completed_statements`, and `error_code`, compare the actual schema to the original SQL file, and reconcile the partial migration before rerunning. The progress count is a diagnostic: a process can stop after DDL commits but before its progress update. No automated reset/drop operation is provided.

## Readiness

`GET /api/health` reports process liveness only.

`GET /api/health/ready` connects using the runtime account and checks:

- A real SQL query succeeds.
- Applied migration filenames/checksums match this build.
- No incomplete or pending migration remains.
- Required tables exist and use InnoDB.

Success data includes:

```json
{
  "status": "ready",
  "database": "connected",
  "schema": "current",
  "migrationVersion": 4
}
```

Connection failures return `503 DATABASE_UNAVAILABLE`; known incomplete/changed schema states return `503 SCHEMA_NOT_READY`. Responses contain no credentials or raw database errors. This is migration/table readiness, not a complete schema-diff tool; out-of-band manual changes to individual columns/indexes are not fully detected.

The SQL migration directory must be deployed alongside `backend/dist/`. The same relative paths work from both `src/` and compiled `dist/`.

## Data conventions and models

- UTC timestamps with millisecond precision; publication dates use DATE.
- `utf8mb4` text, with binary-collated normalized identity keys where spelling must remain exact.
- Strict per-connection SQL settings reject truncation and invalid enum/date values without changing XAMPP global settings.
- BIGINT IDs are losslessly mapped to strings by model methods, including insert IDs.
- All submitted values use SQL parameters. Only validated/configured identifiers or fixed internal table lists are interpolated.
- Multi-record mutations and their audits must share `withTransaction()`; `researchModel.createWithMembers()` expects its caller's transactional connection.
- Public Admin lookup excludes `password_hash`; credential lookup is explicitly authentication-only.
- Student lookup normalizes case and whitespace, retains spelling/accents, requires exact LRN bytes, and excludes suspended accounts.
- LRN is stored as an ASCII digit string, preserving leading zeros. The schema allows 1–30 digits; a stricter school-specific length rule can be added in feature validation.
- Activity metadata must be explicitly allowlisted by future services; never pass whole request bodies, passwords, tokens, or SMTP configuration.

## Verification and fixture cleanup

`npm test` runs the API foundation and migration integrity tests without a live database.

`npm run db:verify` runs 12 live checks against the configured loopback development database, including HTTP readiness, idempotent migrations, cross-connection committed reads, transaction rollback, exact names/LRNs, uniqueness, foreign keys, bcrypt-format enforcement, archive state, terminated uploader ownership, preserved deletion history, JSON filters, session/challenge shapes, delivery uniqueness, and privilege boundaries.

`npm run test:auth` runs live authentication checks for Student, Admin, and Super Admin. `npm run auth:setup` generates missing JWT/Super Admin secrets in `backend/.env`. `npm run auth:seed` creates one local Admin and one local Student from `LOCAL_*` environment values, generating those values if absent. Open `backend/.env` privately to use those accounts during local UI testing.

`npm run auth:test-accounts` is a separate local-only command that idempotently upserts two dedicated development fixtures (`phase14.admin@example.invalid` and LRN `140000000001`) with documented credentials, so all portals can be tested without reading private environment values. It does not modify Super Admin secrets, which remain environment-only. Re-running it resets those two accounts to the documented state.

Most fixtures execute inside transactions that are always rolled back. The committed-read test deletes only the exact records it created. Fixture emails use unique `@example.invalid` addresses; no email or PDF file is sent/created. Failed processes may leave temporary verification records that require inspecting their exact IDs before cleanup. Auto-increment gaps from rolled-back verification inserts are normal and are not reset.
