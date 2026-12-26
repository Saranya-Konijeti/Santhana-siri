# Session 12: Dashboards, KPIs, exports

I built the programme dashboards for administrators, doctors and counsellors. The API checks the role and builds a couple scope before it applies the requested date, PHC, village, doctor, counsellor and registration-status filters. The dashboard query selects only the status fields needed for counts. It does not load partner names or clinical notes. Couples cannot use these aggregate endpoints.

The KPI calculator counts distinct eligible couples and excludes couples whose status is cancelled or duplicate. A continuation registration is still counted. It reports a missing percentage as unavailable when its denominator is zero. Conception and live-birth rates use treatment-start cohorts: only couples with a completed 12- or 21-month observation window enter the denominator, and any newer cohort is marked provisional. Each dashboard percentage includes its numerator and denominator.

The web dashboard uses API data for its KPI cards, registration trend, PHC comparison, infertility-type chart and activity counts. The same filtered records create the PHC register. It contains only the nine approved columns and does not contain village, partner names or clinical notes. CSV and Excel values are escaped against spreadsheet formulas. Each export adds an audit event. PDFs embed Noto Sans Telugu so the output does not rely on an installed Windows font.

The public landing page can record a visit unless the browser sends Do Not Track. A signed first-party cookie allows one approximate unique-browser count per UTC day. The database keeps only daily page-view and unique-browser totals, not the cookie, IP address or user agent. The displayed range total adds daily unique-browser counts, so it is not a cross-day count of distinct people.

Administrators can create and publish bilingual general programme notices. Doctors and counsellors see published notices. Announcement records are separate from couple records, and create or publish changes are audited.

## Request flow

1. A staff member opens the overview and the web client loads the filter options, announcements, dashboard aggregates and register from the API.
2. The auth guard and role guard reject couple accounts. The service adds the admin, assigned-PHC doctor or active-assignment counsellor scope before it adds filters.
3. Prisma selects limited aggregate fields from registrations, assessments, investigations, referrals, treatment, outcome and follow-up records. The KPI calculator applies the formulas and returns counts, rates and provisional flags.
4. When a staff member exports the register, the API makes the restricted row projection, generates CSV, Excel or PDF, records the export audit event and returns the file.
5. When the public page loads, it posts a visit event. The API verifies the signed cookie and increments the daily aggregate counters.

## Viva questions

1. **Why do I use a separate KPI calculator?**  
   I can test the formulas with small hand-calculated records without connecting to PostgreSQL. The service is responsible for applying role and date scopes before passing data to the calculator.

2. **Why can a KPI be provisional?**  
   The treatment cohort needs 12 months for conception and 21 months for live-birth observation. I keep incomplete cohorts out of the final-rate denominator and mark the result provisional while those couples are still being observed.

3. **How do doctor and counsellor dashboards avoid showing other cases?**  
   The API builds the couple scope from active doctor-PHC assignments or active counsellor-couple assignments before querying data. The browser cannot replace that scope with its filters.

4. **How does the PDF show Telugu on a computer without a Telugu system font?**  
   PDFKit embeds the Noto Sans Telugu font in the document. The export test checks the embedded font and the PDF Unicode map for Telugu glyphs.

5. **How does visitor counting avoid storing identities?**  
   The browser holds a signed random cookie, but the API stores only daily totals. It does not store the cookie, IP address or user agent. A unique count is approximate and is counted once per browser per UTC day.
