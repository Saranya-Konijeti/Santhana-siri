# 8. THREE-LAYER RECORD MANAGEMENT

Implement the three record types specified in the case-sheet PDF.

### 1. Individual Couple Case Sheet

Complete confidential clinical record with all male and female sections.

### 2. PHC Infertility Register

Create a simplified line-list with:

- Couple ID.
- Registration date.
- PHC.
- Infertility type.
- Male assessment status.
- Female assessment status.
- Investigation status.
- Referral status.
- Follow-up status.

### 3. District Dashboard

Display aggregated monthly programme indicators and KPIs.

Do not calculate statistics using duplicate registrations.

Use unique couple IDs and clearly defined reporting cohorts and date ranges.

---

# 9. DISTRICT PROGRAMME ANALYTICS

Implement the following KPI calculations:

1. Total couples registered.
2. Primary infertility percentage.
3. Secondary infertility percentage.
4. Male evaluation coverage.
5. Female evaluation coverage.
6. Investigation completion rate.
7. Specialist referral rate.
8. Treatment initiation rate.
9. Conception rate.
10. Live birth rate.

Use the definitions and denominators in the reference case sheet.

Allow administrators to view:

- Monthly statistics.
- Quarterly statistics.
- Annual statistics.
- PHC-wise statistics.
- District-level statistics.

Provide bar charts, line charts, doughnut charts and summary cards.

Always distinguish pregnancy achieved from live birth.

Define the reporting cohort and observation period for outcome indicators.

---

# ADDITIONS AND CORRECTIONS (if these conflict with the text above, these win)


## Exact definitions (proposed defaults; confirm with the DMHO office and record in DECISIONS.md)
| # | KPI | Numerator / Denominator |
|---|---|---|
|1| Couples registered | Unique couple IDs registered in the period |
|2| Primary % | Primary / couples with infertility type recorded |
|3| Secondary % | Secondary / couples with infertility type recorded |
|4| Male evaluation coverage | Male history AND examination complete / registered couples |
|5| Female evaluation coverage | Female history AND examination complete / registered couples |
|6| Investigation completion | All indicated tests reviewed / couples with at least one indicated test |
|7| Specialist referral rate | Couples with at least one referral / registered couples |
|8| Treatment initiation | Initiated treatment / couples marked "Treatment required" |
|9| Conception rate | Conceived / couples who started treatment in the cohort period, observed 12 months |
|10| Live birth rate | Live births / same treatment cohort, observed 21 months |

- Count couples, not sessions, referrals or pregnancies. Merged or cancelled duplicate registrations are excluded.
- Denominator 0 shows "Not available", never 0%.
- A cohort whose observation period is not over is labelled "Provisional".
- Show numerator and denominator beside every percentage.
- Compute from source tables. Each formula has a unit test with a hand-worked example.
- In small groups (under 5 couples) suppress village-level breakdowns in exports.
- PHC register columns are exactly those listed above; it exports to CSV, Excel and PDF.
