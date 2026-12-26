# Session 04 Learning

I built organisation and staff APIs. Admins can manage the district, doctors can see and manage only their assigned PHCs, and counsellors are assigned to one or more PHCs. Counsellor accounts receive a unique counsellor ID and a one-time temporary password that forces a password change.

A couple assignment is not only a mutable link. Reassignment creates a new active link and stores an assignment-history row. This allows later sessions to show when and why ownership changed.

Doctor scope comes from `DoctorAssignment`. A doctor can use a PHC only when an active assignment exists. Counsellor and couple operations check that scope again before changing data.

## Viva questions

**Why give a counsellor a public staff ID?** It provides a stable human-readable identity not derived from name or phone number.

**Why store assignment history?** It preserves accountability when couples are reassigned.

**Why does a doctor receive 404 for a foreign PHC?** 404 avoids revealing that the foreign record exists.

**Why should temporary passwords force change?** The system prevents a temporary credential from becoming a permanent shared password.
