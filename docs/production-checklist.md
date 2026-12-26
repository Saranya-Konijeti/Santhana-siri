# Production readiness and review checklist

**Release gate:** this project is not approved for production use until every applicable item has evidence, an owner and a sign-off. Legal/privacy and clinical reviews are decisions for the competent authorities, not software claims.

## Institutional and programme review

- [ ] District institution/programme owner approves purpose, operating scope, data controller/processor responsibilities, user roles and hosting location.
- [ ] DM&HO/programme office confirms KPI definitions, reporting cohorts, observation periods and suppression rules in `docs/spec/05-records-and-kpis.md`.
- [ ] Programme office confirms who may release patient documents and what partner-level consent is required.
- [ ] Programme office confirms minimum registration ages, duplicate-resolution practice and staff authority/assignment procedures.
- [ ] Named owners, escalation contacts, user onboarding/offboarding and support hours are documented.
- [ ] Programme committee membership/contact content is approved and maintained without hardcoded officials in source.

## Legal, privacy and ethics review

- [ ] Qualified Indian counsel reviews applicability and implementation obligations for the Digital Personal Data Protection Act 2023 and DPDP Rules 2025, ART (Regulation) Act 2021, PC&PNDT Act and other applicable laws.
- [ ] No one represents the application as legally compliant until counsel and the institution approve the controls and evidence.
- [ ] Privacy notice, consent text, purpose limitation, consent version/language, withdrawal, retention, correction and grievance procedures are approved.
- [ ] Data protection impact/risk assessment, threat model, breach response, incident notification and lawful disclosure procedures are signed off.
- [ ] Records and access controls are reviewed for partner privacy, especially sexual history, coercion/safety disclosures, report sharing and exports.
- [ ] Hosting region, subprocessors, vendor contracts, data-transfer terms and retention/deletion/archive schedule are approved.
- [ ] Research, evaluation or analytics reuse is prohibited unless separately authorised and consented as required.

## Clinical and safeguarding review

- [ ] Authorised clinical lead approves each form, label, reminder, workflow, status, investigation catalogue, referral content and patient-facing phrase.
- [ ] Reviewers confirm reminders are educational, not diagnoses, and that the app does not invent treatment, prescriptions, urgency or referral priority.
- [ ] Clinicians validate the fields and review/sign-off workflow against district practice and the current case sheet.
- [ ] Safeguarding lead approves access, escalation and documentation procedures for coercion, violence, trauma and acute-risk disclosures.
- [ ] Clinical owners review the patient portal projections, bilingual copy, PDFs, notifications, exports and all logging paths for sensitive-data leakage.
- [ ] Staff training and patient communication explain that the app is not emergency care or a substitute for clinician advice.
- [ ] Accessibility, Telugu translations, readability and usability are reviewed with appropriate users before go-live.

## Security and operations

- [ ] Close the unresolved full route × role × record-scope HTTP coverage gap or obtain an explicit risk acceptance with a dated remediation plan.
- [ ] Complete independent security assessment and remediate findings; review authentication, CSRF, session revocation, authorization, rate limits, dependencies and object storage.
- [ ] Replace the in-process rate limiter with a shared production limiter before scaling API instances.
- [ ] Production secrets are unique, strong, stored in a secret manager and rotated under a tested procedure; encryption keys have restricted, separate backups.
- [ ] HTTPS is enforced end-to-end; production cookies are Secure; CORS allows only approved origins.
- [ ] S3 bucket is private, encrypted, least-privilege, versioned/retained as policy requires, and lifecycle/recovery behavior has been tested.
- [ ] ClamAV scanning is available and failure behavior is tested; upload size, signature/type checks and image metadata stripping are verified.
- [ ] Database access is least-privilege and network restricted; migrations are reviewed and run only through controlled release steps.
- [ ] Logs, metrics, traces and support tools do not capture clinical request bodies, file bytes, passwords, tokens or sensitive query strings.
- [ ] Monitoring, paging, incident response, access review, staff deactivation, storage capacity and service recovery are rehearsed.
- [ ] Database and document backups are encrypted and access controlled; restore drills include the encryption key and document files.

## Release and acceptance

- [ ] `pnpm lint`, `pnpm typecheck`, `pnpm test` and `pnpm build` pass on the release revision.
- [ ] API and web end-to-end tests pass on a production-like environment using only synthetic data.
- [ ] Android authenticated acceptance passes for patient, counsellor, doctor and administrator flows; the current doctor/couple and some staff acceptance gaps are closed.
- [ ] iOS build and authenticated acceptance are completed on supported devices (requires EAS or Mac build tooling).
- [ ] Verify `/health`, sign-in, forced password change, record scope, report review/release/revoke, referral, backups, restore and incident runbooks.
- [ ] Institution, legal/privacy reviewer and clinical lead sign and date this checklist; record any accepted limitations and expiry/review date.

## Current known blockers

The progress report records unresolved Android login/role acceptance gaps, pending programme-office KPI confirmation, the incomplete exhaustive authorization HTTP matrix, process-local rate limiting, and historical migration drift. No institutional/legal/clinical production approval is recorded. Treat the release as **not production ready** until the checklist owners close or formally accept these items.
