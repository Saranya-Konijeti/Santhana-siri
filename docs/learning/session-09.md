# Session 09 Learning

I built the clinical part of the case sheet for both partners. Counsellors can save examination and investigation sections, including catalogue tests, custom tests, results and laboratory details. The API calculates BMI from height and weight. Doctors can save the preliminary assessment, classification, management plan and final summary, review investigations, request more information, compare saved versions and sign the summary.

The web page sends each section to the API with the version number it last read. The API checks the user's role and access to the couple, validates the fields with shared Zod schemas, and saves the section together with a new version and audit event. If a different edit has already been saved, the API rejects the stale version. A doctor review is stored separately so it does not replace counsellor-entered results. Signing records the authenticated doctor's identity and locks that summary version; a later edit creates a new unsigned version.

I kept the clinical rules out of the software. Staff choose referral priority themselves, and the interface shows the provided semen-analysis reminder without making a diagnosis. Report upload is left as a clearly labelled link point for Session 11.

I tested round-tripping all sections, role ownership, record scope, stale saves, doctor reviews and sign-off. The full workspace lint, typecheck, test and build commands passed. The database migration was deployed without a reset. The normal development migration command had detected a changed previously applied migration, so I recorded that as a follow-up instead of dropping local data.

## Viva questions

**Why does the API calculate BMI instead of accepting a value from the form?**  
The height and weight are the source measurements. The API calculates BMI from them so a submitted value cannot disagree with those measurements.

**How do the counsellor and doctor permissions differ?**  
The API checks both role and couple access. Counsellors save examination and investigation data; doctors save clinical decisions and review or sign the summary.

**How does the system prevent a stale save from overwriting a newer version?**  
Each save includes the version the user loaded. The API compares it with the latest section version inside a serializable transaction and rejects a mismatch.

**What happens to a signed summary if it needs a correction?**  
The signed version remains locked in history. A later save creates a new version and clears the current signature so it must be signed again.

**Does the application choose referral priority or diagnose from a semen result?**  
No. Staff enter the priority and assessment. The app only displays the provided reminder about interpreting a single abnormal semen analysis.
