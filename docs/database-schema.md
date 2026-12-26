# Database Schema

## Summary

The schema uses PostgreSQL and Prisma. One `Couple` has one registration and at most two `PartnerProfile` records. Clinical, counselling, referral and document entities reference the couple. Staff assignments reference PHCs, doctors and counsellors. Sensitive sexual and safety records are isolated in `SexualHistory`, while all clinical values remain outside audit-log metadata.

## Mermaid ER diagram

```mermaid
erDiagram
  PHC ||--o{ Village : contains
  PHC ||--o{ Couple : serves
  Village ||--o{ Couple : includes
  Couple ||--|| CoupleRegistration : has
  Couple ||--o{ PartnerProfile : connects
  Person ||--o{ PartnerProfile : represents
  User o|--|| Person : may_link
  User ||--o| DoctorProfile : may_have
  User ||--o| CounsellorProfile : may_have
  DoctorProfile ||--o{ DoctorAssignment : assigned
  PHC ||--o{ DoctorAssignment : contains
  CounsellingTeam ||--o{ CounsellingTeamMember : has
  CounsellorProfile ||--o{ CounsellingTeamMember : joins
  Couple ||--o{ CoupleAssignment : assigned
  CounsellorProfile ||--o{ CoupleAssignment : handles
  Couple ||--o| FemaleMedicalHistory : has
  Couple ||--o| MaleMedicalHistory : has
  Couple ||--o| MenstrualHistory : has
  Couple ||--o{ ObstetricHistory : has
  Couple ||--o| SexualHistory : has
  Couple ||--o{ LifestyleHistory : has
  Couple ||--o{ ClinicalExamination : has
  Couple ||--o| PreliminaryAssessment : has
  Couple ||--o| ClinicalClassification : has
  Couple ||--o{ ManagementPlanItem : plans
  Couple ||--o| CaseSummary : summarizes
  Couple ||--o{ CaseSheetVersion : versions
  InvestigationCatalogue ||--o{ Investigation : catalogs
  Couple ||--o{ Investigation : requests
  Investigation ||--o| InvestigationResult : has
  CounsellorProfile ||--o{ CounsellingSession : conducts
  Couple ||--o{ CounsellingSession : receives
  Couple ||--o{ Referral : has
  Referral ||--o{ ReferralStatusHistory : tracks
  Couple ||--o{ MedicalReport : owns
  MedicalReport ||--o{ ReportReview : reviewed
  Couple ||--o{ Appointment : schedules
  Couple ||--o{ FollowUp : schedules
  Couple ||--o{ FollowUpVisit : records
  Couple ||--o{ TreatmentRecord : has
  Couple ||--o{ PregnancyOutcome : records
  Couple ||--o{ ConsentRecord : consents
  Couple ||--o{ AuditLog : audited
```

## Spec 02 field mapping

| Spec section | Database mapping |
|---|---|
| Couple registration | `CoupleRegistration`: registration date, address, contact, socioeconomic status, marriage and cohabitation durations, consanguinity, referral source, previous facility, partner names/ages/occupations |
| ID and organisation | `Couple.coupleId`, `Person.personId`, `PHC`, `Village` |
| Presenting complaint | `CoupleRegistration` presenting reason, regular intercourse, frequency, fertile-window timing, previous consultation, investigations, treatment and diagnosis |
| Infertility classification | `CoupleRegistration.infertilityType`, `infertilityDuration`, `Couple.status` |
| Female history | `FemaleMedicalHistory`, `MenstrualHistory`, `ObstetricHistory` |
| Female obstetric records | Multiple `ObstetricHistory` rows: label G1-G4, year, outcome, delivery mode, details |
| Female lifestyle/family | `LifestyleHistory` by partner sex; `FemaleMedicalHistory` history and surgery fields |
| Female examination | `ClinicalExamination.partnerSex=FEMALE`; BMI is stored and computed, never accepted as a typed source of truth |
| Male history | `MaleMedicalHistory` including reproductive, medical, heat, drug and pubertal fields |
| Male lifestyle/family | `LifestyleHistory` by partner sex |
| Male examination | `ClinicalExamination.partnerSex=MALE`, including genital fields |
| Sexual/couple history | `SexualHistory`; confidential sexual-history fields and their version snapshots are encrypted using the environment-provided key |
| Investigations | `InvestigationCatalogue`, `Investigation`, `InvestigationResult`, `MedicalReport` |
| Preliminary assessment | `PreliminaryAssessment` with `NOT_ASSESSED/SUSPECTED/NOT_SUSPECTED` factors |
| Clinical classification | `ClinicalClassification.classification` and confirming doctor/timestamp |
| Management plan | `ManagementPlanItem` with PENDING/COMPLETED/NOT_APPLICABLE and treatment decision |
| Final summary/sign-off | `CaseSummary`; doctor sign-off fields record authenticated user and timestamp |
| Case versions | `CaseSheetVersion` stores section, snapshot, changer, change time and sign-off lock |

