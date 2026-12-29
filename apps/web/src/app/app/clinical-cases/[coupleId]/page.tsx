"use client";

import { Suspense, useCallback, useEffect, useRef, useState } from "react";
import { useParams } from "next/navigation";
import Link from "next/link";
import { Button, Card } from "@/components/ui";
import {
  ManagementLayout,
  type WorkspacePrincipal,
} from "@/components/ManagementLayout";
import { useLanguage } from "@/components/LanguageProvider";
import { apiRequest } from "@/lib/api-client";
import {
  caseSummarySchema,
  caseSheetClinicalSaveSchema,
  clinicalAssessmentDetailsSchema,
  clinicalClassificationSchema,
  clinicalExaminationPartnerSchema,
  clinicalExaminationSchema,
  doctorReviewSchema,
  investigationRecordSchema,
  investigationsSchema,
  investigationReviewSchema,
  managementPlanSchema,
  preliminaryClinicalAssessmentSchema,
  type CaseSummaryDraft,
  type CaseSheetClinicalSection,
  type ClinicalClassification,
  type ClinicalAssessmentDetails,
  type ClinicalExaminationPartner,
  type InvestigationRecord,
  type ManagementPlanItem,
  type PreliminaryClinicalAssessment,
} from "@santhana/validation";

type CatalogueItem = {
  id: string;
  code: string;
  nameEnglish: string;
  nameTelugu: string;
  partnerSex: "FEMALE" | "MALE";
  staffNoteEnglish: string | null;
  staffNoteTelugu: string | null;
};

type ClinicalInvestigationDraft = InvestigationRecord & {
  id: string | null;
  draftKey?: string;
  doctorReview: string | null;
  result: InvestigationRecord["result"] & {
    id: string;
    reviewedByUserId: string | null;
    reviewedAt: string | null;
  };
  catalogue: {
    staffNoteEnglish: string | null;
    staffNoteTelugu: string | null;
  } | null;
};

type ClinicalResponse = {
  examinations: Array<
    ClinicalExaminationPartner & { id: string; bmi: number | null }
  >;
  investigations: Array<ClinicalInvestigationDraft & { id: string }>;
  assessmentDetails: ClinicalAssessmentDetails;
  preliminaryAssessment: PreliminaryClinicalAssessment;
  classification: ClinicalClassification | null;
  managementPlan: ManagementPlanItem[];
  caseSummary: CaseSummaryDraft & {
    coupleId: string;
    medicalOfficerName: string | null;
    signedByUserId: string | null;
    signedAt: string | null;
  };
  versions: Array<{
    id: string;
    section: string;
    versionNumber: number;
    changedByUserId: string;
    changedBy?: { displayName: string | null; role: string } | null;
    changedAt: string;
    changeSummary: string | null;
    signedLocked: boolean;
    snapshot: unknown;
  }>;
  sectionVersions: Record<string, number>;
};

type ClinicalResponsePayload = Omit<
  ClinicalResponse,
  "assessmentDetails" | "preliminaryAssessment"
> & {
  assessmentDetails: {
    clinicalNotes?: unknown;
    investigationChecklist?: unknown;
  } | null;
  preliminaryAssessment: Record<string, unknown> | null;
  classification: Record<string, unknown> | null;
  caseSummary: Record<string, unknown> | null;
};

type FieldSpec = {
  name: string;
  label: { en: string; te: string };
  kind: "text" | "textarea" | "number" | "date" | "select";
  options?: Array<{ value: string; en: string; te: string }>;
};

const answerOptions = [
  { value: "NOT_ASKED", en: "Not asked", te: "అడగలేదు" },
  { value: "YES", en: "Yes", te: "అవును" },
  { value: "NO", en: "No", te: "కాదు" },
];
const assessmentOptions = [
  { value: "NOT_ASSESSED", en: "Not assessed", te: "మూల్యాంకనం చేయలేదు" },
  { value: "SUSPECTED", en: "Suspected", te: "అనుమానం" },
  { value: "NOT_SUSPECTED", en: "Not suspected", te: "అనుమానం లేదు" },
];
const investigationStatusOptions = [
  { value: "ADVISED", en: "Advised", te: "సూచించారు" },
  { value: "SAMPLE_GIVEN", en: "Sample given", te: "నమూనా ఇచ్చారు" },
  { value: "RESULT_RECEIVED", en: "Result received", te: "ఫలితం అందింది" },
  { value: "NOT_DONE", en: "Not done", te: "చేయలేదు" },
];
const examinationFemaleFields: FieldSpec[] = [
  {
    name: "heightCm",
    label: { en: "Height (cm)", te: "ఎత్తు (సెం.మీ.)" },
    kind: "number",
  },
  {
    name: "weightKg",
    label: { en: "Weight (kg)", te: "బరువు (కి.గ్రా.)" },
    kind: "number",
  },
  {
    name: "waistCircumferenceCm",
    label: { en: "Waist circumference (cm)", te: "నడుము చుట్టుకొలత (సెం.మీ.)" },
    kind: "number",
  },
  {
    name: "bloodPressure",
    label: { en: "Blood pressure", te: "రక్తపోటు" },
    kind: "text",
  },
  {
    name: "pulseBpm",
    label: { en: "Pulse (beats/minute)", te: "నాడి (నిమిషానికి)" },
    kind: "number",
  },
  {
    name: "pallor",
    label: { en: "Pallor", te: "పాండురోగం" },
    kind: "select",
    options: answerOptions,
  },
  {
    name: "thyroidEnlargement",
    label: { en: "Thyroid enlargement", te: "థైరాయిడ్ విస్తరణ" },
    kind: "select",
    options: answerOptions,
  },
  {
    name: "signsOfAndrogenExcess",
    label: { en: "Signs of androgen excess", te: "ఆండ్రోజెన్ అధిక లక్షణాలు" },
    kind: "select",
    options: answerOptions,
  },
  {
    name: "otherSignificantFindings",
    label: { en: "Other significant findings", te: "ఇతర ముఖ్యమైన వివరాలు" },
    kind: "textarea",
  },
];

const examinationMaleFields: FieldSpec[] = [
  ...examinationFemaleFields.filter(
    (field) => field.name !== "signsOfAndrogenExcess",
  ),
];

const focusedFemaleFields: FieldSpec[] = [
  {
    name: "focusedThyroidFindings",
    label: { en: "Thyroid examination findings", te: "థైరాయిడ్ పరీక్ష వివరాలు" },
    kind: "textarea",
  },
  {
    name: "pcosHyperandrogenismFindings",
    label: {
      en: "PCOS / hyperandrogenism findings",
      te: "PCOS / ఆండ్రోజెన్ అధిక లక్షణాల వివరాలు",
    },
    kind: "textarea",
  },
  {
    name: "galactorrhoea",
    label: { en: "Galactorrhoea (if indicated)", te: "గెలాక్టోరియా (అవసరమైతే)" },
    kind: "select",
    options: answerOptions,
  },
  {
    name: "abdominalExamination",
    label: { en: "Abdominal examination", te: "ఉదర పరీక్ష" },
    kind: "textarea",
  },
  {
    name: "pelvicExaminationPerformed",
    label: { en: "Pelvic examination performed", te: "పెల్విక్ పరీక్ష నిర్వహించబడిందా" },
    kind: "select",
    options: answerOptions,
  },
  {
    name: "pelvicExaminationFindings",
    label: {
      en: "Pelvic masses / tenderness / findings",
      te: "పెల్విక్ గడ్డలు / నొప్పి / పరీక్ష వివరాలు",
    },
    kind: "textarea",
  },
];

const focusedMaleFields: FieldSpec[] = [
  {
    name: "secondarySexualCharacteristics",
    label: { en: "Secondary sexual characteristics", te: "ద్వితీయ లైంగిక లక్షణాలు" },
    kind: "textarea",
  },
  {
    name: "testicularSize",
    label: { en: "Testicular size", te: "వృషణ పరిమాణం" },
    kind: "text",
  },
  {
    name: "testicularConsistency",
    label: { en: "Testicular consistency", te: "వృషణ స్థిరత్వం" },
    kind: "text",
  },
  {
    name: "testicularPosition",
    label: { en: "Testicular position", te: "వృషణ స్థానం" },
    kind: "text",
  },
  {
    name: "varicocele",
    label: { en: "Varicocele", te: "వెరికోసీల్" },
    kind: "select",
    options: answerOptions,
  },
  {
    name: "epididymis",
    label: { en: "Epididymis", te: "ఎపిడిడైమిస్" },
    kind: "textarea",
  },
  {
    name: "bothVasaDeferentiaPresent",
    label: { en: "Both vasa deferentia present", te: "రెండు వాస్ డిఫెరెన్షియా ఉన్నాయి" },
    kind: "select",
    options: answerOptions,
  },
  {
    name: "otherGenitalFindings",
    label: { en: "Other genital findings", te: "ఇతర జననేంద్రియ వివరాలు" },
    kind: "textarea",
  },
];

const basicInvestigationRows = [
  {
    code: "CBC",
    name: { en: "CBC", te: "CBC" },
    female: true,
    male: true,
    note: { en: "", te: "" },
  },
  {
    code: "BLOOD_GLUCOSE_HBA1C",
    name: { en: "Blood glucose / HbA1c", te: "రక్త గ్లూకోజ్ / HbA1c" },
    female: true,
    male: true,
    note: { en: "As indicated", te: "అవసరాన్ని బట్టి" },
  },
  {
    code: "TSH",
    name: { en: "TSH", te: "TSH" },
    female: true,
    male: false,
    note: {
      en: "As indicated by history / clinical assessment",
      te: "చరిత్ర / వైద్య మూల్యాంకనం ప్రకారం",
    },
  },
  {
    code: "PROLACTIN",
    name: { en: "Prolactin", te: "ప్రోలాక్టిన్" },
    female: true,
    male: true,
    note: { en: "If indicated", te: "అవసరమైతే" },
  },
  {
    code: "PELVIC_ULTRASOUND",
    name: { en: "Pelvic ultrasound", te: "పెల్విక్ అల్ట్రాసౌండ్" },
    female: true,
    male: false,
    note: { en: "As clinically indicated", te: "వైద్యపరంగా అవసరమైనప్పుడు" },
  },
  {
    code: "OVULATION_ASSESSMENT",
    name: { en: "Ovulation assessment", te: "అండోత్సర్గ మూల్యాంకనం" },
    female: true,
    male: false,
    note: {
      en: "Menstrual history; progesterone if confirmation needed",
      te: "నెలసరి చరిత్ర; నిర్ధారణ అవసరమైతే ప్రొజెస్టెరోన్",
    },
  },
  {
    code: "SEMEN_ANALYSIS",
    name: { en: "Semen analysis", te: "వీర్య విశ్లేషణ" },
    female: false,
    male: true,
    note: {
      en: "Appropriate laboratory; current WHO standards",
      te: "తగిన ప్రయోగశాల; ప్రస్తుత WHO ప్రమాణాలు",
    },
  },
  {
    code: "BLOOD_GROUP_RH",
    name: { en: "Blood group and Rh", te: "రక్త గ్రూప్ మరియు Rh" },
    female: true,
    male: true,
    note: {
      en: "Male partner: as relevant to care",
      te: "పురుష భాగస్వామికి: చికిత్సకు అవసరమైనప్పుడు",
    },
  },
  {
    code: "INFECTIOUS_SCREEN",
    name: { en: "HIV / HBsAg / HCV / VDRL", te: "HIV / HBsAg / HCV / VDRL" },
    female: true,
    male: true,
    note: {
      en: "As per clinical indication and applicable protocol",
      te: "వైద్య అవసరం మరియు వర్తించే ప్రోటోకాల్ ప్రకారం",
    },
  },
] as const;

