# Organisation and staff APIs

## API scope

- `GET /organisation/phcs` lists all PHCs for admins and only assigned PHCs for doctors.
- `POST /organisation/phcs` is admin-only.
- Village list/create endpoints require PHC scope.
- Doctor list/create endpoints are admin-only.
- Counsellor list/create/update/activity endpoints are available to admins and scoped doctors.
- Counselling teams can be listed by admins/doctors and created only by admins.
- Couple assignment and reassignment require the couple and counsellor to be in the doctor's authorised PHC scope.

## Staff identities

Counsellors receive a unique `COUNSELLOR-000001`-style identifier stored in `CounsellorProfile.counsellorId`. Doctors and counsellors are created with Argon2 password hashes and `forcePasswordChange=true`. The temporary password is returned once by the create response.

## Assignment history

Assigning a counsellor creates an active `CoupleAssignment`. Reassignment deactivates the old assignment and creates a new assignment plus `CoupleAssignmentHistory` with old counsellor, reason, changer and timestamp.

## Out-of-scope behaviour

Outside-scope PHCs, staff and couples return 404. Wrong-role requests return 403. This prevents existence disclosure and role confusion.
