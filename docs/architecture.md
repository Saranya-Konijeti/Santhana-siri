# Architecture and data model

## Runtime overview

```text
Next.js website ─────┐
                     ├── REST/JSON + multipart ── NestJS API ── Prisma ── PostgreSQL
Expo Android/iOS ────┘                                 │
                                                       ├── private local files (development)
                                                       └── private S3-compatible storage (production)
```

The web and mobile clients share one API, database, validation package, TypeScript contracts and API client. There is no separate mobile backend. The pnpm workspace is:

- `apps/web`: Next.js App Router, React, TypeScript, Tailwind, Recharts and Lucide.
- `apps/mobile`: Expo SDK 58, React Native, Expo Router and SecureStore.
- `apps/api`: NestJS REST API, Passport/JWT, Swagger, Prisma and PostgreSQL.
- `packages/shared-types`: shared request/response and domain types.
- `packages/validation`: shared Zod request and environment schemas.
- `packages/api-client`: shared typed HTTP calls used by the native client.
- `packages/design-tokens`: shared visual tokens.

## Request and access flow

1. A browser signs in through `/auth/login`. The short-lived access token is held by the client; the refresh token is an `httpOnly` cookie and cookie-backed writes use a CSRF token. A native app uses `/auth/mobile/login` and stores its refresh token in Expo SecureStore.
2. NestJS validates request bodies with the shared Zod schemas. The JWT guard identifies protected users; role guards are used for role-specific actions.
3. Services enforce record-specific scope. `RecordAccessService` checks a counsellor's active couple assignment, a doctor's PHC assignment, or a partner's own couple membership. An out-of-scope record is returned as 404 to avoid confirming that it exists. Administrators do not receive clinical case-sheet access.
4. Prisma performs database reads/writes. Important registration operations are transactional; history/clinical saves carry versions so stale edits do not silently overwrite newer work.
5. The audit interceptor records action/actor/record metadata, not clinical request bodies. Sensitive-record access is separately audited where implemented.
6. Documents are validated, stored outside the public web root, and only served after access/release checks. Short-lived signed file links are not a replacement for the permission check.

## Authentication and security boundaries

- Password hashes use Argon2id. Refresh tokens are stored hashed and rotated; reuse can revoke a session family. Deactivated users have their sessions revoked.
- Browser sessions use an `httpOnly`, `SameSite=Lax` refresh cookie and CSRF protection. Mobile refresh tokens are stored with SecureStore and sent in the mobile refresh/logout body.
- An authenticated role is not sufficient by itself to access a couple record. Service methods also check record/PHC/assignment/partner scope.
- Sexual-history fields and their version snapshots are encrypted using `CASE_SHEET_ENCRYPTION_KEY`.
- Document uploads are size/type checked, renamed to random storage keys and image metadata is stripped. There is a ClamAV-compatible scan hook. Production startup requires the scanner to be configured.
- Web security headers use Helmet; the API uses CORS restricted to `WEB_ORIGIN`, input validation and a rate limiter.
- The rate limiter is in-process. A production deployment with multiple API instances needs a shared limiter before relying on a cluster-wide limit.

These controls are implementation features, not a security certification or legal compliance determination. Review [the production checklist](production-checklist.md).

## Implemented database models

`apps/api/prisma/schema.prisma` currently defines 48 Prisma models. The following are the actual schema names, grouped by purpose:

| Area | Models |
| --- | --- |
| Identity and authentication | `User`, `RefreshSession`, `ActivationToken`, `Person`, `PartnerProfile`, `ConsentRecord`, `AuditLog` |
| Organisation and assignment | `PHC`, `Village`, `DoctorProfile`, `CounsellorProfile`, `CounsellingTeam`, `CounsellingTeamMember`, `DoctorAssignment`, `CounsellorAssignment`, `CoupleAssignment`, `CoupleAssignmentHistory` |
| Registration and case records | `Couple`, `CoupleRegistration`, `FemaleMedicalHistory`, `MenstrualHistory`, `ObstetricHistory`, `MaleMedicalHistory`, `LifestyleHistory`, `SexualHistory`, `ClinicalExamination`, `PreliminaryAssessment`, `ClinicalClassification`, `ManagementPlanItem`, `CaseSummary`, `CaseSheetVersion` |
| Investigations and care | `InvestigationCatalogue`, `Investigation`, `InvestigationResult`, `CounsellingSession`, `Referral`, `ReferralStatusHistory`, `Appointment`, `FollowUp`, `FollowUpVisit`, `TreatmentRecord`, `PregnancyOutcome` |
| Documents and programme information | `MedicalReport`, `ReportReview`, `Notification`, `VisitorAnalytics`, `Announcement`, `ProgrammeKPISnapshot` |

Foreign keys relate a couple to its PHC, village, registration, partner profiles and care records. Each partner profile links a person/account to the shared couple, while partner-specific clinical data stays separately associated. Counsellor and doctor assignments define staff scope. Version and status-history records preserve changes rather than overwriting the clinical history. KPI values are computed from records; the optional snapshot model is not the source of truth.

The schema is the authoritative description for columns, enum values, indexes and relation cardinality. See [the schema notes](database-schema.md) for the model inventory.

## Web routes

Implemented route families include:

- Public entry and authentication: `/`, `/login`, `/change-password`
- Staff workspace: `/app`, `/app/staff`, `/app/counsellors`, `/app/locations`, `/app/case-review`
- Couple workflows: `/app/registration`, `/app/my-couples`, `/app/my-couples/[coupleId]`, `/app/my-couples/[coupleId]/history`, `/app/my-couples/[coupleId]/clinical`, `/app/my-couples/[coupleId]/review`, `/app/care/[coupleId]`, `/app/clinical-cases/[coupleId]`, `/app/documents/[coupleId]`
- Couple portal: `/app/patient`

Role-aware navigation is implemented; route visibility is not a substitute for API authorization.

## Mobile screens

Expo Router provides login/password change and role-specific route groups:

- Administrator: overview and counsellor list.
- Doctor: overview, counsellors, review queue and couple review.
- Counsellor: overview, assigned couples, registration, couple overview, history, care and documents.
- Couple: home, profile, appointments, notifications and released reports.
- Unsupported roles are directed to a safe unsupported screen.

The native app uses the same API and shared validation; it is not a WebView wrapper. Android and iOS acceptance limits are recorded in the [implementation report](implementation-report.md).

## Data, analytics and decisions

- Couple/person identifiers are generated independently of names and phone numbers.
- Draft case sections are stored on the server and versioned; sensitive history is not saved as an unencrypted local draft.
- Document metadata remains in PostgreSQL while file bytes use the configured private storage driver.
- Visitor analytics persist daily aggregates, not raw IP addresses or visitor identity.
- KPI formulas are implementation defaults documented in `spec/05-records-and-kpis.md`; programme-office confirmation remains outstanding.

## Known architecture limitations

- The request rate limiter is process-local and must be made shared before multi-instance production.
- Full route × role × record-scope HTTP matrix coverage is not present; route-role and focused service-scope tests exist separately.
- Mobile acceptance is partial: some authenticated Android journeys have not been accepted on device. No iOS native build acceptance is recorded.
- The repo's Session 09 migration has a historical `migrate dev` drift issue; do not accept a database reset prompt.