const assessmentFields: FieldSpec[] = [
  ["ovulatoryDysfunction", "Ovulatory dysfunction", "అండోత్సర్గ సమస్య"],
  ["pcos", "PCOS", "PCOS"],
  ["tubalFactor", "Tubal factor", "ఫలోపియన్ ట్యూబ్ అంశం"],
  ["uterineFactor", "Uterine factor", "గర్భాశయ అంశం"],
  ["endometriosis", "Endometriosis", "ఎండోమెట్రియోసిస్"],
  ["maleFactor", "Male factor", "పురుష అంశం"],
  ["sexualDysfunction", "Sexual dysfunction", "లైంగిక సమస్య"],
  ["endocrineDisorder", "Endocrine disorder", "ఎండోక్రైన్ సమస్య"],
  ["unexplainedInfertility", "Unexplained infertility", "కారణం తెలియని సంతానలేమి"],
  ["combinedFactors", "Combined factors", "సంయుక్త అంశాలు"],
].map(([name, en, te]) => ({
  name,
  label: { en, te },
  kind: "select" as const,
  options: assessmentOptions,
}));

const classificationOptions = [
  { value: "PRIMARY", en: "Primary infertility", te: "ప్రాథమిక సంతానలేమి" },
  { value: "SECONDARY", en: "Secondary infertility", te: "ద్వితీయ సంతానలేమి" },
  { value: "FEMALE_FACTOR", en: "Female factor", te: "మహిళా అంశం" },
  { value: "MALE_FACTOR", en: "Male factor", te: "పురుష అంశం" },
  { value: "COMBINED", en: "Combined factors", te: "సంయుక్త అంశాలు" },
  { value: "UNEXPLAINED", en: "Unexplained infertility", te: "కారణం తెలియని సంతానలేమి" },
  { value: "RECURRENT_PREGNANCY_LOSS", en: "Recurrent pregnancy loss", te: "పునరావృత గర్భ నష్టం" },
  { value: "INFERTILITY_WITH_SEXUAL_DYSFUNCTION", en: "Infertility with sexual dysfunction", te: "లైంగిక సమస్యతో కూడిన సంతానలేమి" },
] as const;

const managementPlanOptions: Array<{
  code: ManagementPlanItem["code"];
  en: string;
  te: string;
}> = [
  { code: "COUPLE_COUNSELLING", en: "Couple counselling", te: "దంపతుల కౌన్సెలింగ్" },
  { code: "FERTILE_WINDOW_EDUCATION", en: "Fertile-window education", te: "సారవంతమైన సమయంపై అవగాహన" },
  { code: "NUTRITION_WEIGHT_MANAGEMENT", en: "Nutrition and weight management", te: "పోషకాహారం మరియు బరువు నిర్వహణ" },
  { code: "TOBACCO_ALCOHOL_CESSATION", en: "Tobacco and alcohol cessation", te: "పొగాకు, మద్యపానం నిలిపివేత" },
  { code: "DIABETES_THYROID_MANAGEMENT", en: "Diabetes / thyroid management", te: "మధుమేహం / థైరాయిడ్ నిర్వహణ" },
  { code: "MEDICATION_REVIEW", en: "Medication review", te: "మందుల సమీక్ష" },
  { code: "FOLIC_ACID_COUNSELLING", en: "Folic acid counselling", te: "ఫోలిక్ యాసిడ్ కౌన్సెలింగ్" },
  { code: "BASIC_INVESTIGATIONS", en: "Basic investigations", te: "ప్రాథమిక పరీక్షలు" },
  { code: "MALE_PARTNER_EVALUATED", en: "Male partner evaluated", te: "పురుష భాగస్వామి మూల్యాంకనం" },
  { code: "SPECIALIST_REFERRAL", en: "Specialist referral", te: "నిపుణుల రిఫరల్" },
  { code: "FOLLOW_UP_DATE_ASSIGNED", en: "Follow-up date assigned", te: "తదుపరి తేదీ కేటాయింపు" },
];

const planStatusOptions = [
  { value: "PENDING", en: "Pending", te: "పెండింగ్" },
  { value: "COMPLETED", en: "Completed", te: "పూర్తయింది" },
  { value: "NOT_APPLICABLE", en: "Not applicable", te: "వర్తించదు" },
] as const;

const referralPriorityOptions = [
  { value: "GREEN", en: "GREEN — Routine", te: "GREEN — సాధారణం" },
  { value: "AMBER", en: "AMBER — Priority", te: "AMBER — ప్రాధాన్యత" },
  { value: "RED", en: "RED — Urgent", te: "RED — అత్యవసరం" },
] as const;

const doctorReviewActions = [
  { value: "ADD_NOTE", en: "Add observation", te: "వైద్య పరిశీలన జోడించండి" },
  { value: "REQUEST_MORE_INFORMATION", en: "Request information", te: "మరింత సమాచారం కోరండి" },
] as const;

const resultFields: FieldSpec[] = [
  { name: "result", label: { en: "Result", te: "ఫలితం" }, kind: "textarea" },
  { name: "units", label: { en: "Units", te: "యూనిట్లు" }, kind: "text" },
  {
    name: "referenceInformation",
    label: { en: "Laboratory reference information", te: "ల్యాబ్ సూచన సమాచారం" },
    kind: "text",
  },
  {
    name: "volumeMl",
    label: { en: "Volume (mL)", te: "పరిమాణం (mL)" },
    kind: "number",
  },
  { name: "ph", label: { en: "pH", te: "pH" }, kind: "number" },
  {
    name: "spermConcentrationMillionPerMl",
    label: {
      en: "Sperm concentration (million/mL)",
      te: "వీర్య కణ సాంద్రత (మిలియన్/mL)",
    },
    kind: "number",
  },
  {
    name: "totalSpermMillion",
    label: {
      en: "Total sperm number (million)",
      te: "మొత్తం వీర్య కణాల సంఖ్య (మిలియన్)",
    },
    kind: "number",
  },
  {
    name: "motilityPercent",
    label: { en: "Motility (%)", te: "చలనశీలత (%)" },
    kind: "number",
  },
  {
    name: "morphologyPercent",
    label: { en: "Morphology (%)", te: "రూపం (%)" },
    kind: "number",
  },
  {
    name: "vitalityPercent",
    label: { en: "Vitality (%)", te: "జీవశక్తి (%)" },
    kind: "number",
  },
  {
    name: "laboratoryName",
    label: { en: "Laboratory name", te: "ప్రయోగశాల పేరు" },
    kind: "text",
  },
  {
    name: "laboratoryDetails",
    label: { en: "Laboratory details", te: "ప్రయోగశాల వివరాలు" },
    kind: "textarea",
  },
];

function textInput(
  spec: FieldSpec,
  language: "en" | "te",
  name: string,
  value: unknown,
) {
  const base =
    "mt-1 min-h-11 w-full rounded-lg border border-[#173f93]/30 bg-white px-3 py-2 text-sm";
  if (spec.kind === "select") {
    return (
      <select
        name={name}
        aria-label={spec.label[language]}
        defaultValue={String(value ?? "")}
        className={base}
      >
        {spec.options?.map((option) => (
          <option key={option.value} value={option.value}>
            {option[language]}
          </option>
        ))}
      </select>
    );
  }
  if (spec.kind === "textarea") {
    return (
      <textarea
        name={name}
        defaultValue={String(value ?? "")}
        rows={2}
        maxLength={4000}
        className={`${base} min-h-20`}
      />
    );
  }
  return (
    <input
      name={name}
      type={spec.kind}
      step={spec.kind === "number" ? "any" : undefined}
      defaultValue={String(value ?? "")}
      className={base}
    />
  );
}

function Field({
  spec,
  language,
  name = spec.name,
  value,
}: {
  spec: FieldSpec;
  language: "en" | "te";
  name?: string;
  value: unknown;
}) {
  return (
    <label className="block text-sm font-semibold text-[#26324a]">
      {spec.label[language]}
      {textInput(spec, language, name, value)}
    </label>
  );
}

function investigationStatusLabel(
  status: InvestigationRecord["status"],
  language: "en" | "te",
) {
  if (status === "REVIEWED") {
    return language === "en" ? "Reviewed by doctor" : "వైద్యుడు సమీక్షించారు";
  }
  return (
    investigationStatusOptions.find((option) => option.value === status)?.[
      language
    ] ?? status
  );
}

function partnerFormData(
  form: HTMLFormElement,
  partnerSex: "FEMALE" | "MALE",
  existing: ClinicalExaminationPartner,
) {
  const formData = new FormData(form);
  const fields = Object.fromEntries(formData.entries());
  const consentName = `${partnerSex}.pelvicExaminationConsentRecorded`;
  const values = Object.fromEntries(
    Object.entries(fields)
      .filter(([key]) => key.startsWith(`${partnerSex}.`))
      .map(([key, value]) => [key.slice(partnerSex.length + 1), value]),
  );
  return clinicalExaminationPartnerSchema.parse({
    ...existing,
    ...values,
    pelvicExaminationConsentRecorded: form.elements.namedItem(consentName)
      ? formData.getAll(consentName).includes("on")
      : existing.pelvicExaminationConsentRecorded,
    partnerSex,
  });
}

const assessmentCopy = {
  en: {
    stage2: "Stage 2 — Clinical examination & basic investigations",
    generalExamination: "A. General examination",
    focusedExamination: "B. Focused examination",
    investigations: "C. Basic investigation checklist",
    preliminary: "D. Preliminary clinical assessment",
    clinicalNotes: "Clinical notes",
    consent: "Informed consent documented before pelvic examination",
    consentHelp:
      "A pelvic examination can only be recorded when consent is documented.",
    notOrder:
      "Checklist selections document clinical planning only; they do not automatically order tests.",
    partner: "Female partner",
    malePartner: "Male partner",
    femaleFocusedGuidance:
      "Focused thyroid examination; assess PCOS / hyperandrogenism signs and galactorrhoea if indicated; abdominal examination. Perform pelvic examination only when clinically indicated, with informed consent and appropriate privacy; assess for masses or tenderness.",
    maleFocusedGuidance:
      "Assess secondary sexual characteristics; testicular size, consistency and position; varicocele; epididymis and vasa deferentia; assess penile or genital abnormalities when indicated.",
    item: "Investigation",
    female: "Female",
    male: "Male",
    guidance: "Clinical guidance",
    customInvestigation: "Other investigations",
    otherInvestigationHelper:
      "Use the investigation catalogue or add a custom investigation below.",
    status: "Assessment",
    findings: "Findings / comments",
    possibleCause: "Possible cause",
    saveChecklist: "Save checklist",
    saveNotes: "Save clinical notes",
  },
  te: {
    stage2: "దశ 2 — వైద్య పరీక్ష మరియు ప్రాథమిక పరీక్షలు",
    generalExamination: "A. సాధారణ పరీక్ష",
    focusedExamination: "B. ప్రత్యేక పరీక్ష",
    investigations: "C. ప్రాథమిక పరీక్షల జాబితా",
    preliminary: "D. ప్రాథమిక వైద్య మూల్యాంకనం",
    clinicalNotes: "వైద్య గమనికలు",
    consent: "పెల్విక్ పరీక్షకు ముందు సమాచారం ఆధారిత సమ్మతి నమోదు చేయబడింది",
    consentHelp: "సమ్మతి నమోదు చేసిన తర్వాతే పెల్విక్ పరీక్షను నమోదు చేయవచ్చు.",
    notOrder: "ఈ జాబితా వైద్య ప్రణాళికను మాత్రమే నమోదు చేస్తుంది; పరీక్షలకు స్వయంచాలక ఆర్డర్ ఇవ్వదు.",
    partner: "స్త్రీ భాగస్వామి",
    malePartner: "పురుష భాగస్వామి",
    femaleFocusedGuidance:
      "థైరాయిడ్ పరీక్ష; PCOS / ఆండ్రోజెన్ అధిక లక్షణాలు మరియు అవసరమైతే గెలాక్టోరియా మూల్యాంకనం; ఉదర పరీక్ష. వైద్యపరంగా అవసరమైనప్పుడు మాత్రమే, సమాచారం ఆధారిత సమ్మతి మరియు తగిన గోప్యతతో పెల్విక్ పరీక్ష చేయండి; గడ్డలు లేదా నొప్పిని పరిశీలించండి.",
    maleFocusedGuidance:
      "ద్వితీయ లైంగిక లక్షణాలు; వృషణ పరిమాణం, స్థిరత్వం మరియు స్థానం; వెరికోసీల్; ఎపిడిడైమిస్ మరియు వాస్ డిఫెరెన్షియా; అవసరమైతే పురుషాంగం లేదా జననేంద్రియ అసాధారణతలను పరిశీలించండి.",
    item: "పరీక్ష",
    female: "స్త్రీ",
    male: "పురుషుడు",
    guidance: "వైద్య మార్గదర్శకం",
    customInvestigation: "ఇతర పరీక్షలు",
    otherInvestigationHelper:
      "పరీక్షల కేటలాగ్‌ను ఉపయోగించండి లేదా క్రింద కస్టమ్ పరీక్షను జోడించండి.",
    status: "మూల్యాంకనం",
    findings: "వివరాలు / వ్యాఖ్యలు",
    possibleCause: "సంభావ్య కారణం",
    saveChecklist: "జాబితాను సేవ్ చేయండి",
    saveNotes: "వైద్య గమనికలను సేవ్ చేయండి",
  },
} as const;