### Detailed female and male field inventory

`FemaleMedicalHistory` stores age at menarche, cycle regularity/interval/bleeding duration/flow, dysmenorrhoea, intermenstrual bleeding, amenorrhoea, last menstrual period, PCOS features, hirsutism/acne, galactorrhoea, hot flushes, thyroid disorder, PID/pelvic infection, tuberculosis, endometriosis, pelvic pain, STI, abdominal/pelvic surgery, chemotherapy/radiotherapy, ectopic pregnancy, miscarriage, MTP, stillbirth, caesarean section, uterine/ovarian surgery, pregnancy complications and other relevant history.

`ObstetricHistory` stores unlimited G1-G4-or-later label, year, outcome, mode of delivery and additional details.

`MaleMedicalHistory` stores previous paternity, undescended testis, mumps orchitis, testicular injury/surgery, genital infection/STI, diagnosed varicocele, erectile/ejaculatory/reduced-libido issues, genital/urinary surgery, diabetes, hypertension, tuberculosis, chemotherapy/radiotherapy, testosterone/anabolic steroid use, regular medication, occupational heat, pubertal history, hernia repair, fever in three months, recreational drugs and other history.

`LifestyleHistory` stores both partners' smoking/tobacco, alcohol, obesity status, physical inactivity, chemical exposure, chronic stress/sleep disturbance, family infertility/premature menopause, genetic/congenital disorders, psychosocial history and emotional/social/cultural/financial concerns.

`ClinicalExamination` stores height, weight, BMI, waist circumference, blood pressure, pulse, pallor, thyroid enlargement, androgen-excess signs, other findings and male-only specialist fields; the partner sex key keeps male and female examinations separate.

`SexualHistory` stores intercourse frequency, pain, erectile/ejaculatory difficulty, vaginal dryness, sexual-dysfunction effect on conception, past contraception, trauma/coercion/safety concerns and consent; female-private and male-private text fields provide individual access boundaries.

### Detailed investigation and follow-up field inventory

`Investigation` stores partner sex, catalogue/test, indicated flag, test date, indication, status, doctor review, notes and report link. `InvestigationResult` stores result, units, laboratory reference, semen volume/pH/concentration/total count/motility/morphology/vitality and laboratory details.

`CounsellingSession` stores every requested session field plus consent, internal assessment, a separate patient summary and timestamps. `Referral` stores identification, date, referrer, destination, specialist, institution, reason, priority, attached investigations, appointment, status, outcome and notes. `ReferralStatusHistory` stores status transitions.

`FollowUpVisit` stores attendance, investigations, specialist consultation, treatment initiation date/type/facility, pregnancy achieved date/confirmation, pregnancy outcome and further referral; it supports unlimited visits.

## Spec 03 field mapping

| Spec section | Database mapping |
|---|---|
| Counselling session | `CounsellingSession`: ID, couple, counsellor, date, category, mode, participants, consent, topics, notes, recommendations, status and follow-up fields |
| Session consent | `ConsentRecord` and `CounsellingSession.consentRecordedBeforeStart` |
| Shared/topic labels | `CounsellingSession.topics` JSON codes plus `topicsFreeText`; catalogue labels are maintained in English and Telugu seed data |
| Referral | `Referral`: ID, date, referrer, destination, specialist, institution, reason, priority and status/outcome |
| Referral history | `ReferralStatusHistory` stores each status transition, changer and time |
| Follow-up | `FollowUp` and unlimited `FollowUpVisit` rows |
| Follow-up outcomes | `treatmentInitiated`, treatment facility/type/date, pregnancy achieved/date, `PregnancyOutcomeType`, and further referral |
| Reports | `MedicalReport` and `ReportReview`; only doctor reviewer workflows can set released status |
| Appointments | `Appointment` for follow-up and referral appointments |
| Announcements | `Announcement` with English/Telugu text and explicit approval/published state |

## ID and privacy rules

Couple and person IDs come from PostgreSQL sequences and check-character SQL functions in the Session 02 migration. The seed uses the matching application generator. Duplicate warnings use registration indexes and are not auto-matched to a new ID. Case sheet versions are append-only. Medical reports are archived, not hard deleted.
