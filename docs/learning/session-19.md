# Session 19 learning: Staff case rosters

I added case visibility to staff management. In Counsellors & teams, each counsellor's active case count can expand to show the assigned couple IDs, PHC and programme status. In Staff management, an administrator can expand a doctor to see the doctor's active PHCs, the counsellors linked to those PHCs or cases, and a paginated case list with the current counsellor assignment.

The web page loads the doctor roster from the API when the administrator expands a doctor. The API checks the administrator role, finds that doctor's active PHC assignments, and returns only non-archived couple IDs, status, PHC and active counsellor assignment. Case rows are paginated so a large PHC does not send its entire register to the browser. The counsellor table uses the existing role-scoped counsellor API; after an assignment is saved, the page refreshes that list so the new owner sees the case immediately.

I kept partner names and clinical fields out of these rosters. Doctor ownership is represented by PHC assignments, so the doctor view shows PHC-wide cases and separately identifies counsellors linked to those PHCs or cases.

## Viva questions

1. **Where can an administrator confirm a couple assignment?**
   The current assignment and assignment history appear after searching for the couple on Counsellors & teams. The active case also appears under the assigned counsellor's expandable case list.

2. **How does the doctor caseload relate to the data model?**
   A doctor is assigned to PHCs, not directly to couples. The caseload therefore lists non-archived couples registered at the doctor's active PHCs.

3. **What information is shown in a roster?**
   Couple ID, programme status, PHC and active counsellor assignment. Partner names and clinical details are not included.

4. **How are large case lists handled?**
   The doctor caseload API returns 20 cases per page and includes the total count for navigation.

5. **How was the feature checked?**
   Focused API tests checked role and PHC scope. The integrated browser and live API were checked with synthetic accounts. The Playwright CLI test was attempted but could not launch because its local Chromium executable was missing.
