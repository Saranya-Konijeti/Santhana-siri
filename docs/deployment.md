# Deployment guide

This is an operational guide for preparing the current code for a controlled environment. Following it does **not** mean that institutional, clinical, privacy or legal approval has been granted. Production remains blocked until the [production checklist](production-checklist.md) has been completed and signed by the responsible authorities.

## Deployment shape

- Build and run `apps/api` and `apps/web` as separate Node.js services behind HTTPS.
- Run PostgreSQL on a supported, access-restricted service with encrypted connections and tested backups.
- Run `apps/mobile` as a native Expo application configured to call the production API over HTTPS. A phone must not use `localhost`.
- Store clinical files in a private S3-compatible bucket with restricted service credentials and server-side encryption. Do not expose bucket objects directly or enable public access.
- Run a reachable ClamAV-compatible service for the document scan hook.
- The current API rate limiter is process-local. Resolve the shared-rate-limit requirement before running multiple API instances.

## Database and environment separation

Create separate PostgreSQL environments for:

- Development
- Testing
- Production

The production database must:

- Use a restricted application database user with only the permissions required by the API.
- Reject connections from unapproved networks and hosts.
- Require encrypted connections.
- Have encrypted, access-controlled backups.
- Be restored into an isolated test environment periodically to verify recovery.

Do not use a developer's local PostgreSQL database or a shared development database as production. Never run the development seed against production.

## Configure production secrets

Do not copy development `.env` values into production. Use the deployment platform's secret manager and provide values to the API at runtime.

| Setting | Production requirement |
| --- | --- |
| `NODE_ENV` | `production` |
| `DATABASE_URL` | Production PostgreSQL connection with least-privilege app credentials |
| `API_PORT` | Port exposed only behind the trusted HTTPS proxy |
| `API_ORIGIN`, `WEB_ORIGIN` | Correct HTTPS origins; `WEB_ORIGIN` must match the browser application |
| `JWT_SECRET`, `JWT_REFRESH_SECRET` | Distinct random secrets, at least 32 characters; set rotation/incident procedures |
| `CASE_SHEET_ENCRYPTION_KEY` | Stable 32-byte key, backed up separately; losing/changing it can make encrypted history unreadable |
| `DOCUMENT_DOWNLOAD_SECRET` | Random signing secret; required in production |
| `DOCUMENT_STORAGE_DRIVER` | `s3` with private bucket |
| `S3_REGION`, `S3_BUCKET`, `S3_ACCESS_KEY_ID`, `S3_SECRET_ACCESS_KEY` | Required S3-compatible storage configuration; use least privilege |
| `S3_ENDPOINT` | Set only if the S3-compatible service requires a custom endpoint |
| `VIRUS_SCAN_HOST`, `VIRUS_SCAN_PORT` | Reachable scanner; production startup validation requires the host |
| `API_RATE_LIMIT_MAX_REQUESTS` | Set according to operational traffic and a shared limiter design |

The API validates key production settings when it starts. Do not put secret values in build arguments, source maps, logs, screenshots, CI output or issue reports.

## Release procedure

1. Obtain production checklist approvals and confirm that a non-production environment has completed the same migration/release.
2. Back up the database and verify that the backup can be restored into an isolated database.
3. Take a deployment artifact from a reviewed source revision. Install the pinned workspace dependencies with `pnpm install --frozen-lockfile`.
4. Configure production environment variables, persistent private file storage, object-store permissions, scanner connectivity and TLS termination.
5. Apply additive migrations once, as a controlled release step:

   ```powershell
   pnpm --filter api exec dotenv -e ../../.env -- prisma migrate deploy
   pnpm --filter api db:generate
   ```

   In production, supply environment values via the deployment system rather than a checked-in `.env`. Never use `prisma db push` as the production schema-change process.
6. Build the workspace with `pnpm build`, publish the API/web build artifacts, and start each service using the platform's managed process supervisor.
7. Check `/health`, `/docs` availability according to policy, web login, mobile API connectivity, database connectivity and a synthetic upload/review/release/download workflow.
8. Confirm logs contain no clinical values; monitor errors, availability, storage capacity and backup jobs.
9. Keep a rollback procedure for application artifacts and a separately reviewed database migration recovery plan. Do not blindly roll back a destructive database migration.

## Database backup and restore

Use PostgreSQL `pg_dump` custom format and `pg_restore`; keep encrypted backups in a separate restricted location and retain encryption keys separately. Run restore drills against an isolated database, never over production.

The documented Session 16 drill used `pg_dump` to make a custom-format dump, restored it with `pg_restore` into a temporary database, verified that 49 public tables were present, then removed the temporary database and dump. That is evidence of a past drill, not a substitute for recurring, production-specific restore tests. Record each production drill's timestamp, operator, source/target, row/table verification, duration and cleanup.

The encrypted case-sheet key and document-storage data are part of recovery planning; a database-only backup is not sufficient to restore readable clinical records and files.

## Operational cautions

- Never run the development seed against production.
- The development `db:migrate` command invokes `prisma migrate dev`; historical migration drift is recorded for Session 09. Do not accept a reset prompt.
- Rate limiting is process-local today. Do not assume API instances share counters.
- The current mobile login and patient-report acceptance gaps must be closed before claiming a supported production mobile workflow.
- Configure monitoring without capturing request bodies, health details, query-string tokens or uploaded content.

