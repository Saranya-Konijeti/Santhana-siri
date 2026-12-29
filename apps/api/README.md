# Santhana Siri API

The NestJS API serves the web and mobile workspaces. It uses PostgreSQL through Prisma, JWT authentication, role checks, and record-level scope checks. Start with the [repository setup](../../README.md) to configure the database and required secrets.

## Run locally

From the repository root:

```powershell
pnpm dev:api
```

The API defaults to <http://localhost:3001>. Swagger is available at `/docs` and the database health endpoint is `/health`. Set `API_PORT` and `WEB_ORIGIN` in `.env` when changing the local ports/origin.

## Doctor and case history endpoints

All endpoints below require an authenticated session. Doctor case access is limited to the doctor's active PHC assignments; counsellor history access also requires the existing counsellor scope.

| Endpoint | Access and behavior |
| --- | --- |
| `GET /organisation/couples/search?q=...` | Administrator or Doctor search by Couple ID or partner name. Doctor results are PHC-scoped. The endpoint continues to support counsellor assignment lookup. |
| `GET /case-sheet/review-queue` | Doctor review queue, including signed-summary and review-completion status. |
| `POST /couples/:coupleId/case-sheet/close-review` | Doctor only. Requires a signed case summary. Appends a case-sheet version with Doctor identity and completion time and writes an audit event. No database migration is required. |
| `GET /couples/:coupleId/history` and `PUT /couples/:coupleId/history` | Read and version counsellor-entered history under existing role and scope checks. Doctor history access remains read-only. |
| `PUT /couples/:coupleId/history/complete` | Counsellor only. Confirms saved history sections and partner consent, marks the history complete, and appends a version and audit event. It does not close a Doctor review. |

Review completion and history completion are recorded independently. Existing history, review versions, and audit entries are retained.

## Commands

Run from the repository root:

```powershell
pnpm --filter api typecheck
pnpm --filter api test
pnpm --filter api test:e2e
```

End-to-end tests require the separately configured test database. Never run tests or seed commands against a database containing real programme records.
