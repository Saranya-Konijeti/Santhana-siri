# Santhana Siri

Digital Counselling and Couple Care Management System for the West Godavari district programme. This pnpm monorepo contains a Next.js website, an Expo application and one NestJS API backed by PostgreSQL/Prisma.

> **Status:** this is a development project, not an approved clinical service or a claim of legal/regulatory compliance. Use synthetic records only until the required institutional, legal, privacy and clinical reviews are complete. See [the production checklist](docs/production-checklist.md).

## What is implemented

- Role-based web workspaces for administrators, doctors, counsellors and couples.
- Native Expo routes for all four roles, including case work, reports, appointments and notifications.
- Shared API, database, validation schemas and API client.
- Registration, assigned case history, clinical review, counselling/referral/follow-up, private documents, analytics and bilingual content.
- API authorization and scope checks, audit metadata, session rotation, signed report access and field encryption for sexual history.

## Doctor Portal

The Doctor workspace keeps **Overview**, **Counsellors & teams**, and **Case review** in its navigation. Doctors can search from Overview or Case review by Couple ID or either partner's name. Results open the existing clinical case record, with links to history, medical documents, clinical assessment and investigations, and referrals/follow-up. Search results are limited by the doctor's active PHC assignments; counsellor assignment search remains a separate workflow.

The clinical case page places **Close Review** near the top. A doctor can close a review after signing its case summary and confirming the action. The API records the doctor and completion time in an append-only case-sheet version and adds an audit event; the review queue displays the completed status. This uses the existing case-sheet version and audit models and needs no schema migration.

When a doctor opens counsellor-entered History from a clinical case, **Back** returns to that same clinical assessment. Counsellors can complete the final History step after the sections save and both partners' required consent is recorded. Completion updates the history section statuses and continues to the same couple's referrals/follow-up page. It does not close a doctor's review.

The [implementation report](docs/implementation-report.md) distinguishes delivered work from known gaps. Do not treat every item in `docs/spec/` as implemented.

## Requirements

- Node.js 20 or newer
- pnpm 10.26.0 (the version pinned in `package.json`)
- PostgreSQL 14 or newer
- For Android device testing: Expo Go or an Android development environment
- For iOS native builds: EAS Build or a Mac with the required Apple tooling

## First-time setup (Windows PowerShell)

Run commands from the repository root.

```powershell
corepack enable
corepack prepare pnpm@10.26.0 --activate
pnpm install
if (!(Test-Path .env)) { Copy-Item .env.example .env }
```

Edit `.env` and set `DATABASE_URL` and `TEST_DATABASE_URL` to separate PostgreSQL databases. Never point tests at the database containing real programme data. Generate fresh local secrets rather than reusing the example values:

```powershell
node -e "console.log(require('node:crypto').randomBytes(32).toString('base64'))"
```

Use separately generated values for `JWT_SECRET`, `JWT_REFRESH_SECRET`, and `DOCUMENT_DOWNLOAD_SECRET`. Set `CASE_SHEET_ENCRYPTION_KEY` to a generated 32-byte base64 key. Keep these values in the ignored `.env` or a secret manager, never in source control. Back up the case-sheet encryption key securely: encrypted sexual-history data cannot be read if that key is lost.

Create the databases with PostgreSQL's normal database administration tools. If the PostgreSQL command-line tools are on `PATH`, the following creates the local databases:

```powershell
createdb santhana_lakshmi
createdb santhana_lakshmi_test
```

Then apply the checked-in migrations, generate Prisma Client and load clearly synthetic development fixtures:

```powershell
pnpm --filter api exec dotenv -e ../../.env -- prisma migrate deploy
pnpm --filter api db:generate
pnpm --filter api db:seed
```

The seed creates synthetic facilities, staff and couples, and resets seeded account passwords. The shared development-only password is `SyntheticOnly!2026`; seeded usernames include `synthetic.admin`, `synthetic.doctor1`, `synthetic.counsellor1` and `synthetic.couple001`. **Never use seed data or these credentials in production.** Do not run the seed against a database containing real records.

The investigation catalogue is installed by a database migration, so it is available in production without running the development seed.

