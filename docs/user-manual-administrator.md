# Administrator user manual

This manual covers the administrator functions currently present in the application. Administrator access is for programme operations; it does not grant access to clinical case sheets.

## Sign in

1. Open the web application and choose **Log in**.
2. Enter the account details provided by the system administrator.
3. If prompted, change the temporary password before continuing.
4. Confirm that the displayed role is Administrator. Do not share your password or session.

Development-only synthetic accounts are described in the repository [README](../README.md); never use those accounts in a real environment.

## Review programme activity

1. Open the dashboard to see role-permitted aggregate programme figures.
2. Use the available date, PHC, village, doctor, counsellor or registration filters.
3. Use the register view when a permitted programme-level couple status is needed. Do not attempt to open clinical case data.
4. Export a filtered register as CSV, Excel or PDF only for an approved operational purpose. Exports are audited. Handle downloaded files as confidential records.

## Manage facilities and staff

- Use **Locations** to create or update PHCs and villages.
- Use **Staff** to create doctors, update their profiles and assign them to PHCs.
- Use **Counsellors/Teams** to view programme staff, create/configure teams and review visible activity.
- Couple assignment and staff lookup expose only the fields permitted for the administrator workflow. Every staff account must be individually issued; staff must not self-register.
- For a password recovery request, use the assisted reset process. Do not ask a user to send a password by email or message.

## Manage programme announcements

1. Open announcement management.
2. Enter and review the English and Telugu versions.
3. Publish only general programme information that has been approved. Do not include patient names, couple IDs, diagnoses or case details.
4. Verify the published content in the relevant app/site view.

## Privacy and support

- Administrator dashboards are aggregate/programme views. Clinical records are intentionally unavailable to this role.
- If a record appears out of scope, do not try another account; contact the authorised doctor or counsellor through approved channels.
- Report suspected account misuse or accidental export promptly to the designated institutional security contact.

