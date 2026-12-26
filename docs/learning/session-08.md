# Session 08 Learning

I built the history part of the case sheet as five sections: presenting complaint, female history, male history, sexual history, and lifestyle/family history for each partner. The web form loads the saved records from the API and autosaves the current section to the server. It also keeps a version number for each section, so the API can reject a save if somebody else changed that section first.

The API checks that the caller is a counsellor or doctor and then checks access to that particular couple. It validates the request with the shared Zod schemas before writing. The female section saves multiple obstetric records with an explicit order. The API writes the clinical data, a case-sheet version and an audit entry in one transaction.

Sexual history needs both partner consent flags before it can be saved. The API encrypts that section and its version snapshot with AES-256-GCM. The encryption key comes from `CASE_SHEET_ENCRYPTION_KEY`, not source code. The migration backfill also encrypts old sexual-history values and clears the old plaintext columns.

I used service tests to save and read every field, check unanswered questions, reject admin and partner roles, reject out-of-scope staff, and detect stale versions. The browser test registers a synthetic couple, fills the five steps, and checks that the data is still there after reloading the page.

## Viva questions

**Why does the form save each section separately?**  
Each section can be saved as an incomplete draft. Separate versions make it possible to detect a stale edit without blocking changes to the other sections.

**How does the API stop an old browser tab overwriting a newer draft?**  
The browser sends the version it loaded. The API compares it with the latest version inside a serializable transaction and returns a conflict if they differ.

**Why does a blank clinical answer become `NOT_ASKED`?**  
An empty answer is not the same as “No”. Keeping `NOT_ASKED` makes that distinction clear in later clinical work.

**How is sexual history protected?**  
The API requires both consent flags, checks staff role and couple access, then encrypts the data and its version snapshot using an environment-provided AES-GCM key. It does not save the sensitive values as plaintext.

**Why does the API write an audit event when staff read a history?**  
Reading clinical records is sensitive too. The audit event records who accessed which couple without copying clinical details into the audit log.
