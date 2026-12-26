## ROLE 3: COUNSELLOR

This is the most important operational module.

Counsellors are responsible for registration, history collection, counselling sessions, follow-up and report management.

### Counsellor dashboard

Display:

- My assigned couples.
- Newly registered couples.
- Pending assessments.
- Female assessments completed.
- Male assessments completed.
- Counselling sessions completed.
- Upcoming appointments.
- Overdue follow-ups.
- Cases requiring doctor review.
- Reports awaiting approval.

### A. Couple registration

Create a detailed registration form.

Fields:

1. Santhana Lakshmi Couple ID – automatically generated.
2. Registration date.
3. PHC/UPHC.
4. Village.
5. Address.
6. Female partner name.
7. Female partner age.
8. Male partner name.
9. Male partner age.
10. Contact number.
11. Female occupation.
12. Male occupation.
13. Socioeconomic status.
14. Date of marriage.
15. Duration of marriage.
16. Duration of cohabitation.
17. Consanguineous marriage – Yes/No.
18. Referred by.
19. Previous facility consulted.

Generate a unique ID for each person as well as a separate couple ID.

Do not generate IDs using names or phone numbers.

### B. Presenting complaint and infertility history

Include:

- Primary reason for consultation.
- Unable to conceive.
- Recurrent pregnancy loss.
- Irregular menstruation.
- Previous infertility treatment.
- Other reason.
- Type of infertility:
  - Primary.
  - Secondary.
- Duration:
  - Less than one year.
  - 1–2 years.
  - 2–5 years.
  - More than five years.
- Regular unprotected intercourse – Yes/No.
- Frequency of intercourse.
- Timed around fertile window – Yes/No/Not aware.
- Previous fertility consultation.
- Previous investigations.
- Previous treatment.
- Previous infertility diagnosis.

### C. FEMALE PARTNER CASE SHEET

Create a completely separate female assessment form.

#### Menstrual history

- Age at menarche.
- Cycle regularity.
- Cycle interval.
- Duration of bleeding.
- Menstrual flow:
  - Scanty.
  - Normal.
  - Heavy.
- Dysmenorrhoea.
- Intermenstrual bleeding.
- Amenorrhoea.
- Last menstrual period.
- PCOS features.
- Hirsutism/acne.
- Galactorrhoea.
- Hot flashes/early menopause symptoms.
- Thyroid disorder.
- Previous PID/pelvic infection.
- Tuberculosis history.
- Endometriosis.
- Other relevant history.

#### Obstetric history

Support multiple pregnancy records:

- G1.
- G2.
- G3.
- G4.
- Year.
- Outcome.
- Mode of delivery.
- Additional details.

Additional history:

- Ectopic pregnancy.
- Miscarriage.
- MTP.
- Stillbirth.
- Caesarean section.
- Uterine/ovarian surgery.
- Pregnancy complications.

Allow adding more pregnancy records dynamically.

#### Female lifestyle and family history

- Smoking/tobacco.
- Alcohol consumption.
- Obesity/overweight/underweight.
- Physical inactivity.
- Occupational chemical exposure.
- Chronic stress/sleep disturbance.
- Family history of infertility.
- Family history of premature menopause.
- Genetic/congenital disorders.

#### Female clinical examination

- Height.
- Weight.
- BMI.
- Waist circumference.
- Blood pressure.
- Pulse.
- Pallor.
- Thyroid enlargement.
- Signs of androgen excess.
- Other significant findings.

#### Female investigations

Include:

- CBC.
- Blood glucose/HbA1c.
- TSH.
- Prolactin.
- Pelvic ultrasound.
- Ovulation assessment.
- Blood group and Rh.
- HIV.
- HBsAg.
- HCV.
- VDRL.
- Other investigations.

For each investigation record:

- Test name.
- Date.
- Indication.
- Status.
- Result.
- Units, where relevant.
- Reference information, where supplied by the laboratory.
- Uploaded report.
- Doctor's review.
- Notes.

Additional specialist-directed investigations must be supported without automatically ordering them.

---

### D. MALE PARTNER CASE SHEET

Create an independent male assessment form.

#### Reproductive and medical history

- Previous paternity.
- Undescended testis.
- Mumps orchitis.
- Testicular injury/surgery.
- Genital infection/STI.
- Varicocele diagnosed.
- Erectile dysfunction.
- Ejaculatory problems.
- Reduced libido.
- Genital/urinary surgery.
- Diabetes mellitus.
- Hypertension.
- Tuberculosis.
- Chemotherapy/radiotherapy.
- Testosterone/anabolic steroid use.
- Regular medication.
- Occupational heat exposure.
- Other relevant history.

#### Male lifestyle and family history

Maintain the same applicable lifestyle and family history categories as the female assessment, but store male and female responses separately.

#### Male clinical examination

- Height.
- Weight.
- BMI.
- Waist circumference.
- Blood pressure.
- Pulse.
- Pallor.
- Other significant findings.

Include relevant specialist examination fields:

- Secondary sexual characteristics.
- Testicular size.
- Testicular consistency.
- Testicular position.
- Varicocele.
- Other genital findings.

#### Male investigations

- CBC.
- Blood glucose/HbA1c.
- Semen analysis.
- Prolactin when indicated.
- Blood group/Rh when relevant.
- HIV.
- HBsAg.
- HCV.
- VDRL.
- Other investigations.

