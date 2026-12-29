# Decisions

| Date | Decision | Why |
|---|---|---|
| 2026-12-24 | No patient self-registration; counsellor creates accounts | Prevents duplicate and unverified couple records |
| 2026-12-24 | Admin cannot open clinical case sheets | Programme administration does not need them |
| 2026-12-24 | Safety and coercion notes are never shown to either partner | A partner may be the source of the risk |
| 2026-12-24 | Medication and price tables from the district note are left out | The app must not prescribe, and prices change |
| 2026-12-24 | Private local file storage in development, S3-compatible in production | No cloud account needed to develop |
| 2026-12-24 | Node.js 20+ and pnpm 10.26.0 for the foundation | Pin a reproducible package-manager and runtime floor |
| 2026-12-24 | NestJS 11, Next.js 16, Expo SDK 58 and Prisma 6.19.1 | Use the generated current stable foundations while keeping direct PostgreSQL support |
| 2026-12-24 | API and Prisma environment loading from the monorepo root `.env` | Keeps one documented secret/config source and makes fresh-clone setup repeatable |
| 2026-12-24 | Separate male/female clinical models and partner-keyed lifestyle/examination rows | Partners can be assessed independently and later access can be record-scoped |
| 2026-12-24 | Yes/No/Not asked enum for clinical questions | Never turns an unanswered question into a false No |
| 2026-12-24 | Couple and person IDs use sequences plus a last-character check character | IDs are generated in one transaction later and are not derived from names or phones |
| 2026-12-24 | Argon2id password hashes and hashed refresh-token database sessions | Passwords are never stored plainly; refresh reuse can revoke a token family |
| 2026-12-24 | A single RecordAccessService enforces role and couple scope | Every later module uses the same outside-scope 404 behaviour |
| 2026-12-24 | Web refresh cookie with CSRF; mobile refresh body with SecureStore | Matches browser and native session transport requirements |
| 2026-12-24 | Counsellors have both a public `COUNSELLOR-*` ID and PHC assignments | Staff identity is independent of user UUID and doctor scope is explicit |
| 2026-12-24 | Couple reassignment writes both a new active assignment and an append-only history row | Reassignment is auditable and never silently overwrites prior ownership |
| 2026-12-24 | Web uses English/Telugu context with localStorage language preference | First-screen localization is consistent without storing clinical data locally |
| 2026-12-24 | Web access tokens stay in memory and refresh via httpOnly cookies | Avoids persisting bearer tokens in localStorage |
| 2026-12-24 | The browser CSRF double-submit token is readable at the app origin and sent on mutating requests | Refresh, password changes and logout must satisfy API CSRF validation, including after a page reload |
| 2026-12-24 | Administrators manage facilities and doctors; doctors manage counsellors and memberships within their assigned PHCs | Keeps staff operations within the role and PHC boundaries already enforced by the API |
| 2026-12-24 | Couple assignment search returns only the couple ID, programme status and PHC for authorised scope | Lets doctors assign/reassign cases without exposing partner names or clinical information in staff lookup |
| 2026-12-24 | Temporary staff passwords are shown once and new staff must change them at first login | Prevents a temporary credential from becoming a long-term account password |
| 2026-12-25 | Counsellors can select only PHCs and villages with an active counsellor assignment | Registration and facility choices must stay inside the counsellor's assigned scope |
| 2026-12-25 | Couple registration creates both partner accounts, consent rows, registration data and initial assignment in one serializable transaction | A failure must not leave a partly registered couple or only one partner account |
| 2026-12-25 | Each partner gives separate registration/account consent; temporary passwords are random, hashed and returned only in the one-time slip | Consent and credentials belong to each account holder and must not be retrievable later |
| 2026-12-25 | A possible duplicate in the counsellor's scope requires a continuation reason; a match outside scope reveals no identity and requires doctor review | Supports duplicate prevention without disclosing another counsellor's records |
| 2026-12-25 | Cohabitation start is stored separately from marriage date and both durations use completed calendar months | The dates can differ and the displayed/API values must reflect elapsed full months |
| 2026-12-25 | History drafts reuse the existing clinical models and save each section as an append-only, optimistic-concurrency version | Draft autosaves remain independently recoverable and stale edits cannot overwrite newer work |
| 2026-12-25 | Sexual-history data and its version snapshots use AES-256-GCM with a separately configured 32-byte `CASE_SHEET_ENCRYPTION_KEY` | Sensitive notes must not be stored as plaintext; legacy columns are encrypted and cleared by the migration backfill |
| 2026-12-25 | Clinical history stays on the server as incomplete drafts; unanswered yes/no fields default to `NOT_ASKED` | No unsecured device draft is created and an unanswered question is never interpreted as “No” |
| 2026-12-25 | Examination/investigation are counsellor-owned; classification, management and sign-off are doctor-owned; Stage 2D preliminary assessment is shared as recorded in the 2026-12-27 follow-up decision | Keeps responsibility clear, protects counsellor-entered data and preserves an auditable history |
| 2026-12-25 | BMI is derived by the API from examination height and weight; referral priority remains a staff-entered value | Derived measures stay consistent, and the software does not invent a clinical priority |
| 2026-12-25 | Doctor investigation review is stored separately from investigation results and counsellor notes | A review cannot silently replace the staff-entered result |
| 2026-12-25 | Summary sign-off records the authenticated doctor's name and locks that version; later edits create a new unsigned version | The signed record remains identifiable and preserved while corrections can still be made |
| 2026-12-25 | Session 10 reuses the existing counselling, referral, appointment, follow-up, treatment, pregnancy-outcome and notification tables | The workflow fits the existing data model, so it does not need a schema migration |
| 2026-12-25 | Shared Zod schemas validate counselling topic/category combinations and normalize blank optional follow-up fields | The API and web form must enforce the same constraints, including ordinary empty form controls |
| 2026-12-25 | Pregnancy achievement is recorded on a follow-up visit and its outcome is stored in a separate pregnancy-outcome record | A pregnancy and a later outcome such as live birth are different programme events |
| 2026-12-25 | Referral slips use a restricted data projection and omit partner and sensitive-history details | Printed referrals need only the referral and facility details required for continuity of care |
| 2026-12-25 | Workflow notifications contain generic message codes and are visible only to the authenticated staff user who owns them | Notifications must not expose couple clinical details or another staff member's messages |
| 2026-12-25 | Document content is validated by file signatures, image metadata is removed, and bytes go to private local or encrypted S3-compatible storage | A file name or extension is not proof of content, and reports must never be placed in a public web folder |
| 2026-12-25 | Reports remain hidden until a doctor releases them to each intended partner; cross-partner access also requires the owner's active recorded consent | Consent and reviewer release are separate gates, checked again when the signed file is fetched |
| 2026-12-25 | Download links are HMAC-signed for five minutes and the authenticated account, report status, scope, release and consent are rechecked on use | A copied or stale link must not bypass a changed permission or revoked release |
| 2026-12-25 | The patient portal uses explicit field projections, generic notification text and a separate profile/history summary | Private safety and counselling notes must not leak through nested records or notification text |
| 2026-12-25 | Session 12 implements the proposed registration, evaluation, investigation, referral, treatment, conception and live-birth KPI definitions; immature 12/21-month outcome cohorts are excluded from the rate denominator and marked provisional | Avoids treating an incomplete observation window as a final rate; the programme office still needs to confirm these proposed defaults |
| 2026-12-25 | ExcelJS 4.4.0 and PDFKit 0.17.2 generate register exports; Noto Sans Telugu 5.3.1 is embedded in PDFs under SIL Open Font License 1.1 | Excel and PDF output remain server-generated, and Telugu glyphs do not depend on fonts installed on the host |
| 2026-12-25 | Visitor analytics use a signed, opaque first-party cookie for approximate daily browser counts and persist only daily aggregate totals | No raw IP address, user agent, visitor token or health information is stored in analytics; browsers opting out with Do Not Track are not counted |
| 2026-12-25 | Announcements are bilingual, admin-managed general programme notices, separate from couple records and audited on create/publish changes | Shared notices must not be a channel for patient names, couple IDs or case information |
| 2026-12-25 | The patient app uses Expo Router 58.1.2, SecureStore 58.0.4, FileSystem 58.0.18 and Sharing 58.0.25; patient portal data stays in memory and report files are staged temporarily for native viewing/sharing | The native app needs platform-appropriate navigation and secure refresh-token storage without persisting patient records or report files on the device |
| 2026-12-25 | If a bundled UI font fails to load, the app logs the error and continues with platform fonts | A missing presentation asset should not prevent a patient from reaching login or their portal |
| 2026-12-25 | Counsellor mobile screens call the existing role- and assignment-scoped API routes and shared Zod contracts | Mobile must not create a second case-history format or bypass server authorization |
| 2026-12-25 | Mobile clinical forms keep edits in memory until an explicit server save; history sections use expected-version saves and block leaving with unsaved edits unless the counsellor confirms | Clinical notes must not be persisted in unsecured device storage, and concurrent edits must not silently overwrite one another |
| 2026-12-25 | Sexual history is hidden until both partner consents are recorded and remains subject to server encryption and access checks | Client-side consent UI supplements but does not replace server-side privacy enforcement |
| 2026-12-25 | Camera captures use a temporary FileSystem handle that is removed after upload or screen exit; document picker assets are sent directly without copying them into app cache | Clinical documents must not be retained locally after the upload workflow |
| 2026-12-25 | Expo Image Picker 58.0.10 and Document Picker 58.0.5 provide the SDK 58-compatible camera and file selection flows; Expo Go compatibility was checked | The existing Expo Go runtime can exercise the screens without adding another native library |
| 2026-12-25 | Session 14 cross-device acceptance uses seeded synthetic counsellor and couple records only | Verifies mobile and web read the same versioned history without using programme data; the test marker is explicitly synthetic |
| 2026-12-25 | Mobile doctor and admin screens reuse the existing role- and record-scoped APIs and shared validation; doctor edits use existing optimistic versions and admin metrics remain aggregate | Mobile must not create new authorization rules, weaken server checks, or expose clinical records to programme administration |
| 2026-12-25 | API rate limiting remains 100 requests per client IP per minute by default; `API_RATE_LIMIT_MAX_REQUESTS` is validated configuration and Playwright alone raises it to 1000 | Keep production protection intact while allowing a bursty serialized browser acceptance run |
| 2026-12-25 | Dependency advisories are resolved with targeted pnpm overrides, with `uuid` pinned exactly to 11.1.1 | The floating patched range selected an ESM build that broke Jest's CommonJS ExcelJS import |
| 2026-12-25 | Recharts dashboard tooltips use a fixed x-position to avoid horizontal overflow | The responsive browser check found the tooltip could extend past the viewport at desktop width |
| 2026-12-25 | Authorization verification discovers routes and tests declared role metadata separately from service-level record-scope tests | Route decorators alone cannot prove couple ownership, PHC assignment or partner consent; full route × role × record-scope HTTP coverage remains a known gap |
| 2026-12-26 | Session 17 documentation records the implemented routes, screens, models and test output rather than treating the specs as proof of delivery | Setup and deployment instructions must match the source and preserve known limitations |
| 2026-12-26 | Production documentation makes institutional, legal/privacy and clinical approval an explicit release gate and does not claim compliance | Technical checks cannot substitute for programme ownership, qualified legal advice or authorised clinical review |
| 2026-12-27 | At the user's request, the clinical assessment page ends after Stage 2D; Stage 3 and subsequent decision/review UI is removed while its API and stored data remain intact | Hide the requested sections without deleting saved clinical decisions or changing backend access rules |
| 2026-12-27 | Counsellors and doctors can edit and save Stage 2D preliminary assessment; later clinical classification, management and summary remain doctor-only | The user confirmed counsellors need working dropdowns and findings while completing the couple case sheet, without broadening access to the removed downstream decisions |
| 2026-12-27 | Investigation removal is staged in the form and archives saved records on versioned save; archived rows stay in history and leave active investigation lists | Supports correcting custom or catalogue entries without hard-deleting clinical records |
| 2026-12-27 | Keep the Effect security override within major version 3 for Prisma 6.19.1 | Prisma's config declares Effect 3; resolving the override to Effect 4 prevents Prisma Client generation and API startup |
| 2026-12-29 | Align the web brand palette more closely with the Santhana Siri logo | Use the logo's deeper navy, magenta and warm gold tones consistently across public and authenticated screens |
| 2026-12-29 | Normalize couple assignment search input | Accept full IDs, hyphen-free IDs and numeric sequence numbers while keeping all results inside the caller's role and PHC scope |
| 2026-12-29 | Show current counsellor cases and doctor PHC caseloads in staff management | Keep workload visibility to programme IDs, status, PHC and assignment owner; doctors are linked to PHCs rather than directly to couples |

## To confirm with the programme office
- KPI definitions and observation periods (docs/spec/05).
- Who may release documents to patients (current: doctors only).
- Whether admins need access to names (current: audited lookup only).
- Minimum registration ages (current: female 18, male 21).
