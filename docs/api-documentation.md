# API reference

The API is a NestJS REST service. Its generated Swagger UI is served at `/docs` when the API is running. Swagger and the shared Zod schemas are authoritative for request and response shapes; this file is an index of the implemented route surface, not a replacement for those schemas.

Unless marked otherwise, routes below require a bearer access token and service-level authorization. Role-level access is summarized but the caller's actual PHC, counsellor assignment, couple membership, document state and consent are checked in services. Out-of-scope couple requests return 404. Cookie-backed web writes also require the CSRF header. The global rate limiter applies.

Base URL in development: `http://localhost:3001`.

## Service

| Method | Path | Access | Purpose |
| --- | --- | --- | --- |
| `GET` | `/` | Public | Basic API greeting. |
| `GET` | `/health` | Public | API/database connectivity; returns 503 when the database check fails. |

## Authentication (`/auth`)

| Method | Path | Access | Purpose |
| --- | --- | --- | --- |
| `POST` | `/auth/login` | Public | Web login; sets refresh and CSRF cookies and returns access token. |
| `POST` | `/auth/mobile/login` | Public | Native login; returns access and refresh tokens. |
| `POST` | `/auth/refresh` | Refresh session | Rotates web refresh session and refresh/CSRF cookies. |
| `POST` | `/auth/mobile/refresh` | Refresh session | Rotates a mobile refresh session from request body. |
| `POST` | `/auth/logout` | Refresh session | Revokes browser session and clears cookies. |
| `POST` | `/auth/mobile/logout` | Refresh session | Revokes mobile session from request body. |
| `GET` | `/auth/me` | Authenticated | Returns the current principal. |
| `POST` | `/auth/password/change` | Authenticated | Changes the current user's password. |
| `POST` | `/auth/admin/reset/request` | Administrator | Starts an assisted password reset. |
| `POST` | `/auth/reset/complete` | Reset token | Completes reset using the one-time reset token. |
| `POST` | `/auth/admin/users/:userId/activate` | Administrator | Activates an account. |
| `POST` | `/auth/admin/users/:userId/deactivate` | Administrator | Deactivates an account and revokes sessions. |
| `GET` | `/auth/couples/:coupleId/access` | Authenticated, audited | Checks record scope without returning the record. |

## Organisation (`/organisation`)

| Method | Path | Access | Purpose |
| --- | --- | --- | --- |
| `GET` | `/organisation/phcs` | Staff, scoped | Lists visible PHCs. |
| `POST` | `/organisation/phcs` | Administrator | Creates a PHC. |
| `PATCH` | `/organisation/phcs/:phcId` | Administrator | Updates a PHC. |
| `GET` | `/organisation/phcs/:phcId/villages` | Staff, scoped | Lists PHC villages. |
| `POST` | `/organisation/phcs/:phcId/villages` | Staff, scope checked | Creates a village. |
| `PATCH` | `/organisation/villages/:villageId` | Administrator | Updates a village. |
| `GET` | `/organisation/doctors` | Administrator | Lists doctors. |
| `POST` | `/organisation/doctors` | Administrator | Creates a doctor account/profile. |
| `PATCH` | `/organisation/doctors/:profileId` | Administrator | Updates doctor details. |
| `POST` | `/organisation/doctors/:profileId/phc-assignments` | Administrator | Assigns a doctor to a PHC. |
| `GET` | `/organisation/counsellors` | Staff, scoped | Lists counsellors visible to the caller. |
| `POST` | `/organisation/counsellors` | Authorized staff, scope checked | Creates a counsellor. |
| `PATCH` | `/organisation/counsellors/:profileId` | Authorized staff, scope checked | Updates counsellor details. |
| `GET` | `/organisation/counsellors/:profileId/activity` | Authorized staff, scope checked | Retrieves counsellor activity. |
| `GET` | `/organisation/teams` | Staff, scoped | Lists visible counselling teams. |
| `POST` | `/organisation/teams` | Administrator | Creates a team. |
| `POST` | `/organisation/teams/:teamId/members/:counsellorProfileId` | Authorized staff, scope checked | Adds a counsellor to a team. |
| `GET` | `/organisation/couples/search` | Authorized staff, scope checked | Searches couples with restricted summary fields. |
| `POST` | `/organisation/couples/:coupleId/assignment` | Authorized staff, scope checked | Assigns or reassigns a couple; writes history. |
| `GET` | `/organisation/couples/:coupleId/assignment/history` | Authorized staff, scope checked | Reads assignment history. |

## Couples and clinical records

