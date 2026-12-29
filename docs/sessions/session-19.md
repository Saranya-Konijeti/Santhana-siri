# Session 19: Staff case rosters

**Read first:** `docs/PROGRESS.md`, `docs/DECISIONS.md`, `docs/spec/01-overview-and-roles.md`, `docs/spec/07-ui-ux-and-mobile.md`

## Build

- Show each counsellor's active couple assignments in the counsellor management table.
- Show an administrator each doctor's active PHCs, PHC-wide couple roster, and counsellors linked to those PHCs or cases.
- Keep case views to couple ID, programme status, PHC and assigned counsellor. Do not return partner names or clinical fields.
- Enforce administrator access and paginate doctor case rosters.

## Done when

- Focused service tests prove admin-only doctor caseload access and PHC-scoped programme projections.
- Browser acceptance verifies doctor caseload expansion and counsellor assigned-case visibility.
- Workspace lint, typecheck, tests and build are run and recorded in `docs/PROGRESS.md`.
