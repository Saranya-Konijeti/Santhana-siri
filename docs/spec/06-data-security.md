# 10. DATABASE DESIGN

Design a normalized PostgreSQL database using Prisma.

Create appropriate models for:

- User
- Role
- Person
- Couple
- PartnerProfile
- PHC
- Village
- DoctorProfile
- CounsellorProfile
- CounsellingTeam
- CounsellorAssignment
- CoupleAssignment
- CoupleRegistration
- FemaleMedicalHistory
- MaleMedicalHistory
- MenstrualHistory
- ObstetricHistory
- SexualHistory
- LifestyleHistory
- ClinicalExamination
- Investigation
- InvestigationResult
- CounsellingSession
- Referral
- MedicalReport
- ReportReview
- FollowUp
- Appointment
- Notification
- ConsentRecord
- AuditLog
- VisitorAnalytics
- ProgrammeKPI

Use appropriate foreign keys and database indexes.

Important database rules:

- One couple can have two linked partner records.
- Each individual must have a unique person ID.
- Each couple must have a unique programme ID.
- One couple can have multiple counselling sessions.
- One couple can have multiple referrals.
- One couple can have multiple investigations.
- One couple can have multiple reports.
- Every record must have timestamps.
- Maintain record update history.
- Prevent duplicate couple registrations through controlled checks.
- Use transactions for important multi-record operations.

Store dates using appropriate database date/time types.

Do not store passwords in plain text.

---

# 11. AUTHENTICATION AND SECURITY

Implement robust security.

### Authentication

- Username/password login.
- Argon2 password hashing.
- JWT access tokens.
- Secure refresh tokens.
- Logout.
- Token rotation.
- Password reset.
- Account activation/deactivation.
- Session expiry.

### Authorization

Implement strict role-based access control.

ADMIN:
District-wide programme administration.

DOCTOR:
Authorised clinical supervision and counsellor management.

COUNSELLOR:
Assigned couple and counselling management.

COUPLE:
Own profile and authorised medical records.

Never rely on frontend hiding alone for access restrictions. Enforce all permissions on the backend.

### Additional security

- Input validation.
- SQL injection prevention.
- XSS protection.
- CSRF protection where applicable.
- Rate limiting.
- Secure file validation.
- Encrypted transport.
- Sensitive data encryption at rest.
- Audit logs.
- Consent tracking.
- Secure account recovery.
- Restricted report downloads.
- Backup and restoration procedures.

Audit sensitive activities such as viewing confidential records, modifying case sheets, exporting records, uploading documents and releasing reports.

Do not expose clinical information in application logs.

Design according to applicable Indian healthcare privacy, data protection and ART-related legal requirements. Require institutional review before production deployment.

---

# ADDITIONS AND CORRECTIONS (if these conflict with the text above, these win)


## Extra models
Username/credential, RefreshSession, ActivationToken, PreliminaryAssessment, ClinicalClassification, ManagementPlanItem, CaseSummary, CaseSheetVersion, FollowUpVisit, TreatmentRecord, PregnancyOutcome, InvestigationCatalogue, ReferralStatusHistory, Announcement.
- Role may be a Prisma enum.
- Do not store KPI results in ProgrammeKPI as the source of truth; compute them. A snapshot table for published monthly reports is fine.

## IDs
- Couple: `SL-WG-2026-000123-C` (from a database sequence; last character is a check character). Persons get their own `SLP-...` IDs. Never derived from name or phone. Generated in the same transaction as the record.

## Duplicate registration
Warn when contact number, or both partners' names with close ages in the same village, already exist. The counsellor must give a reason to continue. A counsellor outside scope is told only that a possible match exists and to contact the doctor.

## Sessions
- Web: refresh token in an httpOnly, Secure, SameSite cookie, with CSRF protection on cookie-based routes.
- Mobile: refresh token in Expo SecureStore, sent in the request body.
- Refresh tokens are hashed in the database, rotated on use; reuse of an old token revokes the whole session family. Lock out after repeated failures. Deactivation revokes sessions immediately.

## Legal and privacy
- Design for the Digital Personal Data Protection Act 2023 and DPDP Rules 2025, the ART (Regulation) Act 2021, and the PC&PNDT Act. This is a design aim, not a compliance claim.
- Consent records: purpose, version, language, who, when, withdrawal.
- Field-level encryption for sexual history and safety notes; key from environment.
- Audit log is append-only and contains IDs and actions, not clinical values.
- Records are archived, not hard deleted.
- Visitor analytics is first-party: page path and a daily-rotating salted hash; no stored IP, no third-party trackers.