The expanded clinical assessment checklist, focused-exam fields, cause-specific findings and multiple classifications are also persisted by checked-in migrations. Deploy migrations before using the updated form.

`db:migrate` invokes `prisma migrate dev`; the progress notes record historical drift in an applied Session 09 migration. Do not accept a reset prompt. For production, use `prisma migrate deploy`; for development schema changes, first reconcile the migration history with the team and take a backup.

## Run the applications

In one terminal, start the API and website together:

```powershell
pnpm dev
```

Or start them separately:

```powershell
pnpm dev:api
pnpm dev:web
```

Start the Expo app in another terminal:

```powershell
pnpm dev:mobile
```

The web app is at <http://localhost:3000>, the API at <http://localhost:3001>, generated Swagger documentation at <http://localhost:3001/docs>, and API/database health at <http://localhost:3001/health>.

For a physical phone, set `EXPO_PUBLIC_API_URL` in `.env` to the computer's reachable LAN address, for example `http://192.168.1.20:3001`; a phone cannot use `localhost` to reach the development computer. Android emulators normally use `http://10.0.2.2:3001`. Keep the phone and computer on a network that permits the connection.

## Environment variables

`.env.example` is the source template. Important settings:

| Variable | Purpose |
| --- | --- |
| `DATABASE_URL` | PostgreSQL application database |
| `TEST_DATABASE_URL` | Separate test database |
| `API_PORT` | API listener port |
| `WEB_ORIGIN` | Browser origin allowed by API CORS |
| `API_ORIGIN` | API origin used when creating signed document links |
| `EXPO_PUBLIC_API_URL` | API address used by the Expo app |
| `JWT_SECRET`, `JWT_REFRESH_SECRET` | Separate token-signing secrets; production requires at least 32 characters each |
| `CASE_SHEET_ENCRYPTION_KEY` | 32-byte key for encrypted confidential history; preserve across restarts and backups |
| `DOCUMENT_STORAGE_DRIVER`, `DOCUMENT_STORAGE_ROOT` | Private local document storage for development |
| `DOCUMENT_DOWNLOAD_SECRET` | HMAC signing key for temporary document access; production requires it |
| `S3_*` | Required when `DOCUMENT_STORAGE_DRIVER=s3` |
| `VIRUS_SCAN_HOST`, `VIRUS_SCAN_PORT` | ClamAV-compatible scanning service; required in production |

The API validates its environment at startup. Production configuration and operational steps are described in [the deployment guide](docs/deployment.md).

## Database commands

```powershell
pnpm --filter api db:generate
pnpm --filter api exec dotenv -e ../../.env -- prisma migrate deploy
pnpm --filter api db:seed
pnpm --filter api exec dotenv -e ../../.env -- prisma studio
```

`prisma migrate deploy` applies committed migrations without creating new ones. `db:seed` is for an empty development database only. See [architecture and data model](docs/architecture.md) for the implemented models and relationships.

## Quality checks

```powershell
pnpm lint
pnpm typecheck
pnpm test
pnpm build
```

The separate API and browser end-to-end commands are:

```powershell
pnpm --filter api test:e2e
pnpm --filter web test:e2e
```

The API test configuration expects test-only credentials/data; read the test configuration before running it against any database. The current test and acceptance evidence, including limitations, is in the [implementation report](docs/implementation-report.md).

## Documentation

- [Architecture and data model](docs/architecture.md)
- [API reference](docs/api-documentation.md) (live request schemas are also available from Swagger at `/docs`)
- [Authentication and permissions](docs/authentication.md)
- [Administrator manual](docs/user-manual-administrator.md)
- [Doctor manual](docs/user-manual-doctor.md)
- [Counsellor manual](docs/user-manual-counsellor.md)
- [Couple/partner manual](docs/user-manual-couple.md)
- [Deployment guide](docs/deployment.md)
- [Production readiness checklist](docs/production-checklist.md)
- [Implementation report and verified tests](docs/implementation-report.md)
- [Project progress](docs/PROGRESS.md) and [decisions](docs/DECISIONS.md)

