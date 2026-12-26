# 6. REPORT UPLOAD AND DOCUMENT MANAGEMENT

This is a critical feature.

Counsellors and authorised doctors should be able to upload:

- Laboratory reports.
- Ultrasound reports.
- Semen analysis reports.
- Prescriptions.
- Specialist consultation reports.
- Referral documents.
- Other relevant medical records.

Accept PDF, JPG, JPEG and PNG.

For each uploaded document:

- Document ID.
- Couple ID.
- Partner ID, when applicable.
- Document category.
- Document name.
- Description.
- Upload date.
- Uploaded by.
- Review status.
- Release status.

Implement these statuses:

1. Uploaded.
2. Pending review.
3. Approved for release.
4. Released to patient.
5. Rejected.
6. Archived.

**Important:** Uploading a report must not automatically make it visible to the patient.

The authorised reviewer must explicitly release it.

Patients must be able to view and securely download released reports whenever they log in.

Documents must be stored privately, not in publicly accessible folders.

Use time-limited secure download URLs.

---

# 7. COUPLE / PATIENT PORTAL

Create a simple and welcoming user experience.

Patients must be able to access their information through the website and mobile application.

### Patient registration and login

- Unique person ID.
- Couple ID linking both partners.
- Username.
- Password.
- Secure login.
- Password reset.
- Profile management.

Each partner should have an individual account linked to the same couple record.

Provide separate partner-level permissions and shared couple information according to consent.

### Patient dashboard

Display:

- Welcome section.
- Couple ID.
- Registration status.
- Profile completion.
- Upcoming appointments.
- Counselling history.
- Current case progress.
- Referral status.
- Follow-up reminders.
- Released medical reports.
- Important notifications.

### My medical records

Patients can see the records specifically authorised for them.

### My reports

Create a document library with:

- Report name.
- Report category.
- Uploaded date.
- Released date.
- View button.
- Download button.

Never show draft counselling notes, unreleased reports or restricted private partner records.

### My appointments

- Upcoming sessions.
- Appointment date.
- Counsellor details.
- PHC details.
- Appointment status.
- Previous sessions.

### Notifications

Notify users about:

- Upcoming counselling.
- Follow-up dates.
- New reports released.
- Referral updates.
- Important programme announcements.

---

# ADDITIONS AND CORRECTIONS (if these conflict with the text above, these win)


## Accounts (replaces "Patient registration")
- There is NO public self-registration. The counsellor registers the couple; the system creates one account per partner with a username and a one-time temporary password that must be changed at first login.
- Phone numbers may be shared, so they are never the unique login.
- Password reset: assisted reset by the assigned counsellor after identity check; optional SMS OTP through a provider interface (development adapter prints to the console).

## Document safety
- Allowed status changes: Uploaded -> Pending review -> Approved for release -> Released; Pending review -> Rejected; any -> Archived; Released -> Approved (revoke). Reject all other transitions in the API.
- Check file type by content (magic bytes), limit size, rename to a random key, strip image metadata, provide a virus-scan hook.
- Storage is an interface with two drivers: private local folder (development) and S3-compatible (production). No Docker or cloud account should be needed to develop.
- Download URLs expire in a few minutes and are issued only after a permission check.
- Each document is marked: female partner only, male partner only, or both. A partner never sees the other's private document without recorded consent.

## Privacy between partners
- Safety concerns, coercion and private disclosures never appear in any patient screen, PDF, notification or export.
- Notification text is generic ("You have a new update"), with no diagnosis, test name or hospital specialty.