| Method | Path | Access | Purpose |
| --- | --- | --- | --- |
| `POST` | `/couples/registration/duplicate-check` | Authenticated counsellor, scope checked | Checks possible duplicates without disclosing another record. |
| `POST` | `/couples/registration` | Authenticated counsellor, scope checked | Transactionally registers a couple and creates partner accounts. |
| `GET` | `/couples/mine` | Authenticated, scoped | Lists couples available to the current role. |
| `GET` | `/couples/:coupleId` | Authenticated, record scoped | Reads permitted couple overview. |
| `GET` | `/couples/:coupleId/history` | Authenticated, record scoped | Reads case-history sections. |
| `PUT` | `/couples/:coupleId/history` | Authenticated, record scoped | Saves a versioned history draft. |
| `GET` | `/couples/:coupleId/case-sheet/clinical` | Authenticated, record scoped | Reads clinical sections/review information. |
| `GET` | `/couples/:coupleId/case-sheet/catalogue` | Authenticated, record scoped | Lists the investigation catalogue for a partner sex. |
| `PUT` | `/couples/:coupleId/case-sheet/clinical` | Authenticated, record scoped | Saves clinical sections with version checks. |
| `PUT` | `/couples/:coupleId/case-sheet/investigations/review` | Doctor, record scoped | Reviews an investigation. |
| `POST` | `/couples/:coupleId/case-sheet/review` | Doctor, record scoped | Adds a doctor review. |
| `POST` | `/couples/:coupleId/case-sheet/sign-off` | Doctor, record scoped | Signs off a clinical version. |
| `GET` | `/case-sheet/review-queue` | Doctor, PHC scoped | Lists cases awaiting doctor review. |

## Counselling, referrals, appointments and follow-up

| Method | Path | Access | Purpose |
| --- | --- | --- | --- |
| `GET` | `/couples/:coupleId/care` | Authenticated, record scoped | Reads care workflow information. |
| `POST` | `/couples/:coupleId/care/sessions` | Authenticated, record scoped | Creates a counselling session. |
| `PUT` | `/couples/:coupleId/care/sessions/:sessionId/status` | Authenticated, record scoped | Updates session status. |
| `POST` | `/couples/:coupleId/care/appointments` | Authenticated, record scoped | Creates an appointment. |
| `PUT` | `/couples/:coupleId/care/appointments/:appointmentId/status` | Authenticated, record scoped | Updates appointment status. |
| `POST` | `/couples/:coupleId/care/referrals` | Authenticated, record scoped | Creates a referral. |
| `PUT` | `/couples/:coupleId/care/referrals/:referralId/status` | Authenticated, record scoped | Changes referral status and records history. |
| `GET` | `/couples/:coupleId/care/referrals/:referralId/slip` | Authenticated, record scoped | Returns a restricted referral slip. |
| `POST` | `/couples/:coupleId/care/follow-up-visits` | Authenticated, record scoped | Records a follow-up visit. |
| `GET` | `/couples/:coupleId/care/overdue-follow-ups` | Authenticated, record scoped | Lists overdue follow-ups in scope. |
| `GET` | `/care/notifications` | Authenticated, owner scoped | Lists current user's notifications. |
| `PUT` | `/care/notifications/:notificationId/read` | Authenticated, owner scoped | Marks a notification read. |

## Documents and couple portal

| Method | Path | Access | Purpose |
| --- | --- | --- | --- |
| `GET` | `/couples/:coupleId/documents` | Authenticated staff, record scoped | Lists documents for a couple. |
| `POST` | `/couples/:coupleId/documents` | Authenticated staff, record scoped | Uploads one document (multipart; maximum 15 MiB). |
| `GET` | `/documents/:reportId/download-url` | Authenticated, document permission checked | Issues a short-lived signed file URL. |
| `PUT` | `/documents/:reportId/status` | Authenticated, role/state checked | Reviews, releases, revokes or archives a document as permitted. |
| `GET` | `/documents/:reportId/file` | Signed URL token | Streams a file after validating the signature and current permissions; private/no-store response. |
| `GET` | `/patient/portal` | Authenticated couple account | Returns the current partner's safe portal projection. |
| `PUT` | `/patient/notifications/:notificationId/read` | Authenticated, owner scoped | Marks a patient notification read. |
| `PUT` | `/patient/reports/:reportId/sharing-consent` | Authenticated partner, record scoped | Updates partner document-sharing consent. |

## Analytics and announcements

Dashboard and register routes require an authenticated administrator, doctor or counsellor; each receives the scope enforced by the service. Announcements administration is administrator-only.

| Method | Path | Access | Purpose |
| --- | --- | --- | --- |
| `GET` | `/analytics/dashboard` | Staff role, scoped | Returns dashboard aggregates for query filters. |
| `GET` | `/analytics/filters` | Staff role, scoped | Returns permitted filter choices. |
| `GET` | `/analytics/register` | Staff role, scoped | Reads the PHC register projection. |
| `GET` | `/analytics/register/export` | Staff role, scoped, export audited | Streams CSV, XLSX or PDF; query validates date range/format/language. |
| `GET` | `/analytics/announcements` | Authenticated staff | Lists published announcements. |
| `GET` | `/analytics/announcements/manage` | Administrator | Lists announcements for management. |
| `POST` | `/analytics/announcements` | Administrator | Creates an announcement. |
| `PATCH` | `/analytics/announcements/:id` | Administrator | Updates/publishes an announcement. |
| `POST` | `/analytics/visitor` | Public | Records a privacy-preserving home-page aggregate event. |

## Error and data-handling notes

- Invalid request data returns a validation error; unknown and out-of-scope records are not interchangeable with successful empty results.
- The signed document file URL is time-limited and still rechecks permission/release/consent at download time.
- Do not put clinical details, names or report contents in URLs, notification text or client logs.
- Do not call unreleased or not-yet-implemented spec endpoints. No separate API is provided for features absent from this route list.

