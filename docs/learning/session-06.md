# Session 06 Learning

I built staff management pages for administrators and doctors. Administrators can create and edit doctors, activate or deactivate their accounts, assign PHCs, create or edit PHCs and villages, and configure counselling teams. Doctors can manage counsellors and team membership for their assigned PHCs. They can search for a couple by programme ID and assign or reassign a counsellor with a reason.

The browser sends each operation to the NestJS API with the access token and CSRF header. The API checks the user's role and, for doctors, checks the PHC assignment before it changes staff or case ownership. Couple search returns an ID, programme status and PHC only; it does not return partner names or clinical details. A new staff account receives a temporary password once and must change it at first login.

I used server API results for the tables instead of local sample records. Search, filters and pagination work on the returned staff list, and account status changes require confirmation. The management screens show English and Telugu labels and keep the layout usable on narrow screens.

## Viva questions

**Why does couple search not return names?** Assignment only needs the programme ID and status. Hiding names and clinical data reduces unnecessary exposure.

**How does the API limit a doctor's staff access?** It checks that the counsellor is assigned to a PHC where the doctor has an active assignment; out-of-scope records are refused.

**Why does the UI show a temporary password only once?** It is a credential, so the page keeps it in memory only long enough for an administrator to share through the approved secure channel.

**How is a reassignment recorded?** The API deactivates the previous assignment, creates the new active assignment, and adds a history entry with the reason and actor.