const doctorWorkflowCopy = {
  en: {
    history: "Counsellor-entered history",
    care: "Referrals and follow-up",
    stage3: "Stage 3 — Doctor clinical decisions",
    classification: "Clinical classification",
    risk: "Risk assessment and referral priority",
    management: "Primary-care management plan",
    summary: "Final case summary",
    summaryAddendumDraft: "This is a new draft after the signed version. Earlier signed versions remain in version history.",
    observations: "Doctor observations and information requests",
    action: "Action",
    note: "Observation or information requested",
    saveNote: "Save Doctor observation",
    requestInformation: "Request information",
    saveDraft: "Save Draft",
    signOff: "Sign Off this version",
    signed: "Signed version",
    noSignedVersions: "No signed summary versions yet.",
    historyTitle: "Version history",
    version: "Version",
    author: "Entered by",
    changedAt: "Updated",
    signedLabel: "Signed",
    signedBy: "Signed by",
    signedOn: "Signed on",
    notRecorded: "Not recorded",
    status: "Plan status",
    planNotes: "Management notes",
    followUpDate: "Follow-up date",
    treatmentDecision: "Treatment required",
    provisionalDiagnosis: "Provisional diagnosis",
    riskFactors: "Identified risk factors",
    managementAdvised: "Management advised",
    referralRecommendation: "Referral recommendation",
    referralPriority: "Referral priority",
    nextFollowUpDate: "Next follow-up date",
    treatmentRequiredDecision: "Treatment required decision",
    markReviewed: "Mark Reviewed",
    confirmation: "Sign off this summary version? The signed version will be preserved and locked.",
  },
  te: {
    history: "కౌన్సెలర్ నమోదు చేసిన చరిత్ర",
    care: "రిఫరల్స్ మరియు తదుపరి సందర్శన",
    stage3: "దశ 3 — వైద్యుడి వైద్య నిర్ణయాలు",
    classification: "వైద్య వర్గీకరణ",
    risk: "ప్రమాద మూల్యాంకనం మరియు రిఫరల్ ప్రాధాన్యత",
    management: "ప్రాథమిక సంరక్షణ నిర్వహణ ప్రణాళిక",
    summary: "చివరి కేసు సారాంశం",
    summaryAddendumDraft: "సంతకం చేసిన సంచిక తర్వాత ఇది కొత్త డ్రాఫ్ట్. మునుపటి సంతకం చేసిన సంచికలు సంచిక చరిత్రలో ఉంటాయి.",
    observations: "వైద్యుడి పరిశీలనలు మరియు సమాచార అభ్యర్థనలు",
    action: "చర్య",
    note: "పరిశీలన లేదా కోరిన సమాచారం",
    saveNote: "వైద్యుడి పరిశీలనను సేవ్ చేయండి",
    requestInformation: "సమాచారం కోరండి",
    saveDraft: "డ్రాఫ్ట్ సేవ్ చేయండి",
    signOff: "ఈ సంచికపై సంతకం చేయండి",
    signed: "సంతకం చేసిన సంచిక",
    noSignedVersions: "ఇంకా సంతకం చేసిన సారాంశ సంచికలు లేవు.",
    historyTitle: "సంచిక చరిత్ర",
    version: "సంచిక",
    author: "నమోదు చేసినవారు",
    changedAt: "నవీకరించిన సమయం",
    signedLabel: "సంతకం చేశారు",
    signedBy: "సంతకం చేసినవారు",
    signedOn: "సంతకం తేదీ",
    notRecorded: "నమోదు కాలేదు",
    status: "ప్రణాళిక స్థితి",
    planNotes: "నిర్వహణ గమనికలు",
    followUpDate: "తదుపరి సందర్శన తేదీ",
    treatmentDecision: "చికిత్స అవసరం",
    provisionalDiagnosis: "తాత్కాలిక నిర్ధారణ",
    riskFactors: "గుర్తించిన ప్రమాద కారకాలు",
    managementAdvised: "సూచించిన నిర్వహణ",
    referralRecommendation: "రిఫరల్ సిఫార్సు",
    referralPriority: "రిఫరల్ ప్రాధాన్యత",
    nextFollowUpDate: "తదుపరి సందర్శన తేదీ",
    treatmentRequiredDecision: "చికిత్స అవసరమనే నిర్ణయం",
    markReviewed: "సమీక్ష పూర్తయింది",
    confirmation: "ఈ సారాంశ సంచికపై సంతకం చేయాలా? సంతకం చేసిన సంచిక భద్రపరచబడి లాక్ అవుతుంది.",
  },
} as const;

