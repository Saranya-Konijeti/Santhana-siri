# Session 18 learning: Couple assignment search

I fixed the couple assignment search in the administrator and doctor workspace. The search now accepts a full Santhana Siri ID, a padded sequence such as `000101`, or a short sequence such as `101`.

When a user submits a search, the web page trims the value and sends it to the organisation API. The API normalizes spaces and hyphens, creates full-ID and sequence-number variants, and searches only non-archived couples within the administrator scope or the doctor's assigned PHCs. The search still does not return partner names or sensitive clinical fields.

My choice was to normalize the input without changing the stored ID format. This keeps existing IDs and database records intact while making common user input work correctly.

## Viva questions

1. **What was wrong with the search?**
   It compared the entered text as a raw substring and did not clearly support short sequence numbers or formatted and unformatted ID variants.

2. **Why was normalization kept in the API?**
   The API is the authorization boundary and must return consistent results to web and mobile clients. Normalizing there avoids duplicate matching logic.

3. **Does the search expose sensitive couple data?**
   No. It continues to return only the couple ID, programme status, PHC and active assignment details permitted for staff assignment.

4. **How was the fix verified?**
   I added a focused API service test and verified `101`, `000101` and `SL-WG-2026-000101-H` through the live API and browser.
