# Session 07 Learning

I built the couple registration workflow for counsellors. The form collects both partners' details, the registration location, marriage and cohabitation dates, and separate consent for creating each person's programme account. The API calculates completed months and creates the couple, people, accounts, registration, assignment, consent and audit row in one database transaction.

The browser first asks the API for possible duplicates. The API returns only whether a match exists and whether it needs doctor review; it does not return another couple's identity. A counsellor can continue past an in-scope possible match only after giving a reason. The server checks again when it saves the registration.

The couple gets one shared account using the generated couple ID as the username. The password is random and stored as an Argon2 hash. The API returns the temporary password once, and the web page keeps the printable credential slip in memory. The counsellor's couple list and overview use authenticated API requests, and the API limits them to active assignments.

I also let counsellors list only their assigned PHCs and villages. The browser acceptance test checks registration, duplicate handling, the credential slip, the assigned-couple list and the overview. A service test checks rollback when a transaction step fails.

## Viva questions

**Why are both partner accounts created in one transaction?**  
The couple must not be saved with only one partner, one consent record or a missing assignment. The transaction commits all the records together or rolls them all back.

**Why does the duplicate check return booleans instead of matching records?**  
The counsellor needs a warning, not another couple's personal details. A match outside the counsellor's scope is sent for doctor review without identifying the record.

**Why are there two consent records?**  
Each partner has an individual account, so consent for registration and account creation is recorded separately for each person.

**How are the temporary passwords protected?**  
They are generated randomly, hashed before storage, and returned only in the one-time credential response. The page does not save them in browser storage.

**How does the couple list enforce access?**  
The API requires the counsellor role and filters the list to couples with an active assignment for that counsellor. The overview also checks record access before returning details.
