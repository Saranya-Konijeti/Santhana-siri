# Session 11: Documents and patient portal

I built the document upload and patient portal workflow. Staff upload PDF, JPEG or PNG files from the couple's document page. The API checks the couple access, validates the form and file signature, strips image metadata, scans the file when a scanner is configured, and saves the bytes through a private storage driver. The database stores report metadata and starts the report in the uploaded state.

A counsellor can submit a report for review. A doctor can approve or reject it, then release it to a selected partner or both partners. Each status change creates a review record and audit event. A partner-specific report is released to its owner first; sharing it with the other partner requires the owner's active consent and a separate reviewer release to that partner. The API checks these rules again when it issues a download link and when the link is used.

The patient portal gets the signed-in person's partner profile from the authenticated principal. It returns a small set of profile, registration, appointment, follow-up, referral, counselling-history, notification and released-report fields. It does not query sexual-history notes, and it returns only generic notification messages. Patients can mark their own notifications as read, manage partner-sharing consent for their own reports, view released files, download them and change their password.

I kept files outside the public web directory. Local development uses a private folder; S3-compatible storage uses server-side encryption. A five-minute HMAC link identifies the account and document, but it is not treated as permanent permission: the API rechecks the current user, report status, partner release and consent when serving the file.

## Viva questions

1. **Why does upload not make a report visible to a patient?**  
   I save it with the uploaded status. A doctor must review and explicitly release it before the portal lists it.

2. **How is a private report protected from the other partner?**  
   I check the partner account and couple scope, require a release record for that partner, and require the owner's active sharing consent for another partner's report.

3. **Why use a short-lived signed link instead of a public file URL?**  
   The file stays in private storage. The link expires after five minutes, and the API checks current permissions again when it serves the file.

4. **How do I prevent safety notes from appearing in the portal?**  
   I use explicit database projections and map the response to safe fields. The patient service does not query the sexual-history record, and the test puts a synthetic safety-note sentinel in its fixtures to check the response.

5. **What must be configured for production document handling?**  
   I need a strong `DOCUMENT_DOWNLOAD_SECRET`, private S3-compatible storage settings, and a ClamAV-compatible virus scanner host.