For semen analysis support:

- Volume.
- pH.
- Sperm concentration.
- Total sperm number.
- Motility.
- Morphology.
- Vitality when indicated.
- Laboratory details.
- Test date.
- Report upload.
- Doctor's review.

Do not use sperm count alone to determine fertility status.

---

### E. SEXUAL AND COUPLE HISTORY

Create a separate, highly confidential section.

Fields:

- Frequency of intercourse.
- Pain during intercourse/dyspareunia.
- Erectile or ejaculatory difficulties.
- Vaginal dryness.
- Sexual dysfunction affecting conception.
- Past contraceptive use.
- Sexual trauma/coercion or safety concerns requiring support.

Collect sensitive information privately, with informed consent and appropriate permissions.

Provide individual partner access restrictions for sensitive records.

---

# ADDITIONS AND CORRECTIONS (if these conflict with the text above, these win)


## When evaluation is due (show as an information reminder, not a diagnosis)
- Female under 35: after 12 months of regular unprotected intercourse.
- Female 35 or above: after 6 months.
- Female over 40, or either partner with a known risk factor: without delay.
- Also evaluate earlier with irregular or absent periods, suspected endometriosis or tubal disease, prior pelvic infection or surgery, known male-factor risk, sexual dysfunction, or gonadotoxic treatment.

## Definitions (show as tooltips)
- Infertility: no pregnancy after 12 months of regular unprotected intercourse.
- Primary: no previous clinical pregnancy. Secondary: difficulty conceiving after one or more pregnancies, whatever the outcome.
- Both partners are evaluated at the same time.

## Exact option lists from the case sheet
- Previous fertility consultation: None / Government facility / Private facility.
- Intercourse frequency: under 1 per week / 1-2 per week / 3 or more per week / Irregular or infrequent.
- Every Yes/No clinical question also needs "Not asked" (the default). An unanswered question must never be saved as "No".

## Extra history and examination fields (district note)
- Female: pelvic pain, STI, abdominal or pelvic surgery, chemotherapy/radiotherapy.
- Male: pubertal history, hernia repair, fever in the past 3 months, recreational drugs, epididymis, presence of both vasa deferentia.
- Both: psychosocial history, and emotional, social, cultural and financial concerns.

## Investigation catalogue (seeded master data; never auto-ordered)
- Female: transvaginal ultrasound with AFC, TSH, prolactin, AMH, day 2-5 FSH/LH/E2, mid-luteal progesterone, HSG/HyCoSy, testosterone, DHEAS, 17-OHP, glucose/HbA1c, hysteroscopy, laparoscopy.
- Male: semen analysis, repeat semen analysis, FSH, testosterone, LH, prolactin, E2, TSH, scrotal Doppler, TRUS, karyotype, Y-microdeletion, CFTR, sperm DNA fragmentation, antisperm antibody.
- Each record has an `indicated` flag and a status: Advised, Sample given, Result received, Reviewed, Not done. The investigation KPI depends on this.
- Notes to show staff: a single abnormal semen analysis does not establish sterility; AMH alone does not predict natural conception or diagnose infertility; pelvic ultrasound does not establish tubal patency.
- Do not show indicative prices.

## Stage 2D: preliminary clinical assessment (missing from the original prompt)
For each, a selection (Not assessed / Suspected / Not suspected) plus findings: ovulatory dysfunction, PCOS, tubal factor, uterine factor, endometriosis, male factor, sexual dysfunction, endocrine disorder, unexplained infertility, combined factors.

## Stage 3A: clinical classification (doctor confirms)
Primary, Secondary, Female factor, Male factor, Combined male and female factors, Unexplained, Recurrent pregnancy loss (separate evaluation pathway), Infertility with sexual dysfunction.

## Stage 3B: risk and referral priority (staff choose; software never sets it)
- GREEN, routine: no significant risk factors. Counselling and basic work-up at primary care.
- AMBER, priority: irregular cycles, suspected PCOS, abnormal semen report, prolonged infertility, suspected endometriosis. Early specialist consultation.
- RED, urgent: suspected ectopic pregnancy, acute pelvic pain, testicular mass, severe genital pathology or other urgent findings. Immediate referral.
- Age-related referral is not delayed by the colour.

## Stage 3C: primary care management plan
Each item: Pending / Completed / Not applicable, plus notes. Couple counselling; fertile-window education; nutrition and weight management; tobacco and alcohol cessation; diabetes/thyroid management if indicated; medication review; folic acid counselling (female); basic investigations completed; male partner evaluated; specialist referral initiated; follow-up date assigned. Also a "Treatment required" decision by the doctor (KPI denominator).

## Stage 3F: final case summary
Provisional diagnosis, identified risk factors, management advised, referral recommendation, next follow-up date, Medical Officer name and sign-off (the doctor's authenticated sign-off with timestamp).

## Behaviour
- BMI is calculated, never typed. Validate units and plausible ranges (warn, do not silently change).
- Reject registration below age 18 (female) or 21 (male).
- A case sheet can be saved incomplete. Track a completion status per section and per partner.
- Each save creates a version (who, when, what changed). Concurrent edits are detected with a version number and never silently overwritten.
- Doctor sign-off locks that version; later changes create a new version.
