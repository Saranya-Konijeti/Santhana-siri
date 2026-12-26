# Session 17 implementation report

This report is checked against the current source tree and test commands. It describes implemented code, not all requested items in `docs/spec/`.

## Delivered capabilities

- **Authentication and authorization:** Argon2id accounts, JWT access tokens, hashed/rotated refresh sessions, web cookie + CSRF flow, native refresh flow, role guards, record/PHC/assignment/partner-scope checks, assisted reset, activation/deactivation and audit metadata.
- **Organisation:** PHC/village, doctor/counsellor, team, doctor-PHC and couple-counsellor assignment operations.
- **Registration and case records:** transactional couple/partner registration, duplicate check, versioned history drafts, encrypted confidential sexual history, clinical assessment/investigation workflows, doctor review and sign-off.
- **Care:** counselling sessions, appointments, referrals/status history, referral slips, follow-up visits and notifications.
- **Documents and patient portal:** private local or S3-compatible storage, constrained uploads, scan hook, doctor-controlled review/release, partner-consent checks, signed short-lived downloads and safe portal projections.
- **Programme reporting:** scoped dashboards, filters, register, CSV/XLSX/PDF exports, privacy-preserving daily visitor aggregates and admin-managed bilingual announcements.
- **Web:** public landing/login and workspaces for administrator, doctor, counsellor and couple roles, with case, care, register, document and patient views.
- **Mobile:** Expo role groups for administrator, doctor, counsellor and couple, including authentication, role dashboards and role-specific case/report/appointment screens.
- **Docs/deployment:** README setup, architecture/model overview, API route index, separate manuals for four roles, deployment procedure, production gate checklist and session learning notes.

## Incomplete or not accepted

- Android login/dashboard acceptance remains incomplete. Session 15 recorded synthetic admin and counsellor app login failures even though the corresponding direct API checks succeeded. Doctor/couple authenticated screens were not verified then; Session 13's patient report flow also remains unverified on-device. Session 14's counsellor Android workflow and phone-to-web history sync were verified.
- No iOS native build/device acceptance is recorded; iOS builds require EAS or a Mac.
- The exhaustive route × role × record-scope HTTP matrix is not implemented. The route/declared-role matrix and focused service-level record-scope tests are separate.
- KPI formulas are proposed defaults and still need programme-office confirmation.
- Production secrets, S3/private bucket, ClamAV, institutional hosting and legal/clinical/privacy approval must be supplied and reviewed by the deploying institution.
- The request rate limiter is process-local and needs shared infrastructure before a multi-instance production deployment.
- Historical Session 09 migration drift can trigger a reset prompt with `prisma migrate dev`; do not accept the reset. `prisma migrate deploy` is the documented release path pending reconciliation.
- Session 10 care workflow and Session 11 document screens were not manually exercised with a live programme account; all acceptance so far uses synthetic data.

## Technology and source of truth

| Layer | Implemented technology |
| --- | --- |
| Web | Next.js 16, React 19, TypeScript, Tailwind CSS, Recharts, Lucide |
| Mobile | Expo SDK 58, React Native 0.88, Expo Router, SecureStore |
| API | Node.js 20+, NestJS 11, REST, Passport/JWT, Swagger |
| Persistence | PostgreSQL, Prisma 6.19 |
| Shared packages | TypeScript contracts, Zod validation, typed API client and design tokens |
| Files | Private local development storage or S3-compatible storage; ClamAV-compatible scan hook |
| Tests | Jest, Node test runner, Supertest and Playwright |

Exact versions are in workspace package manifests and decisions are recorded in `docs/DECISIONS.md`.

## Prisma tables/models

The current Prisma schema defines 48 models:

