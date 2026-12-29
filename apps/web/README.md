# Santhana Siri Web App

This Next.js app provides the web workspaces for administrators, doctors, counsellors, and couples. Install dependencies and configure the database and secrets from the repository root; see the [main README](../../README.md).

## Run locally

From the repository root, start the API and web app together:

```powershell
pnpm dev
```

Or start only the web app with `pnpm dev:web`. Open <http://localhost:3000>. The browser API client reads `NEXT_PUBLIC_API_URL` and defaults to `http://localhost:3001`.

## Doctor workflow

- Doctor navigation includes Overview, Counsellors & teams, and Case review.
- Patient Search on Overview and Case review accepts a Couple ID or either partner's name. Search results are restricted to the doctor's active PHC assignments and open the existing clinical case page.
- The clinical case page links to counsellor-entered History, medical documents, clinical assessment and investigations, and referrals/follow-up. History's Back link returns to the same clinical case, including after a refresh; direct History access falls back to that couple's clinical assessment.
- The prominent Close Review action requires a signed case summary and confirmation. The API stores the doctor's identity and time in an append-only case-sheet version and audit event; the queue reflects completion.
- The final History completion action belongs to the counsellor workflow. It saves the history sections, validates required partner consent, marks history complete, and opens referrals/follow-up for the same Couple ID. It does not close the Doctor review.

## Checks

```powershell
pnpm --filter web typecheck
pnpm --filter web test
pnpm --filter web test:e2e
```

End-to-end tests require the configured development services and browser dependencies. Do not use real patient data for local testing.
