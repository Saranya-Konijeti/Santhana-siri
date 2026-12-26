# Session 10 learning notes

## What I built

I added the counselling, referral and follow-up workflow for counsellors and doctors. The page supports all six counselling categories, appointments, referrals and status history, follow-up visits, treatment initiation, pregnancy outcomes, overdue follow-ups and staff notifications. I reused the existing database models, so this work did not need a migration.

## How a request flows

1. The bilingual web page validates the form with the shared Zod schema and sends the request to the API.
2. The JWT guard authenticates the staff member. The workflow service checks the role and the couple assignment before reading or changing the couple's records.
3. The service saves related changes together in a database transaction and writes an audit event.
4. When a follow-up records a pregnancy, the service saves the visit and creates a separate pregnancy-outcome record. A live birth is an outcome value, not the pregnancy record itself.
5. The referral-slip endpoint returns only the referral and facility details needed for the slip. It does not return partner data or sensitive case history.

## Why I made these choices

I used the existing Prisma tables to avoid a duplicate data model. Shared validation keeps the web form and API rules consistent. I used the existing record-access service so counsellors and doctors cannot use the workflow outside their assigned couple or PHC scope. Generic notification codes avoid putting clinical details into notification text.

## Viva questions

**1. How does the API stop a counsellor from opening an unassigned couple?**  
I check the authenticated staff role and then call the shared record-access service before I query or update that couple's workflow.

**2. Why are pregnancy and live birth stored separately?**  
I record that pregnancy was achieved on the follow-up visit, then store the later pregnancy outcome in its own record. This keeps the two events distinct.

**3. How does the referral slip avoid exposing unrelated clinical information?**  
I use a restricted database selection for the slip and return only the referral fields and the couple's PHC details. I do not include partner data or case history.

**4. Why are appointment and follow-up records created in the same transaction?**  
I want the appointment and its scheduled follow-up to either both save or both fail, so the application cannot leave an incomplete schedule.