`User`, `RefreshSession`, `ActivationToken`, `Person`, `PHC`, `Village`, `Couple`, `PartnerProfile`, `CoupleRegistration`, `DoctorProfile`, `CounsellorProfile`, `CounsellingTeam`, `CounsellingTeamMember`, `DoctorAssignment`, `CounsellorAssignment`, `CoupleAssignment`, `CoupleAssignmentHistory`, `FemaleMedicalHistory`, `MenstrualHistory`, `ObstetricHistory`, `MaleMedicalHistory`, `LifestyleHistory`, `SexualHistory`, `ClinicalExamination`, `PreliminaryAssessment`, `ClinicalClassification`, `ManagementPlanItem`, `CaseSummary`, `CaseSheetVersion`, `InvestigationCatalogue`, `Investigation`, `InvestigationResult`, `CounsellingSession`, `Referral`, `ReferralStatusHistory`, `MedicalReport`, `ReportReview`, `Appointment`, `FollowUp`, `FollowUpVisit`, `TreatmentRecord`, `PregnancyOutcome`, `ConsentRecord`, `AuditLog`, `VisitorAnalytics`, `Notification`, `Announcement`, `ProgrammeKPISnapshot`.

See `apps/api/prisma/schema.prisma` for exact columns, constraints, enum values and relationships. KPI snapshots are not the source of truth; analytics are computed from operational records.

## API endpoints

Base development address: `http://localhost:3001`; Swagger: `/docs`; health: `GET /health`.

Implemented endpoint families:

- `GET /`
- Authentication/session/password/account operations under `/auth/*`
- Facility/staff/team/assignment operations under `/organisation/*`
- Registration and couple lookup under `/couples/*`
- History under `/couples/:coupleId/history`
- Clinical assessment and review under `/couples/:coupleId/case-sheet/*`, plus `/case-sheet/review-queue`
- Care under `/couples/:coupleId/care/*` and `/care/notifications`
- Document storage/review under `/couples/:coupleId/documents`, `/documents/*`, and patient view under `/patient/*`
- Analytics/register/exports/announcements under `/analytics/*`
- Privacy-preserving visitor event at `POST /analytics/visitor`

The [API reference](api-documentation.md) enumerates the paths and provides access summaries. The Swagger UI and shared Zod schemas define payloads.

## Web routes and mobile screens

Web routes: `/`, `/login`, `/change-password`, `/app`, `/app/staff`, `/app/counsellors`, `/app/locations`, `/app/case-review`, `/app/registration`, `/app/my-couples`, `/app/my-couples/[coupleId]`, `/app/my-couples/[coupleId]/history`, `/app/my-couples/[coupleId]/clinical`, `/app/my-couples/[coupleId]/review`, `/app/care/[coupleId]`, `/app/clinical-cases/[coupleId]`, `/app/documents/[coupleId]` and `/app/patient`.

Mobile screens (Expo Router groups):

- Shared/auth: launch, login, password change and unsupported-role screen.
- Administrator: overview dashboard and counsellor list.
- Doctor: overview dashboard, counsellor list, review queue and couple review.
- Counsellor: overview dashboard, couples list, registration, couple overview, history, care and documents.
- Couple: home dashboard, profile, appointments, notifications and reports.

The role manuals document the implemented user flows and their safety boundaries.

## Verification run for Session 17

Executed from the repository root on 2026-12-26:

| Command | Result |
| --- | --- |
| `pnpm lint` | Passed (all workspace lint scripts). |
| `pnpm typecheck` | Passed (all workspace TypeScript checks). |
| `pnpm test` | Passed: API 21 suites / 182 tests; API-client 8 tests; web 1 test; mobile 1 test. Total: 192 passing tests; no failures. |
| `pnpm build` | Passed: NestJS API and Next.js production build. Next generated the site routes; mobile has no root build script, so no native application binary was built by this command. |

The above is the actual Session 17 run. It did not execute E2E tests. Additional acceptance evidence recorded for Session 16: API E2E 14 tests; web Playwright E2E 21 tests, including responsive/accessibility coverage; authorization checks across 97 declared role/missing-role policy cases; PostgreSQL backup/restore drill restored 49 public tables. See `docs/PROGRESS.md` for the evidence and caveats. The full route × role × record-scope HTTP matrix remains a coverage gap.

## Commands to run the project

From the repository root after installing dependencies, configuring `.env`, creating databases and applying migrations:

```powershell
pnpm --filter api db:generate
pnpm --filter api db:seed
pnpm dev
pnpm dev:mobile
```

Use separate terminals for `pnpm dev` and `pnpm dev:mobile`. For checks, run `pnpm lint`, `pnpm typecheck`, `pnpm test` and `pnpm build`. Full setup and mobile LAN configuration are in the [README](../README.md).

