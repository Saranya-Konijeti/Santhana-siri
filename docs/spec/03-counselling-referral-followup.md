# 4. COUNSELLING MANAGEMENT MODULE

Implement all six counselling categories described in the district programme document.

### 1. Pre-conception counselling

- Pregnancy planning.
- Reproductive health.
- Nutrition.
- Lifestyle modification.
- Folic acid counselling.
- Immunization advice.
- Medical risk factors.

### 2. Infertility counselling

- Understanding infertility.
- Causes of infertility.
- Male and female reproductive health.
- Investigations.
- Treatment options.
- Emotional support.

### 3. Assisted reproductive technology counselling

- Ovulation induction.
- IUI.
- IVF.
- ICSI.
- Donor gametes.
- Ethical considerations.

### 4. Psychological counselling

- Stress.
- Anxiety.
- Depression support.
- Couple communication.
- Family pressure.
- Social pressure.
- Coping with unsuccessful treatment.
- Prevention of stigma and discrimination.

### 5. Alternative parenthood counselling

- Adoption information.
- Legal aspects.
- Ethical considerations.
- Voluntary adoption referral.

Adoption must be a separate, voluntary pathway. Never present adoption as infertility treatment or pressure couples to adopt.

### 6. Follow-up counselling

- Treatment adherence.
- Follow-up appointments.
- Emotional support.
- Pregnancy care after conception.

### Counselling session form

Every session should contain:

- Session ID.
- Couple ID.
- Counsellor ID.
- Session date.
- Session category.
- Session mode: In-person/Other.
- Participants.
- Topics discussed.
- Assessment notes.
- Counselling provided.
- Recommendations.
- Referral required – Yes/No.
- Follow-up required – Yes/No.
- Next appointment date.
- Session status.

Allow counsellors to create multiple sessions for the same couple.

Maintain session history with timestamps.

---

# 5. REFERRAL MANAGEMENT

Implement the referral pathway described in the programme document.

Support:

1. Couple identification.
2. Initial awareness and counselling through ANM/ASHA/health workers.
3. PHC referral.
4. CHC/Area Hospital/District Hospital referral.
5. Specialist consultation.
6. Follow-up counselling.

Referral fields:

- Couple ID.
- Referral ID.
- Referral date.
- Referred by.
- Referred to.
- Specialist type.
- Hospital/institution.
- Reason for referral.
- Priority.
- Investigations attached.
- Appointment date.
- Referral status.
- Referral outcome.
- Follow-up notes.

Implement three referral priorities:

- GREEN – Routine.
- AMBER – Priority.
- RED – Urgent.

These should be recorded according to clinical assessment, not automatically diagnosed by software.

Age-related referral urgency must not be delayed by the colour classification.

---

# ADDITIONS AND CORRECTIONS (if these conflict with the text above, these win)


## Standard couple counselling pathway (show as a stepper on the couple's case)
1. Registration and welcoming (privacy, comfortable environment)
2. Initial assessment (history from both partners)
3. Information and education
4. Individualised counselling (emotional, social, cultural, financial)
5. Referral
6. Follow-up

## Session details
- Topics are checklists per category, stored as codes with English and Telugu labels, plus free text.
- Status: Scheduled, Completed, Missed, Cancelled.
- Record consent before the first session. Partners may be seen separately.
- Internal assessment notes are never visible to patients. A separate "summary for the couple" field may be shared.

## Referral
- Specialist type: Gynaecologist; Infertility specialist / reproductive medicine; Andrologist / urologist; Mental health professional; Other.
- Status: Created, Sent, Appointment booked, Attended, Outcome recorded, Not attended, Cancelled. Keep status history.
- Printable referral slip (PDF) without sexual history.

## Follow-up monitoring (missing from the original prompt; KPIs 8-10 need it)
Each follow-up visit records: couple attended; investigations completed; specialist consultation; treatment initiated (date, type as text, facility); pregnancy achieved (date, how confirmed); pregnancy outcome (Ongoing, Live birth, Miscarriage, Ectopic, Stillbirth, MTP, Lost to follow-up); further referral required. Unlimited visits.

## Counsellor training library (optional, build only if time allows)
Module 1 Understanding infertility; 2 Reproductive health; 3 Counselling skills; 4 Psychological support; 5 Ethical and legal aspects; 6 Referral and follow-up.

## IEC (Information, Education and Communication)
Admin-managed announcements and awareness articles in English and Telugu, shown on the public site and in the apps. Only admin-approved content is published.