function ClinicalCaseContent() {
  const params = useParams<{ coupleId: string }>();
  const coupleId = params.coupleId;
  const { language } = useLanguage();
  const [principal, setPrincipal] = useState<WorkspacePrincipal | null>(null);
  const [clinical, setClinical] = useState<ClinicalResponse | null>(null);
  const [catalogue, setCatalogue] = useState<CatalogueItem[]>([]);
  const [draftInvestigations, setDraftInvestigations] = useState<
    ClinicalInvestigationDraft[]
  >([]);
  const [removedRecordIds, setRemovedRecordIds] = useState<string[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [sectionVersions, setSectionVersions] = useState<
    Record<string, number>
  >({});
  const [dirty, setDirty] = useState(false);
  const [bmiValues, setBmiValues] = useState<Record<string, number | null>>({});
  const [selectedCatalog, setSelectedCatalog] = useState("");
  const [doctorReviewAction, setDoctorReviewAction] = useState<
    "ADD_NOTE" | "REQUEST_MORE_INFORMATION"
  >("ADD_NOTE");
  const dirtyRef = useRef(false);
  const dirtySectionsRef = useRef(new Set<string>());
  const customTestInputRef = useRef<HTMLInputElement>(null);
  const [customTestName, setCustomTestName] = useState("");
  const [customTestError, setCustomTestError] = useState("");
  const [customTestSex, setCustomTestSex] = useState<"FEMALE" | "MALE">(
    "FEMALE",
  );

  const text =
    language === "en"
      ? {
          title: "Clinical assessment and review",
          loading: "Loading clinical case…",
          failed: "Could not load this clinical case.",
          retry: "Reload case",
          save: "Save Draft",
          saved: "Saved to server",
          addTest: "Add selected catalogue test",
          testCatalog: "Investigation catalogue",
          choose: "Choose a catalogue item",
          custom: "Add a custom investigation",
          addCustom: "Add custom test",
          removeSection: "Remove section",
          customNameRequired: "Enter an investigation name before adding it.",
          catalogueUnavailable:
            "No catalogue items are available. Apply the latest database migrations or contact support.",
          testName: "Investigation name",
          uploadPoint:
            "Report upload and document linking will be added in Session 11.",
          bmi: "Calculated BMI",
          bmiWarning:
            "Check the entered height and weight; this BMI is outside a usual plausible range.",
          bmiNote:
            "BMI is calculated from the entered height and weight; it is not editable.",
          noResult: "No result details entered.",
          warning:
            "A single abnormal semen analysis does not establish sterility. Do not use sperm count alone to determine fertility status.",
          leave: "Unsaved changes remain on this page. Leave anyway?",
        }
      : {
          title: "వైద్య మూల్యాంకనం మరియు సమీక్ష",
          loading: "వైద్య కేసును లోడ్ చేస్తున్నాం…",
          failed: "ఈ వైద్య కేసును లోడ్ చేయలేకపోయాం.",
          retry: "కేసును మళ్లీ లోడ్ చేయండి",
          save: "డ్రాఫ్ట్ సేవ్ చేయండి",
          saved: "సర్వర్‌లో సేవ్ అయింది",
          addTest: "ఎంచుకున్న కేటలాగ్ పరీక్షను జోడించండి",
          testCatalog: "పరీక్షల కేటలాగ్",
          choose: "కేటలాగ్ అంశాన్ని ఎంచుకోండి",
          custom: "కస్టమ్ పరీక్ష జోడించండి",
          addCustom: "కస్టమ్ పరీక్ష జోడించండి",
          removeSection: "విభాగాన్ని తొలగించండి",
          customNameRequired: "జోడించే ముందు పరీక్ష పేరు నమోదు చేయండి.",
          catalogueUnavailable:
            "కేటలాగ్ అంశాలు అందుబాటులో లేవు. తాజా డేటాబేస్ మైగ్రేషన్‌లను అమలు చేయండి లేదా సహాయాన్ని సంప్రదించండి.",
          testName: "పరీక్ష పేరు",
          uploadPoint: "నివేదిక అప్‌లోడ్ మరియు డాక్యుమెంట్ లింక్ సెషన్ 11లో జోడిస్తాం.",
          bmi: "లెక్కించిన BMI",
          bmiWarning:
            "నమోదు చేసిన ఎత్తు, బరువు పరిశీలించండి; ఈ BMI సాధారణ సాధ్యమైన పరిధికి వెలుపల ఉంది.",
          bmiNote: "నమోదు చేసిన ఎత్తు, బరువు ఆధారంగా BMI లెక్కించబడుతుంది; మార్చలేరు.",
          noResult: "ఫలిత వివరాలు నమోదు చేయలేదు.",
          warning:
            "ఒక అసాధారణ వీర్య విశ్లేషణ మాత్రమే వంధ్యత్వాన్ని నిర్ధారించదు. వీర్య కణాల సంఖ్య ఒక్కటితో సంతానోత్పత్తిని నిర్ణయించకూడదు.",
          leave: "ఈ పేజీలో సేవ్ కాని మార్పులున్నాయి. అయినా వెళ్లాలా?",
        };

  const readClinical = useCallback(
    async (clearUnsaved = true) => {
      setLoading(true);
      setError("");
      try {
        const [result, items] = await Promise.all([
          apiRequest<ClinicalResponsePayload>(
            `/couples/${encodeURIComponent(coupleId)}/case-sheet/clinical`,
          ),
          apiRequest<CatalogueItem[]>(
            `/couples/${encodeURIComponent(coupleId)}/case-sheet/catalogue`,
          ),
        ]);
        const normalized: ClinicalResponse = {
          ...result,
          examinations: clinicalExaminationSchema
            .parse({
              partners:
                result.examinations.length === 2
                  ? result.examinations
                  : [
                      ...result.examinations,
                      ...(["FEMALE", "MALE"] as const)
                        .filter(
                          (sex) =>
                            !result.examinations.some(
                              (exam) => exam.partnerSex === sex,
                            ),
                        )
                        .map((partnerSex) => ({ partnerSex })),
                    ],
            })
            .partners.map((partner) => ({
              ...partner,
              id:
                result.examinations.find(
                  (item) => item.partnerSex === partner.partnerSex,
                )?.id ?? "",
              bmi:
                result.examinations.find(
                  (item) => item.partnerSex === partner.partnerSex,
                )?.bmi ?? null,
            })),
          investigations: investigationsSchema
            .parse({
              records: result.investigations.map((record) => ({
                ...record,
                result: record.result ?? {},
              })),
            })
            .records.map((record, index) => ({
              ...record,
              id: result.investigations[index]?.id ?? null,
              doctorReview: result.investigations[index]?.doctorReview ?? null,
              result: {
                ...record.result,
                id: result.investigations[index]?.result?.id ?? "",
                reviewedByUserId:
                  result.investigations[index]?.result?.reviewedByUserId ??
                  null,
                reviewedAt:
                  result.investigations[index]?.result?.reviewedAt ?? null,
              },
              catalogue: result.investigations[index]?.catalogue ?? null,
            })),
          assessmentDetails: clinicalAssessmentDetailsSchema.parse({
            clinicalNotes: result.assessmentDetails?.clinicalNotes,
            investigationChecklist:
              result.assessmentDetails?.investigationChecklist ?? undefined,
          }),
          preliminaryAssessment: preliminaryClinicalAssessmentSchema.parse(
            result.preliminaryAssessment ?? {},
          ),
          classification: clinicalClassificationSchema.parse(
            result.classification ?? {},
          ),
          managementPlan: managementPlanSchema.parse({
            items: result.managementPlan ?? [],
          }).items,
          caseSummary: {
            ...caseSummarySchema.parse(result.caseSummary ?? {}),
            coupleId,
            medicalOfficerName:
              typeof result.caseSummary?.medicalOfficerName === "string"
                ? result.caseSummary.medicalOfficerName
                : null,
            signedByUserId:
              typeof result.caseSummary?.signedByUserId === "string"
                ? result.caseSummary.signedByUserId
                : null,
            signedAt:
              typeof result.caseSummary?.signedAt === "string"
                ? result.caseSummary.signedAt
                : null,
          },
          sectionVersions: result.sectionVersions,
        };
        setClinical(normalized);
        if (clearUnsaved || !dirtySectionsRef.current.has("investigations")) {
          setDraftInvestigations(normalized.investigations);
        }
        setSectionVersions((current) => ({
          ...current,
          ...normalized.sectionVersions,
        }));
        setCatalogue(items);
        if (
          clearUnsaved ||
          !dirtySectionsRef.current.has("clinicalExamination")
        ) {
          setBmiValues(
            Object.fromEntries(
              normalized.examinations.map((item) => [
                item.partnerSex,
                item.bmi,
              ]),
            ),
          );
        }
        if (clearUnsaved) {
          dirtySectionsRef.current.clear();
          setRemovedRecordIds([]);
          setDirty(false);
          dirtyRef.current = false;
        }
      } catch (caught) {
        setError(
          caught instanceof Error
            ? caught.message
            : "Could not load clinical case",
        );
      } finally {
        setLoading(false);
      }
    },
    [coupleId],
  );

  useEffect(() => {
    void Promise.resolve().then(() => readClinical());
  }, [readClinical]);

  useEffect(() => {
    void apiRequest<WorkspacePrincipal>("/auth/me")
      .then(setPrincipal)
      .catch((caught: unknown) => {
        setError(
          caught instanceof Error
            ? caught.message
            : "Could not load clinical case",
        );
      });
  }, []);

  useEffect(() => {
    const beforeUnload = (event: BeforeUnloadEvent) => {
      if (!dirtyRef.current) return;
      event.preventDefault();
      event.returnValue = "";
    };
    window.addEventListener("beforeunload", beforeUnload);
    return () => window.removeEventListener("beforeunload", beforeUnload);
  }, []);

  function markChanged(section: string) {
    dirtySectionsRef.current.add(section);
    setDirty(true);
    dirtyRef.current = true;
    setNotice("");
  }

  async function saveSection(
    event: React.FormEvent<HTMLFormElement>,
    section: CaseSheetClinicalSection,
    collect: (form: HTMLFormElement) => unknown,
  ) {
    event.preventDefault();
    setError("");
    try {
      const data = collect(event.currentTarget);
      const body = caseSheetClinicalSaveSchema.parse({
        section,
        expectedVersion: sectionVersions[section] ?? 0,
        data,
      });
      const saved = await apiRequest<{
        versionNumber: number;
        savedAt: string;
        changedByUserId: string;
      }>(`/couples/${encodeURIComponent(coupleId)}/case-sheet/clinical`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });
      setSectionVersions((current) => ({
        ...current,
        [section]: saved.versionNumber,
      }));
      if (section === "investigations") setRemovedRecordIds([]);
      dirtySectionsRef.current.delete(section);
      setDirty(dirtySectionsRef.current.size > 0);
      dirtyRef.current = dirtySectionsRef.current.size > 0;
      setNotice(text.saved);
      void readClinical(false);
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "Save failed");
    }
  }

  function updateBmi(form: HTMLFormElement, partnerSex: "FEMALE" | "MALE") {
    const data = new FormData(form);
    const height = Number(data.get(`${partnerSex}.heightCm`));
    const weight = Number(data.get(`${partnerSex}.weightKg`));
    setBmiValues((current) => ({
      ...current,
      [partnerSex]:
        Number.isFinite(height) &&
        Number.isFinite(weight) &&
        height > 0 &&
        weight > 0
          ? Number((weight / (height / 100) ** 2).toFixed(1))
          : null,
    }));
  }

  function addCatalogueInvestigation() {
    const item = catalogue.find((entry) => entry.id === selectedCatalog);
    if (!item) return;
    const record = investigationRecordSchema.parse({
      catalogueId: item.id,
      partnerSex: item.partnerSex,
      testName: item.nameEnglish,
      indicated: true,
      status: "ADVISED",
      result: {},
    });
    setDraftInvestigations((current) => [
      ...current,
      {
        ...record,
        draftKey: crypto.randomUUID(),
        doctorReview: null,
        catalogue: null,
        result: {
          ...record.result,
          id: "",
          reviewedByUserId: null,
          reviewedAt: null,
        },
      },
    ]);
    markChanged("investigations");
  }

  function addCustomInvestigation() {
    const testName = customTestName.trim();
    if (!testName) {
      setCustomTestError(text.customNameRequired);
      customTestInputRef.current?.focus();
      return;
    }
    setCustomTestError("");
    const record = investigationRecordSchema.parse({
      partnerSex: customTestSex,
      testName,
      indicated: true,
      status: "ADVISED",
      result: {},
    });
    setDraftInvestigations((current) => [
      ...current,
      {
        ...record,
        draftKey: crypto.randomUUID(),
        doctorReview: null,
        catalogue: null,
        result: {
          ...record.result,
          id: "",
          reviewedByUserId: null,
          reviewedAt: null,
        },
      },
    ]);
    setCustomTestName("");
    markChanged("investigations");
  }

  function removeInvestigation(index: number) {
    const record = draftInvestigations[index];
    if (!record) return;
    const recordId = record.id;
    if (recordId) {
      setRemovedRecordIds((current) =>
        current.includes(recordId) ? current : [...current, recordId],
      );
    }
    const onlyUnsavedRecord =
      !recordId &&
      removedRecordIds.length === 0 &&
      draftInvestigations.length === 1;
    setDraftInvestigations((current) =>
      current.filter((_, recordIndex) => recordIndex !== index),
    );
    if (onlyUnsavedRecord) {
      dirtySectionsRef.current.delete("investigations");
      const hasUnsavedChanges = dirtySectionsRef.current.size > 0;
      setDirty(hasUnsavedChanges);
      dirtyRef.current = hasUnsavedChanges;
      setNotice("");
      return;
    }
    markChanged("investigations");
  }

  async function reviewInvestigation(
    investigationId: string,
    note: string,
    form: HTMLFormElement,
  ) {
    setError("");
    try {
      const body = investigationReviewSchema.parse({
        expectedVersion: sectionVersions.investigationReview ?? 0,
        investigationId,
        doctorReview: note,
      });
      await apiRequest(
        `/couples/${encodeURIComponent(coupleId)}/case-sheet/investigations/review`,
        {
          method: "PUT",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(body),
        },
      );
      form.reset();
      setNotice(text.saved);
      dirtySectionsRef.current.delete("investigationReview");
      setDirty(dirtySectionsRef.current.size > 0);
      dirtyRef.current = dirtySectionsRef.current.size > 0;
      void readClinical(false);
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "Review save failed");
    }
  }

  async function saveDoctorReview(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    const form = event.currentTarget;
    try {
      const values = new FormData(form);
      const body = doctorReviewSchema.parse({
        expectedVersion: sectionVersions.doctorReview ?? 0,
        action: values.get("action"),
        note: values.get("note"),
        comparedVersionIds: [],
      });
      const saved = await apiRequest<{ versionNumber: number }>(
        `/couples/${encodeURIComponent(coupleId)}/case-sheet/review`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(body),
        },
      );
      setSectionVersions((current) => ({
        ...current,
        doctorReview: saved.versionNumber,
      }));
      form.reset();
      setDoctorReviewAction("ADD_NOTE");
      setNotice(text.saved);
      void readClinical(false);
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "Review save failed");
    }
  }

  async function signOffSummary(form: HTMLFormElement) {
    setError("");
    if (!window.confirm(doctorWorkflowCopy[language].confirmation)) return;
    try {
      const data = caseSummarySchema.parse(
        Object.fromEntries(new FormData(form).entries()),
      );
      const body = caseSheetClinicalSaveSchema.parse({
        section: "caseSummary",
        expectedVersion: sectionVersions.caseSummary ?? 0,
        data,
      });
      const signed = await apiRequest<{ versionNumber: number }>(
        `/couples/${encodeURIComponent(coupleId)}/case-sheet/sign-off`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(body),
        },
      );
      setSectionVersions((current) => ({
        ...current,
        caseSummary: signed.versionNumber,
      }));
      setNotice(text.saved);
      void readClinical(false);
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "Sign-off failed");
    }
  }

  const mayEditClinical =
    principal?.role === "COUNSELLOR" || principal?.role === "DOCTOR";
  const mayEditDecisions = principal?.role === "DOCTOR";
  const mayEditPreliminaryAssessment = mayEditClinical || mayEditDecisions;
  const backHref =
    principal?.role === "DOCTOR" ? "/app/case-review" : "/app/my-couples";
  const partners = clinical?.examinations ?? [];
  const latestDoctorReview = clinical?.versions.find((version) => version.section === "doctorReview");
  const closeReviewSnapshot = latestDoctorReview?.snapshot;
  const reviewClosed = typeof closeReviewSnapshot === "object" && closeReviewSnapshot !== null &&
    "action" in closeReviewSnapshot && closeReviewSnapshot.action === "CLOSE_REVIEW";

  async function closeReview() {
    if (!window.confirm("Close this Doctor review? This will record your identity and the completion time.")) return;
    try {
      await apiRequest(`/couples/${encodeURIComponent(coupleId)}/case-sheet/close-review`, { method: "POST" });
      setNotice("Doctor review completed.");
      await readClinical(false);
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "Could not close this review.");
    }
  }

  return (
    <ManagementLayout
      allowedRoles={["COUNSELLOR", "DOCTOR"]}
      title={{ en: text.title, te: text.title }}
    >
      {() => {
        return (
          <div className="mt-5 space-y-5">
            <Link
              href={backHref}
              onClick={(event) => {
                if (dirtyRef.current && !window.confirm(text.leave))
                  event.preventDefault();
              }}
              className="inline-flex min-h-11 items-center font-semibold text-[#2f8752] hover:underline"
            >
              ← {language === "en" ? "Back" : "వెనక్కి"}
            </Link>
            <Link
              href={`/app/documents/${encodeURIComponent(coupleId)}`}
              onClick={(event) => {
                if (dirtyRef.current && !window.confirm(text.leave))
                  event.preventDefault();
              }}
              className="ml-4 inline-flex min-h-11 items-center font-semibold text-[#2f8752] hover:underline"
            >
              {language === "en" ? "Medical documents" : "వైద్య పత్రాలు"}
            </Link>
            <Link
              href={`/app/my-couples/${encodeURIComponent(coupleId)}/history?returnTo=${encodeURIComponent(`/app/clinical-cases/${coupleId}`)}`}
              className="ml-4 inline-flex min-h-11 items-center font-semibold text-[#2f8752] hover:underline"
            >
              {doctorWorkflowCopy[language].history}
            </Link>
            <Link
              href={`/app/care/${encodeURIComponent(coupleId)}`}
              className="ml-4 inline-flex min-h-11 items-center font-semibold text-[#2f8752] hover:underline"
            >
              {doctorWorkflowCopy[language].care}
            </Link>
            {clinical && principal?.role === "DOCTOR" && (
              <section aria-label="Doctor review completion" className="mt-4 flex flex-wrap items-center justify-between gap-4 rounded-xl border border-[#0c2c6d]/20 bg-white p-4 shadow-sm sm:p-5">
                <div>
                  <h2 className="text-lg font-bold text-[#0c2c6d]">Doctor review</h2>
                  {reviewClosed ? (
                    <p role="status" className="mt-1 text-sm text-green-800">
                      Review completed by {latestDoctorReview?.changedBy?.displayName ?? "Doctor"} · {latestDoctorReview ? new Date(latestDoctorReview.changedAt).toLocaleString(language === "en" ? "en" : "te-IN") : ""}
                    </p>
                  ) : clinical.caseSummary.signedAt ? (
                    <p className="mt-1 text-sm text-slate-600">Case summary signed. You can now close this review.</p>
                  ) : (
                    <p className="mt-1 text-sm text-slate-600">Sign the case summary before closing the review.</p>
                  )}
                </div>
                {!reviewClosed && (
                  <Button type="button" disabled={!clinical.caseSummary.signedAt} onClick={() => void closeReview()} className="min-h-12 bg-[#0c2c6d] px-5 text-white">
                    Close Review
                  </Button>
                )}
              </section>
            )}
            {loading && <p role="status">{text.loading}</p>}
            {error && (
              <p
                role="alert"
                className="rounded-lg bg-red-50 p-3 text-sm text-red-900"
              >
                {error}
              </p>
            )}
            {notice && (
              <p
                role="status"
                className="rounded-lg bg-[#fff8e8] p-3 text-sm text-[#2f8752]"
              >
                {notice}
              </p>
            )}
            {clinical && (
              <>
                <p className="text-sm text-slate-600">
                  {language === "en" ? "Couple record" : "దంపతుల రికార్డు"}:{" "}
                  <strong>{coupleId}</strong>
                  {dirty && (
                    <span className="ml-3 text-amber-800">
                      {language === "en" ? "Unsaved changes" : "సేవ్ కాని మార్పులు"}
                    </span>
                  )}
                </p>

                <h2 className="border-b-2 border-[#2f8752] pb-2 text-2xl font-bold text-[#173f93]">
                  {assessmentCopy[language].stage2}
                </h2>
                <Card className="p-5">
                  <h3 className="text-xl font-bold text-[#173f93]">
                    {assessmentCopy[language].generalExamination}
                  </h3>
                  <form
                    className="mt-4 space-y-5"
                    onInput={(event) => {
                      markChanged("clinicalExamination");
                      const form = event.currentTarget;
                      updateBmi(form, "FEMALE");
                      updateBmi(form, "MALE");
                    }}
                    onChange={() => markChanged("clinicalExamination")}
                    onSubmit={(event) => {
                      const form = event.currentTarget;
                      void saveSection(event, "clinicalExamination", () =>
                        clinicalExaminationSchema.parse({
                          partners: (["FEMALE", "MALE"] as const).map((sex) => {
                            const existing =
                              partners.find(
                                (item) => item.partnerSex === sex,
                              ) ??
                              clinicalExaminationPartnerSchema.parse({
                                partnerSex: sex,
                              });
                            return partnerFormData(form, sex, existing);
                          }),
                        }),
                      );
                    }}
                  >
                    {(["FEMALE", "MALE"] as const).map((sex) => {
                      const existing = partners.find(
                        (item) => item.partnerSex === sex,
                      );
                      const fields =
                        sex === "FEMALE"
                          ? examinationFemaleFields
                          : examinationMaleFields;
                      const anthropometricFields = fields.filter((field) =>
                        ["heightCm", "weightKg"].includes(field.name),
                      );
                      const remainingFields = fields.filter(
                        (field) =>
                          !["heightCm", "weightKg"].includes(field.name),
                      );
                      const bmi = bmiValues[sex] ?? null;
                      return (
                        <section
                          key={sex}
                          className={`rounded-xl border-l-4 p-4 ${sex === "FEMALE" ? "border-pink-700 bg-pink-50/30" : "border-sky-700 bg-sky-50/30"}`}
                        >
                          <h3 className="mb-4 font-bold text-[#173f93]">
                            {sex === "FEMALE"
                              ? language === "en"
                                ? "Female partner examination"
                                : "మహిళ భాగస్వామి పరీక్ష"
                              : language === "en"
                                ? "Male partner examination"
                                : "పురుష భాగస్వామి పరీక్ష"}
                          </h3>
                          <fieldset
                            disabled={!mayEditClinical}
                            className="grid gap-4 sm:grid-cols-2"
                          >
                            {anthropometricFields.map((field) => (
                              <Field
                                key={field.name}
                                spec={field}
                                language={language}
                                name={`${sex}.${field.name}`}
                                value={
                                  existing?.[
                                    field.name as keyof ClinicalExaminationPartner
                                  ]
                                }
                              />
                            ))}
                            <p className="text-sm text-slate-700 sm:col-span-2">
                              {text.bmi}: {bmi ?? "—"}. {text.bmiNote}
                              {bmi !== null && (bmi < 10 || bmi > 80) && (
                                <span
                                  role="alert"
                                  className="mt-1 block text-amber-900"
                                >
                                  {text.bmiWarning}
                                </span>
                              )}
                            </p>
                            {remainingFields.map((field) => (
                              <Field
                                key={field.name}
                                spec={field}
                                language={language}
                                name={`${sex}.${field.name}`}
                                value={
                                  existing?.[
                                    field.name as keyof ClinicalExaminationPartner
                                  ]
                                }
                              />
                            ))}
                          </fieldset>
                        </section>
                      );
                    })}
                    {mayEditClinical && (
                      <Button type="submit">{text.save}</Button>
                    )}
                  </form>
                </Card>

                <Card className="p-5">
                  <h3 className="text-xl font-bold text-[#173f93]">
                    {assessmentCopy[language].focusedExamination}
                  </h3>
                  <form
                    className="mt-4 space-y-5"
                    onInput={() => markChanged("clinicalExamination")}
                    onChange={() => markChanged("clinicalExamination")}
                    onSubmit={(event) => {
                      const form = event.currentTarget;
                      void saveSection(event, "clinicalExamination", () =>
                        clinicalExaminationSchema.parse({
                          partners: (["FEMALE", "MALE"] as const).map((sex) => {
                            const existing =
                              partners.find(
                                (item) => item.partnerSex === sex,
                              ) ??
                              clinicalExaminationPartnerSchema.parse({
                                partnerSex: sex,
                              });
                            return partnerFormData(form, sex, existing);
                          }),
                        }),
                      );
                    }}
                  >
                    {(["FEMALE", "MALE"] as const).map((sex) => {
                      const existing = partners.find(
                        (item) => item.partnerSex === sex,
                      );
                      const fields =
                        sex === "FEMALE"
                          ? focusedFemaleFields
                          : focusedMaleFields;
                      return (
                        <section
                          key={sex}
                          className={`rounded-xl border-l-4 p-4 ${sex === "FEMALE" ? "border-pink-700 bg-pink-50/30" : "border-sky-700 bg-sky-50/30"}`}
                        >
                          <h4 className="mb-4 font-bold text-[#173f93]">
                            {sex === "FEMALE"
                              ? assessmentCopy[language].partner
                              : assessmentCopy[language].malePartner}
                          </h4>
                          <p className="mb-4 text-sm text-slate-700">
                            {sex === "FEMALE"
                              ? assessmentCopy[language].femaleFocusedGuidance
                              : assessmentCopy[language].maleFocusedGuidance}
                          </p>
                          <fieldset
                            disabled={!mayEditClinical}
                            className="grid gap-4 sm:grid-cols-2"
                          >
                            {fields.map((field) => (
                              <Field
                                key={field.name}
                                spec={field}
                                language={language}
                                name={`${sex}.${field.name}`}
                                value={
                                  existing?.[
                                    field.name as keyof ClinicalExaminationPartner
                                  ]
                                }
                              />
                            ))}
                            {sex === "FEMALE" && (
                              <label className="flex min-h-11 items-center gap-3 text-sm font-semibold text-[#26324a] sm:col-span-2">
                                <input
                                  name="FEMALE.pelvicExaminationConsentRecorded"
                                  type="checkbox"
                                  defaultChecked={
                                    existing?.pelvicExaminationConsentRecorded ??
                                    false
                                  }
                                  className="size-5"
                                />
                                {assessmentCopy[language].consent}
                              </label>
                            )}
                          </fieldset>
                          {sex === "FEMALE" && (
                            <p className="mt-2 text-sm text-slate-700">
                              {assessmentCopy[language].consentHelp}
                            </p>
                          )}
                        </section>
                      );
                    })}
                    {mayEditClinical && (
                      <Button type="submit">{text.save}</Button>
                    )}
                  </form>
                </Card>

                <Card className="p-5">
                  <h3 className="text-xl font-bold text-[#173f93]">
                    {assessmentCopy[language].investigations}
                  </h3>
                  <p className="mt-2 text-sm text-slate-700">
                    {assessmentCopy[language].notOrder}
                  </p>
                  <form
                    className="mt-4 space-y-5"
                    onChange={() => markChanged("clinicalAssessmentDetails")}
                    onSubmit={(event) => {
                      const form = event.currentTarget;
                      void saveSection(
                        event,
                        "clinicalAssessmentDetails",
                        () => {
                          const data = new FormData(form);
                          const selected = (name: string) => {
                            const value = data.get(name);
                            return value === "on" || value === "true";
                          };
                          return clinicalAssessmentDetailsSchema.parse({
                            investigationChecklist: basicInvestigationRows.map(
                              (row) => ({
                                code: row.code,
                                femaleSelected: selected(
                                  `investigationChecklist.${row.code}.femaleSelected`,
                                ),
                                maleSelected: selected(
                                  `investigationChecklist.${row.code}.maleSelected`,
                                ),
                                notesResult: data.get(
                                  `investigationChecklist.${row.code}.notesResult`,
                                ),
                              }),
                            ),
                            clinicalNotes: data.get("clinicalNotes"),
                          });
                        },
                      );
                    }}
                  >
                    <fieldset
                      disabled={!mayEditClinical}
                      className="overflow-x-auto"
                    >
                      <table className="w-full min-w-[44rem] border-collapse text-sm">
                        <thead>
                          <tr className="border-b border-[#173f93]/30 text-left">
                            <th className="p-2">
                              {assessmentCopy[language].item}
                            </th>
                            <th className="p-2">
                              {assessmentCopy[language].female}
                            </th>
                            <th className="p-2">
                              {assessmentCopy[language].male}
                            </th>
                            <th className="p-2">
                              {assessmentCopy[language].findings}
                            </th>
                            <th className="p-2">
                              {assessmentCopy[language].guidance}
                            </th>
                          </tr>
                        </thead>
                        <tbody>
                          {basicInvestigationRows.map((row) => {
                            const saved =
                              clinical.assessmentDetails.investigationChecklist.find(
                                (entry) => entry.code === row.code,
                              );
                            return (
                              <tr
                                key={row.code}
                                className="border-b border-[#173f93]/20 align-top"
                              >
                                <th
                                  scope="row"
                                  className="p-2 text-left font-semibold"
                                >
                                  {row.name[language]}
                                </th>
                                <td className="p-2 text-center">
                                  {row.female ? (
                                    <input
                                      aria-label={`${row.name.en}, female`}
                                      name={`investigationChecklist.${row.code}.femaleSelected`}
                                      type="checkbox"
                                      defaultChecked={
                                        saved?.femaleSelected ?? false
                                      }
                                      className="size-5"
                                    />
                                  ) : (
                                    "—"
                                  )}
                                </td>
                                <td className="p-2 text-center">
                                  {row.male ? (
                                    row.code === "BLOOD_GROUP_RH" ? (
                                      <label className="inline-flex items-center gap-2">
                                        <input
                                          aria-label={`${row.name.en}, male`}
                                          name={`investigationChecklist.${row.code}.maleSelected`}
                                          type="checkbox"
                                          defaultChecked={
                                            saved?.maleSelected ?? false
                                          }
                                          className="size-5"
                                        />
                                        <span>
                                          {language === "en"
                                            ? "As relevant"
                                            : "అవసరాన్ని బట్టి"}
                                        </span>
                                      </label>
                                    ) : (
                                      <input
                                        aria-label={`${row.name.en}, male`}
                                        name={`investigationChecklist.${row.code}.maleSelected`}
                                        type="checkbox"
                                        defaultChecked={
                                          saved?.maleSelected ?? false
                                        }
                                        className="size-5"
                                      />
                                    )
                                  ) : (
                                    "—"
                                  )}
                                </td>
                                <td className="p-2">
                                  <input
                                    aria-label={`${row.name.en}, findings or result`}
                                    name={`investigationChecklist.${row.code}.notesResult`}
                                    type="text"
                                    maxLength={2000}
                                    defaultValue={saved?.notesResult ?? ""}
                                    className="min-h-10 w-full rounded-lg border border-[#173f93]/30 bg-white px-2"
                                  />
                                </td>
                                <td className="p-2 text-slate-700">
                                  {row.note[language]}
                                </td>
                              </tr>
                            );
                          })}
                          <tr className="border-b border-[#173f93]/20">
                            <th
                              scope="row"
                              className="p-2 text-left font-semibold"
                            >
                              {assessmentCopy[language].customInvestigation}
                            </th>
                            <td colSpan={4} className="p-2 text-slate-600">
                              {
                                assessmentCopy[language]
                                  .otherInvestigationHelper
                              }
                            </td>
                          </tr>
                        </tbody>
                      </table>
                    </fieldset>
                    <input
                      type="hidden"
                      name="clinicalNotes"
                      value={clinical.assessmentDetails.clinicalNotes ?? ""}
                    />
                    {mayEditClinical && (
                      <Button type="submit">
                        {assessmentCopy[language].saveChecklist}
                      </Button>
                    )}
                  </form>
                </Card>

                <Card className="p-5">
                  <h3 className="text-xl font-bold text-[#173f93]">
                    {assessmentCopy[language].customInvestigation}
                  </h3>
                  <p className="mt-2 text-sm text-slate-700">{text.warning}</p>
                  {mayEditClinical && (
                    <div className="mt-4 space-y-4">
                      <div className="grid items-end gap-4 sm:grid-cols-[minmax(0,1fr)_auto]">
                        <label className="block min-w-0 text-sm font-semibold">
                          {text.testCatalog}
                          <select
                            value={selectedCatalog}
                            onChange={(event) =>
                              setSelectedCatalog(event.target.value)
                            }
                            disabled={catalogue.length === 0}
                            className="mt-1 min-h-11 w-full rounded-lg border border-[#173f93]/30 bg-white px-3 disabled:cursor-not-allowed disabled:bg-slate-100"
                          >
                            <option value="">{text.choose}</option>
                            {catalogue.map((item) => (
                              <option key={item.id} value={item.id}>
                                {item.partnerSex === "FEMALE"
                                  ? language === "en"
                                    ? "Female · "
                                    : "మహిళ · "
                                  : language === "en"
                                    ? "Male · "
                                    : "పురుషుడు · "}
                                {language === "en"
                                  ? item.nameEnglish
                                  : item.nameTelugu}
                              </option>
                            ))}
                          </select>
                        </label>
                        <Button
                          type="button"
                          disabled={!selectedCatalog}
                          className="whitespace-nowrap bg-[#2f8752] text-white hover:bg-[#145b56] disabled:bg-slate-300"
                          onClick={addCatalogueInvestigation}
                        >
                          {text.addTest}
                        </Button>
                      </div>
                      <div className="grid items-end gap-4 sm:grid-cols-[minmax(0,1fr)_minmax(10rem,auto)_auto]">
                        <label className="block min-w-0 text-sm font-semibold">
                          {text.custom}
                          <input
                            ref={customTestInputRef}
                            value={customTestName}
                            onChange={(event) => {
                              const value = event.target.value;
                              setCustomTestName(value);
                              if (value.trim()) setCustomTestError("");
                            }}
                            maxLength={256}
                            aria-invalid={Boolean(customTestError)}
                            aria-describedby={
                              customTestError ? "custom-test-error" : undefined
                            }
                            className="mt-1 min-h-11 w-full rounded-lg border border-[#173f93]/30 bg-white px-3"
                          />
                          {customTestError && (
                            <span
                              id="custom-test-error"
                              role="alert"
                              className="mt-1 block text-sm font-normal text-red-800"
                            >
                              {customTestError}
                            </span>
                          )}
                        </label>
                        <label className="block min-w-0 text-sm font-semibold">
                          {language === "en" ? "Partner" : "భాగస్వామి"}
                          <select
                            value={customTestSex}
                            onChange={(event) =>
                              setCustomTestSex(
                                event.target.value as typeof customTestSex,
                              )
                            }
                            className="mt-1 min-h-11 w-full rounded-lg border border-[#173f93]/30 bg-white px-3"
                          >
                            <option value="FEMALE">
                              {language === "en" ? "Female" : "మహిళ"}
                            </option>
                            <option value="MALE">
                              {language === "en" ? "Male" : "పురుషుడు"}
                            </option>
                          </select>
                        </label>
                        <Button
                          type="button"
                          className="whitespace-nowrap bg-[#2f8752] text-white hover:bg-[#145b56]"
                          onClick={addCustomInvestigation}
                        >
                          {text.addCustom}
                        </Button>
                      </div>
                    </div>
                  )}
                  {mayEditClinical && !loading && catalogue.length === 0 && (
                    <p role="status" className="mt-3 text-sm text-amber-900">
                      {text.catalogueUnavailable}
                    </p>
                  )}
                  {draftInvestigations.length === 0 &&
                    removedRecordIds.length === 0 && (
                    <p className="mt-4 text-sm text-slate-600">
                      {language === "en"
                        ? "No investigation records. Catalogue items are never automatically ordered."
                        : "పరీక్షల రికార్డులు లేవు. కేటలాగ్ అంశాలు స్వయంచాలకంగా ఆర్డర్ కావు."}
                    </p>
                  )}
                  {mayEditClinical &&
                    (draftInvestigations.length > 0 ||
                      removedRecordIds.length > 0) && (
                    <form
                      className="mt-5 space-y-5"
                      onChange={() => markChanged("investigations")}
                      onSubmit={(event) => {
                        const form = event.currentTarget;
                        void saveSection(event, "investigations", () => {
                          const formData = new FormData(form);
                          const records = draftInvestigations.map(
                            (record, index) => {
                              const read = (name: string) =>
                                formData.get(`${index}.${name}`);
                              const result = Object.fromEntries(
                                resultFields.map((field) => [
                                  field.name,
                                  read(`result.${field.name}`),
                                ]),
                              );
                              return investigationRecordSchema.parse({
                                ...record,
                                testName: read("testName"),
                                partnerSex: read("partnerSex"),
                                indicated: read("indicated") === "on",
                                testDate: read("testDate"),
                                indication: read("indication"),
                                status: read("status"),
                                notes: read("notes"),
                                result,
                              });
                            },
                          );
                          return investigationsSchema.parse({
                            records,
                            removedRecordIds,
                          });
                        });
                      }}
                    >
                      {draftInvestigations.map((record, index) => {
                        const item = catalogue.find(
                          (entry) => entry.id === record.catalogueId,
                        );
                        const label = item
                          ? language === "en"
                            ? item.nameEnglish
                            : item.nameTelugu
                          : record.testName;
                        return (
                          <fieldset
                            key={
                              record.id ??
                              record.draftKey ??
                              `${record.catalogueId}-${index}`
                            }
                            className="rounded-xl border border-[#173f93]/20 p-4"
                          >
                            <legend className="px-2 font-semibold text-[#173f93]">
                              {record.partnerSex === "FEMALE"
                                ? language === "en"
                                  ? "Female"
                                  : "మహిళ"
                                : language === "en"
                                  ? "Male"
                                  : "పురుషుడు"}{" "}
                              · {label}
                            </legend>
                            <div className="mb-3 flex justify-end">
                              <Button
                                type="button"
                                className="border border-red-300 text-red-700 hover:bg-red-50"
                                onClick={() => removeInvestigation(index)}
                              >
                                {text.removeSection}
                              </Button>
                            </div>
                            {item?.staffNoteEnglish && (
                              <p className="mb-3 text-sm text-amber-900">
                                {language === "en"
                                  ? item.staffNoteEnglish
                                  : (item.staffNoteTelugu ??
                                    item.staffNoteEnglish)}
                              </p>
                            )}
                            <div className="grid gap-4 sm:grid-cols-2">
                              <Field
                                spec={{
                                  name: "testName",
                                  label: { en: "Test name", te: "పరీక్ష పేరు" },
                                  kind: "text",
                                }}
                                language={language}
                                name={`${index}.testName`}
                                value={record.testName}
                              />
                              <Field
                                spec={{
                                  name: "partnerSex",
                                  label: { en: "Partner", te: "భాగస్వామి" },
                                  kind: "select",
                                  options: [
                                    {
                                      value: "FEMALE",
                                      en: "Female",
                                      te: "మహిళ",
                                    },
                                    {
                                      value: "MALE",
                                      en: "Male",
                                      te: "పురుషుడు",
                                    },
                                  ],
                                }}
                                language={language}
                                name={`${index}.partnerSex`}
                                value={record.partnerSex}
                              />
                              <Field
                                spec={{
                                  name: "testDate",
                                  label: { en: "Test date", te: "పరీక్ష తేదీ" },
                                  kind: "date",
                                }}
                                language={language}
                                name={`${index}.testDate`}
                                value={record.testDate}
                              />
                              <Field
                                spec={{
                                  name: "indication",
                                  label: { en: "Indication", te: "కారణం" },
                                  kind: "textarea",
                                }}
                                language={language}
                                name={`${index}.indication`}
                                value={record.indication}
                              />
                              {record.status === "REVIEWED" ? (
                                <>
                                  <span className="self-center text-sm font-semibold">
                                    {language === "en"
                                      ? "Status: Reviewed by doctor"
                                      : "స్థితి: వైద్యుడు సమీక్షించారు"}
                                  </span>
                                  <input
                                    type="hidden"
                                    name={`${index}.status`}
                                    value="REVIEWED"
                                  />
                                </>
                              ) : (
                                <Field
                                  spec={{
                                    name: "status",
                                    label: { en: "Status", te: "స్థితి" },
                                    kind: "select",
                                    options: investigationStatusOptions,
                                  }}
                                  language={language}
                                  name={`${index}.status`}
                                  value={record.status}
                                />
                              )}
                              <label className="flex min-h-11 items-center gap-3 text-sm font-semibold">
                                <input
                                  name={`${index}.indicated`}
                                  type="checkbox"
                                  defaultChecked={record.indicated}
                                  className="size-5"
                                />
                                {language === "en"
                                  ? "Indicated by staff"
                                  : "సిబ్బంది సూచించారు"}
                              </label>
                              <Field
                                spec={{
                                  name: "notes",
                                  label: { en: "Notes", te: "గమనికలు" },
                                  kind: "textarea",
                                }}
                                language={language}
                                name={`${index}.notes`}
                                value={record.notes}
                              />
                              {resultFields.map((field) => (
                                <Field
                                  key={field.name}
                                  spec={field}
                                  language={language}
                                  name={`${index}.result.${field.name}`}
                                  value={
                                    record.result[
                                      field.name as keyof typeof record.result
                                    ]
                                  }
                                />
                              ))}
                            </div>
                          </fieldset>
                        );
                      })}
                      <p className="text-sm text-slate-600">
                        {text.uploadPoint}
                      </p>
                      <Button type="submit">{text.save}</Button>
                    </form>
                  )}
                  {principal?.role === "DOCTOR" &&
                    draftInvestigations.map((record) => (
                      <div
                        key={record.id}
                        className="mt-4 rounded-xl border border-[#173f93]/20 p-4"
                      >
                        <h3 className="font-semibold">
                          {catalogue.find(
                            (item) => item.id === record.catalogueId,
                          )?.[
                            language === "en" ? "nameEnglish" : "nameTelugu"
                          ] ?? record.testName}{" "}
                          · {investigationStatusLabel(record.status, language)}
                        </h3>
                        <p className="mt-2 text-sm">
                          {record.result.result ?? text.noResult}
                        </p>
                        <form
                          className="mt-3 grid gap-3 sm:grid-cols-2"
                          onChange={() => markChanged("investigationReview")}
                          onSubmit={(event) => {
                            event.preventDefault();
                            const form = event.currentTarget;
                            const note = String(
                              new FormData(form).get("doctorReview") ?? "",
                            );
                            void reviewInvestigation(
                              record.id ?? "",
                              note,
                              form,
                            );
                          }}
                        >
                          <label className="text-sm font-semibold sm:col-span-2">
                            {language === "en" ? "Doctor review" : "వైద్యుడి సమీక్ష"}
                            <textarea
                              name="doctorReview"
                              required
                              minLength={1}
                              maxLength={2000}
                              defaultValue={record.doctorReview ?? ""}
                              rows={2}
                              className="mt-1 min-h-20 w-full rounded-lg border border-[#173f93]/30 p-3"
                            />
                          </label>
                          <Button type="submit">
                            {doctorWorkflowCopy[language].markReviewed}
                          </Button>
                        </form>
                      </div>
                    ))}
                </Card>

                <Card className="p-5">
                  <h3 className="text-xl font-bold text-[#173f93]">
                    {assessmentCopy[language].clinicalNotes}
                  </h3>
                  <form
                    className="mt-4 space-y-4"
                    onChange={() => markChanged("clinicalAssessmentDetails")}
                    onSubmit={(event) => {
                      const form = event.currentTarget;
                      void saveSection(
                        event,
                        "clinicalAssessmentDetails",
                        () => {
                          const data = new FormData(form);
                          const selected = (name: string) => {
                            const value = data.get(name);
                            return value === "true";
                          };
                          return clinicalAssessmentDetailsSchema.parse({
                            investigationChecklist: basicInvestigationRows.map(
                              (row) => ({
                                code: row.code,
                                femaleSelected: selected(
                                  `investigationChecklist.${row.code}.femaleSelected`,
                                ),
                                maleSelected: selected(
                                  `investigationChecklist.${row.code}.maleSelected`,
                                ),
                                notesResult: data.get(
                                  `investigationChecklist.${row.code}.notesResult`,
                                ),
                              }),
                            ),
                            clinicalNotes: data.get("clinicalNotes"),
                          });
                        },
                      );
                    }}
                  >
                    {clinical.assessmentDetails.investigationChecklist.map(
                      (row) => (
                        <div key={row.code}>
                          <input
                            type="hidden"
                            name={`investigationChecklist.${row.code}.femaleSelected`}
                            value={String(row.femaleSelected)}
                          />
                          <input
                            type="hidden"
                            name={`investigationChecklist.${row.code}.maleSelected`}
                            value={String(row.maleSelected)}
                          />
                          <input
                            type="hidden"
                            name={`investigationChecklist.${row.code}.notesResult`}
                            value={row.notesResult ?? ""}
                          />
                        </div>
                      ),
                    )}
                    <fieldset disabled={!mayEditClinical}>
                      <Field
                        spec={{
                          name: "clinicalNotes",
                          label: {
                            en: assessmentCopy.en.clinicalNotes,
                            te: assessmentCopy.te.clinicalNotes,
                          },
                          kind: "textarea",
                        }}
                        language={language}
                        value={clinical.assessmentDetails.clinicalNotes}
                      />
                    </fieldset>
                    <div className="space-y-2 rounded-lg bg-slate-50 p-4 text-sm text-slate-700">
                      <h4 className="font-semibold">
                        {assessmentCopy[language].guidance}
                      </h4>
                      <ul className="list-disc space-y-1 pl-5">
                        {(language === "en"
                          ? [
                              "Ovulation can often be assessed through menstrual history. Mid-luteal serum progesterone may be used when confirmation is needed.",
                              "Semen analysis is a first-line investigation and should be performed in an appropriate laboratory using current WHO standards.",
                              "Pelvic ultrasound assesses uterine and ovarian anatomy but does not establish tubal patency.",
                              "Tubal patency testing (HSG or another appropriate method) is arranged when indicated.",
                              "AMH and ovarian reserve tests should not be used alone to predict natural conception or diagnose infertility.",
                            ]
                          : [
                              "నెలసరి చరిత్ర ద్వారా అండోత్సర్గాన్ని తరచుగా అంచనా వేయవచ్చు. నిర్ధారణ అవసరమైతే మధ్య-ల్యూటియల్ సీరమ్ ప్రొజెస్టెరోన్ ఉపయోగించవచ్చు.",
                              "వీర్య విశ్లేషణ మొదటి దశ పరీక్ష; ప్రస్తుత WHO ప్రమాణాలతో తగిన ప్రయోగశాలలో చేయాలి.",
                              "పెల్విక్ అల్ట్రాసౌండ్ గర్భాశయం, అండాశయ నిర్మాణాన్ని అంచనా వేస్తుంది; కానీ ట్యూబ్ తెరుచుకుని ఉందో నిర్ధారించదు.",
                              "అవసరమైనప్పుడు ట్యూబ్ పేటెన్సీ పరీక్ష (HSG లేదా తగిన ఇతర పద్ధతి) చేయాలి.",
                              "సహజ గర్భధారణను అంచనా వేయడానికి లేదా వంధ్యత్వాన్ని నిర్ధారించడానికి AMH, అండాశయ నిల్వ పరీక్షలను మాత్రమే ఉపయోగించకూడదు.",
                            ]
                        ).map((item) => (
                          <li key={item}>{item}</li>
                        ))}
                      </ul>
                    </div>
                    {mayEditClinical && (
                      <Button type="submit">
                        {assessmentCopy[language].saveNotes}
                      </Button>
                    )}
                  </form>
                </Card>

                <Card className="p-5">
                  <h3 className="text-xl font-bold text-[#173f93]">
                    {assessmentCopy[language].preliminary}
                  </h3>
                  <form
                    className="mt-4 space-y-4"
                    onChange={() => markChanged("preliminaryAssessment")}
                    onSubmit={(event) => {
                      const form = event.currentTarget;
                      void saveSection(event, "preliminaryAssessment", () => {
                        const data = new FormData(form);
                        return preliminaryClinicalAssessmentSchema.parse({
                          ...Object.fromEntries(data.entries()),
                          findingsByCause: Object.fromEntries(
                            assessmentFields.map((field) => [
                              field.name,
                              data.get(`findingsByCause.${field.name}`),
                            ]),
                          ),
                        });
                      });
                    }}
                  >
                    <fieldset
                      disabled={!mayEditPreliminaryAssessment}
                      className="overflow-x-auto"
                    >
                      <table className="w-full min-w-[46rem] border-collapse text-sm">
                        <thead>
                          <tr className="border-b border-[#173f93]/30 text-left">
                            <th className="p-2">
                              {assessmentCopy[language].possibleCause}
                            </th>
                            <th className="p-2">
                              {assessmentCopy[language].status}
                            </th>
                            <th className="p-2">
                              {assessmentCopy[language].findings}
                            </th>
                          </tr>
                        </thead>
                        <tbody>
                          {assessmentFields.map((field) => {
                            const cause =
                              field.name as keyof PreliminaryClinicalAssessment["findingsByCause"];
                            return (
                              <tr
                                key={field.name}
                                className="border-b border-[#173f93]/20 align-top"
                              >
                                <th
                                  scope="row"
                                  className="p-2 text-left font-semibold"
                                >
                                  {field.label[language]}
                                </th>
                                <td className="p-2">
                                  {textInput(
                                    field,
                                    language,
                                    field.name,
                                    clinical.preliminaryAssessment[cause],
                                  )}
                                </td>
                                <td className="p-2">
                                  <textarea
                                    name={`findingsByCause.${field.name}`}
                                    defaultValue={
                                      clinical.preliminaryAssessment
                                        .findingsByCause[cause] ?? ""
                                    }
                                    rows={2}
                                    maxLength={1000}
                                    aria-label={`${field.label[language]} — ${assessmentCopy[language].findings}`}
                                    className="min-h-16 w-full rounded-lg border border-[#173f93]/30 bg-white px-3 py-2"
                                  />
                                </td>
                              </tr>
                            );
                          })}
                        </tbody>
                      </table>
                    </fieldset>
                    <fieldset disabled={!mayEditPreliminaryAssessment}>
                      <Field
                        spec={{
                          name: "findings",
                          label: {
                            en: "Overall findings",
                            te: "మొత్తం వైద్య వివరాలు",
                          },
                          kind: "textarea",
                        }}
                        language={language}
                        value={clinical.preliminaryAssessment.findings}
                      />
                    </fieldset>
                    {mayEditPreliminaryAssessment && (
                      <Button type="submit">{text.save}</Button>
                    )}
                  </form>
                </Card>

                {mayEditDecisions && (
                  <>
                    <h2 className="border-b-2 border-[#2f8752] pb-2 text-2xl font-bold text-[#173f93]">
                      {doctorWorkflowCopy[language].stage3}
                    </h2>

                    <Card className="p-5">
                      <h3 className="text-xl font-bold text-[#173f93]">
                        {doctorWorkflowCopy[language].observations}
                      </h3>
                      <form className="mt-4 space-y-4" onSubmit={saveDoctorReview}>
                        <label className="block text-sm font-semibold">
                          {doctorWorkflowCopy[language].action}
                          <select
                            name="action"
                            value={doctorReviewAction}
                            onChange={(event) => setDoctorReviewAction(event.target.value as typeof doctorReviewAction)}
                            className="mt-1 min-h-11 w-full rounded-lg border border-[#173f93]/30 bg-white px-3"
                          >
                            {doctorReviewActions.map((action) => (
                              <option key={action.value} value={action.value}>
                                {action[language]}
                              </option>
                            ))}
                          </select>
                        </label>
                        <label className="block text-sm font-semibold">
                          {doctorWorkflowCopy[language].note}
                          <textarea name="note" required minLength={1} maxLength={2000} rows={3} className="mt-1 min-h-24 w-full rounded-lg border border-[#173f93]/30 bg-white p-3" />
                        </label>
                        <Button type="submit" className="bg-[#2f8752] text-white">
                          {doctorReviewAction === "REQUEST_MORE_INFORMATION"
                            ? doctorWorkflowCopy[language].requestInformation
                            : doctorWorkflowCopy[language].saveNote}
                        </Button>
                      </form>
                      {clinical.versions.filter((version) => version.section === "doctorReview").length > 0 && (
                        <ol className="mt-5 space-y-2">
                          {clinical.versions
                            .filter((version) => version.section === "doctorReview")
                            .map((version) => {
                              const snapshot = version.snapshot as { action?: string; note?: string };
                              return (
                                <li key={version.id} className="rounded-lg bg-slate-50 p-3 text-sm">
                                  <p className="font-semibold">{version.changedBy?.displayName ?? version.changedByUserId} · {new Date(version.changedAt).toLocaleString(language === "en" ? "en" : "te-IN")}</p>
                                  <p className="mt-1">{snapshot.note}</p>
                                </li>
                              );
                            })}
                        </ol>
                      )}
                    </Card>

                    <Card className="p-5">
                      <h3 className="text-xl font-bold text-[#173f93]">
                        {doctorWorkflowCopy[language].classification}
                      </h3>
                      <form
                        className="mt-4 space-y-4"
                        onChange={() => markChanged("clinicalClassification")}
                        onSubmit={(event) => {
                          const form = event.currentTarget;
                          void saveSection(event, "clinicalClassification", () => {
                            const selected = new FormData(form)
                              .getAll("classifications")
                              .map(String);
                            return clinicalClassificationSchema.parse({
                              classification: selected[0] ?? null,
                              classifications: selected,
                            });
                          });
                        }}
                      >
                        <fieldset className="grid gap-3 sm:grid-cols-2">
                          {classificationOptions.map((option) => (
                            <label key={option.value} className="flex min-h-11 items-start gap-3 rounded-lg border border-[#173f93]/20 p-3 text-sm">
                              <input
                                type="checkbox"
                                name="classifications"
                                value={option.value}
                                defaultChecked={clinical.classification?.classifications.includes(option.value) ?? false}
                                className="mt-1 size-4"
                              />
                              {option[language]}
                            </label>
                          ))}
                        </fieldset>
                        <Button type="submit" className="bg-[#2f8752] text-white">
                          {text.save}
                        </Button>
                      </form>
                    </Card>

                    <Card className="p-5">
                      <h3 className="text-xl font-bold text-[#173f93]">
                        {doctorWorkflowCopy[language].management}
                      </h3>
                      <form
                        className="mt-4 space-y-4"
                        onChange={() => markChanged("managementPlan")}
                        onSubmit={(event) => {
                          const form = event.currentTarget;
                          void saveSection(event, "managementPlan", () => {
                            const values = new FormData(form);
                            return managementPlanSchema.parse({
                              items: managementPlanOptions.map((option) => {
                                const existing = clinical.managementPlan.find(
                                  (item) => item.code === option.code,
                                );
                                return {
                                  code: option.code,
                                  status:
                                    values.get(`${option.code}.status`) ??
                                    existing?.status ??
                                    "PENDING",
                                  notes:
                                    values.get(`${option.code}.notes`) ??
                                    existing?.notes ??
                                    "",
                                  followUpDate:
                                    values.get(`${option.code}.followUpDate`) ??
                                    existing?.followUpDate ??
                                    "",
                                  treatmentRequiredDecision:
                                    values.get(`${option.code}.treatmentRequiredDecision`) ??
                                    existing?.treatmentRequiredDecision ??
                                    "NOT_ASKED",
                                };
                              }),
                            });
                          });
                        }}
                      >
                        <div className="space-y-3">
                          {managementPlanOptions.map((option) => {
                            const item = clinical.managementPlan.find(
                              (candidate) => candidate.code === option.code,
                            );
                            return (
                              <fieldset key={option.code} className="grid gap-3 rounded-lg border border-[#173f93]/20 p-4 sm:grid-cols-2">
                                <legend className="px-2 text-sm font-semibold text-[#173f93]">{option[language]}</legend>
                                <label className="block text-sm font-semibold">
                                  {doctorWorkflowCopy[language].status}
                                  <select name={`${option.code}.status`} defaultValue={item?.status ?? "PENDING"} className="mt-1 min-h-11 w-full rounded-lg border border-[#173f93]/30 bg-white px-3">
                                    {planStatusOptions.map((status) => <option key={status.value} value={status.value}>{status[language]}</option>)}
                                  </select>
                                </label>
                                <label className="block text-sm font-semibold">
                                  {doctorWorkflowCopy[language].treatmentRequiredDecision}
                                  <select name={`${option.code}.treatmentRequiredDecision`} defaultValue={item?.treatmentRequiredDecision ?? "NOT_ASKED"} className="mt-1 min-h-11 w-full rounded-lg border border-[#173f93]/30 bg-white px-3">
                                    {answerOptions.map((answer) => <option key={answer.value} value={answer.value}>{answer[language]}</option>)}
                                  </select>
                                </label>
                                <label className="block text-sm font-semibold sm:col-span-2">
                                  {doctorWorkflowCopy[language].planNotes}
                                  <textarea name={`${option.code}.notes`} defaultValue={item?.notes ?? ""} maxLength={2000} rows={2} className="mt-1 min-h-20 w-full rounded-lg border border-[#173f93]/30 bg-white p-3" />
                                </label>
                                {option.code === "FOLLOW_UP_DATE_ASSIGNED" && (
                                  <label className="block text-sm font-semibold">
                                    {doctorWorkflowCopy[language].followUpDate}
                                    <input name={`${option.code}.followUpDate`} type="date" defaultValue={item?.followUpDate ?? ""} className="mt-1 min-h-11 w-full rounded-lg border border-[#173f93]/30 bg-white px-3" />
                                  </label>
                                )}
                              </fieldset>
                            );
                          })}
                        </div>
                        <Button type="submit" className="bg-[#2f8752] text-white">{doctorWorkflowCopy[language].saveDraft}</Button>
                      </form>
                    </Card>

                    <Card className="p-5">
                      <h3 className="text-xl font-bold text-[#173f93]">
                        {doctorWorkflowCopy[language].summary}
                      </h3>
                      {clinical.caseSummary.signedAt && (
                        <p role="status" className="mt-3 rounded-lg bg-[#fff8e8] p-3 text-sm text-[#2f8752]">
                          {doctorWorkflowCopy[language].signedLabel}: {clinical.caseSummary.medicalOfficerName ?? doctorWorkflowCopy[language].notRecorded} · {new Date(clinical.caseSummary.signedAt).toLocaleString(language === "en" ? "en" : "te-IN")}
                        </p>
                      )}
                      {clinical.caseSummary.signedAt && clinical.versions.some((version) => version.section === "caseSummary" && !version.signedLocked) && (
                        <p className="mt-3 rounded-lg border border-amber-300 bg-amber-50 p-3 text-sm text-amber-900">{doctorWorkflowCopy[language].summaryAddendumDraft}</p>
                      )}
                      <form
                        className="mt-4 space-y-4"
                        onChange={() => markChanged("caseSummary")}
                        onSubmit={(event) => {
                          const form = event.currentTarget;
                          void saveSection(event, "caseSummary", () =>
                            caseSummarySchema.parse(
                              Object.fromEntries(new FormData(form).entries()),
                            ),
                          );
                        }}
                      >
                        <Field
                          spec={{ name: "provisionalDiagnosis", label: { en: doctorWorkflowCopy.en.provisionalDiagnosis, te: doctorWorkflowCopy.te.provisionalDiagnosis }, kind: "textarea" }}
                          language={language}
                          value={clinical.caseSummary.provisionalDiagnosis}
                        />
                        <Field
                          spec={{ name: "identifiedRiskFactors", label: { en: doctorWorkflowCopy.en.riskFactors, te: doctorWorkflowCopy.te.riskFactors }, kind: "textarea" }}
                          language={language}
                          value={clinical.caseSummary.identifiedRiskFactors}
                        />
                        <Field
                          spec={{ name: "managementAdvised", label: { en: doctorWorkflowCopy.en.managementAdvised, te: doctorWorkflowCopy.te.managementAdvised }, kind: "textarea" }}
                          language={language}
                          value={clinical.caseSummary.managementAdvised}
                        />
                        <Field
                          spec={{ name: "referralRecommendation", label: { en: doctorWorkflowCopy.en.referralRecommendation, te: doctorWorkflowCopy.te.referralRecommendation }, kind: "textarea" }}
                          language={language}
                          value={clinical.caseSummary.referralRecommendation}
                        />
                        <div className="grid gap-4 sm:grid-cols-2">
                          <Field
                            spec={{ name: "referralPriority", label: { en: doctorWorkflowCopy.en.referralPriority, te: doctorWorkflowCopy.te.referralPriority }, kind: "select", options: [{ value: "", en: doctorWorkflowCopy.en.notRecorded, te: doctorWorkflowCopy.te.notRecorded }, ...referralPriorityOptions] }}
                            language={language}
                            value={clinical.caseSummary.referralPriority}
                          />
                          <Field
                            spec={{ name: "treatmentRequiredDecision", label: { en: doctorWorkflowCopy.en.treatmentRequiredDecision, te: doctorWorkflowCopy.te.treatmentRequiredDecision }, kind: "select", options: answerOptions }}
                            language={language}
                            value={clinical.caseSummary.treatmentRequiredDecision}
                          />
                          <Field
                            spec={{ name: "nextFollowUpDate", label: { en: doctorWorkflowCopy.en.nextFollowUpDate, te: doctorWorkflowCopy.te.nextFollowUpDate }, kind: "date" }}
                            language={language}
                            value={clinical.caseSummary.nextFollowUpDate}
                          />
                        </div>
                        <div className="flex flex-wrap gap-3">
                          <Button type="submit" className="bg-[#2f8752] text-white">{doctorWorkflowCopy[language].saveDraft}</Button>
                          <Button type="button" onClick={(event) => {
                            const form = event.currentTarget.form;
                            if (form) void signOffSummary(form);
                          }} className="border border-[#2f8752] text-[#2f8752]">{doctorWorkflowCopy[language].signOff}</Button>
                        </div>
                      </form>
                    </Card>

                    <Card className="p-5">
                      <h3 className="text-xl font-bold text-[#173f93]">{doctorWorkflowCopy[language].historyTitle}</h3>
                      {clinical.versions.length === 0 ? (
                        <p className="mt-3 text-sm text-slate-600">{doctorWorkflowCopy[language].noSignedVersions}</p>
                      ) : (
                        <ol className="mt-4 space-y-3">
                          {clinical.versions.map((version) => {
                            const summarySnapshot = version.section === "caseSummary" && version.signedLocked
                              ? version.snapshot as Partial<CaseSummaryDraft> & { medicalOfficerName?: string; signedAt?: string }
                              : null;
                            return (
                              <li key={version.id} className="rounded-lg border border-[#173f93]/20 p-4 text-sm">
                                <p className="font-semibold text-[#173f93]">
                                  {version.section.replaceAll(/([A-Z])/g, " $1")} · {doctorWorkflowCopy[language].version} {version.versionNumber}
                                </p>
                                <p className="mt-1 text-slate-600">
                                  {version.changedBy?.displayName ?? version.changedByUserId} ({version.changedBy?.role ?? doctorWorkflowCopy[language].notRecorded}) · {new Date(version.changedAt).toLocaleString(language === "en" ? "en" : "te-IN")}
                                  {version.signedLocked ? ` · ${doctorWorkflowCopy[language].signedLabel}` : ""}
                                </p>
                                {version.changeSummary && <p className="mt-1 text-slate-600">{version.changeSummary}</p>}
                                {summarySnapshot && (
                                  <div className="mt-3 space-y-1 border-t border-slate-100 pt-3">
                                    {summarySnapshot.provisionalDiagnosis && <p>{doctorWorkflowCopy[language].provisionalDiagnosis}: {summarySnapshot.provisionalDiagnosis}</p>}
                                    {summarySnapshot.identifiedRiskFactors && <p>{doctorWorkflowCopy[language].riskFactors}: {summarySnapshot.identifiedRiskFactors}</p>}
                                    {summarySnapshot.managementAdvised && <p>{doctorWorkflowCopy[language].managementAdvised}: {summarySnapshot.managementAdvised}</p>}
                                    {summarySnapshot.referralRecommendation && <p>{doctorWorkflowCopy[language].referralRecommendation}: {summarySnapshot.referralRecommendation}</p>}
                                    <p>{doctorWorkflowCopy[language].signedBy}: {summarySnapshot.medicalOfficerName ?? doctorWorkflowCopy[language].notRecorded}</p>
                                  </div>
                                )}
                              </li>
                            );
                          })}
                        </ol>
                      )}
                    </Card>
                  </>
                )}

              </>
            )}
          </div>
        );
      }}
    </ManagementLayout>
  );
}

export default function ClinicalCasePage() {
  return (
    <Suspense fallback={<div aria-hidden="true" className="min-h-32" />}>
      <ClinicalCaseContent />
    </Suspense>
  );
}
