"use client";

import { Suspense, useCallback, useEffect, useRef, useState } from "react";
import { useParams } from "next/navigation";
import Link from "next/link";
import { Button, Card } from "@/components/ui";
import { ManagementLayout, type WorkspacePrincipal } from "@/components/ManagementLayout";
import { useLanguage } from "@/components/LanguageProvider";
import { apiRequest } from "@/lib/api-client";
import {
  caseSheetClinicalSaveSchema,
  caseSummarySchema,
  clinicalClassificationSchema,
  clinicalExaminationPartnerSchema,
  clinicalExaminationSchema,
  doctorReviewSchema,
  investigationRecordSchema,
  investigationsSchema,
  investigationReviewSchema,
  managementPlanSchema,
  preliminaryClinicalAssessmentSchema,
  type CaseSheetClinicalSection,
  type ClinicalExaminationPartner,
  type InvestigationRecord,
  type ManagementPlan,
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

type VersionItem = {
  id: string;
  section: string;
  versionNumber: number;
  changedByUserId: string;
  changedAt: string;
  changeSummary: string | null;
  signedLocked: boolean;
  snapshot: unknown;
};

type ClinicalInvestigationDraft = InvestigationRecord & {
  id: string | null;
  doctorReview: string | null;
  result: InvestigationRecord["result"] & {
    id: string;
    reviewedByUserId: string | null;
    reviewedAt: string | null;
  };
  catalogue: { staffNoteEnglish: string | null; staffNoteTelugu: string | null } | null;
};

type ClinicalResponse = {
  coupleId: string;
  examinations: Array<ClinicalExaminationPartner & { id: string; bmi: number | null }>;
  investigations: Array<ClinicalInvestigationDraft & { id: string }>;
  preliminaryAssessment: Record<string, unknown> | null;
  classification: { classification: string | null } | null;
  managementPlan: ManagementPlan["items"];
  caseSummary: Record<string, unknown> | null;
  sectionVersions: Record<string, number>;
  versions: VersionItem[];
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
const statusOptions = [
  { value: "PENDING", en: "Pending", te: "పెండింగ్" },
  { value: "COMPLETED", en: "Completed", te: "పూర్తయింది" },
  { value: "NOT_APPLICABLE", en: "Not applicable", te: "వర్తించదు" },
];
const investigationStatusOptions = [
  { value: "ADVISED", en: "Advised", te: "సూచించారు" },
  { value: "SAMPLE_GIVEN", en: "Sample given", te: "నమూనా ఇచ్చారు" },
  { value: "RESULT_RECEIVED", en: "Result received", te: "ఫలితం అందింది" },
  { value: "NOT_DONE", en: "Not done", te: "చేయలేదు" },
];
const priorityOptions = [
  { value: "", en: "Choose priority", te: "ప్రాధాన్యత ఎంచుకోండి" },
  { value: "GREEN", en: "GREEN — routine", te: "GREEN — సాధారణం" },
  { value: "AMBER", en: "AMBER — priority", te: "AMBER — ప్రాధాన్యత" },
  { value: "RED", en: "RED — urgent", te: "RED — అత్యవసరం" },
];
const treatmentOptions = answerOptions;

const examinationFemaleFields: FieldSpec[] = [
  { name: "heightCm", label: { en: "Height (cm)", te: "ఎత్తు (సెం.మీ.)" }, kind: "number" },
  { name: "weightKg", label: { en: "Weight (kg)", te: "బరువు (కి.గ్రా.)" }, kind: "number" },
  { name: "waistCircumferenceCm", label: { en: "Waist circumference (cm)", te: "నడుము చుట్టుకొలత (సెం.మీ.)" }, kind: "number" },
  { name: "bloodPressure", label: { en: "Blood pressure", te: "రక్తపోటు" }, kind: "text" },
  { name: "pulseBpm", label: { en: "Pulse (beats/minute)", te: "నాడి (నిమిషానికి)" }, kind: "number" },
  { name: "pallor", label: { en: "Pallor", te: "పాండురోగం" }, kind: "select", options: answerOptions },
  { name: "thyroidEnlargement", label: { en: "Thyroid enlargement", te: "థైరాయిడ్ విస్తరణ" }, kind: "select", options: answerOptions },
  { name: "signsOfAndrogenExcess", label: { en: "Signs of androgen excess", te: "ఆండ్రోజెన్ అధిక లక్షణాలు" }, kind: "select", options: answerOptions },
  { name: "otherSignificantFindings", label: { en: "Other significant findings", te: "ఇతర ముఖ్యమైన వివరాలు" }, kind: "textarea" },
];

const examinationMaleFields: FieldSpec[] = [
  ...examinationFemaleFields.filter((field) => field.name !== "signsOfAndrogenExcess"),
  { name: "secondarySexualCharacteristics", label: { en: "Secondary sexual characteristics", te: "ద్వితీయ లైంగిక లక్షణాలు" }, kind: "textarea" },
  { name: "testicularSize", label: { en: "Testicular size", te: "వృషణ పరిమాణం" }, kind: "text" },
  { name: "testicularConsistency", label: { en: "Testicular consistency", te: "వృషణ స్థిరత్వం" }, kind: "text" },
  { name: "testicularPosition", label: { en: "Testicular position", te: "వృషణ స్థానం" }, kind: "text" },
  { name: "varicocele", label: { en: "Varicocele", te: "వెరికోసీల్" }, kind: "select", options: answerOptions },
  { name: "epididymis", label: { en: "Epididymis", te: "ఎపిడిడైమిస్" }, kind: "textarea" },
  { name: "bothVasaDeferentiaPresent", label: { en: "Both vasa deferentia present", te: "రెండు వాస్ డిఫెరెన్షియా ఉన్నాయి" }, kind: "select", options: answerOptions },
  { name: "otherGenitalFindings", label: { en: "Other genital findings", te: "ఇతర జననేంద్రియ వివరాలు" }, kind: "textarea" },
];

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
  ["", "Not selected", "ఎంచుకోలేదు"],
  ["PRIMARY", "Primary", "ప్రాథమిక"],
  ["SECONDARY", "Secondary", "ద్వితీయ"],
  ["FEMALE_FACTOR", "Female factor", "మహిళ అంశం"],
  ["MALE_FACTOR", "Male factor", "పురుష అంశం"],
  ["COMBINED", "Combined male and female factors", "పురుష, మహిళ సంయుక్త అంశాలు"],
  ["UNEXPLAINED", "Unexplained", "కారణం తెలియనిది"],
  ["RECURRENT_PREGNANCY_LOSS", "Recurrent pregnancy loss", "పునరావృత గర్భ నష్టం"],
  ["INFERTILITY_WITH_SEXUAL_DYSFUNCTION", "Infertility with sexual dysfunction", "లైంగిక సమస్యతో సంతానలేమి"],
].map(([value, en, te]) => ({ value, en, te }));

const managementCodes = [
  ["COUPLE_COUNSELLING", "Couple counselling", "దంపతుల కౌన్సెలింగ్"],
  ["FERTILE_WINDOW_EDUCATION", "Fertile-window education", "సారవంతమైన సమయంపై అవగాహన"],
  ["NUTRITION_WEIGHT_MANAGEMENT", "Nutrition and weight management", "ఆహారం, బరువు నిర్వహణ"],
  ["TOBACCO_ALCOHOL_CESSATION", "Tobacco and alcohol cessation", "పొగాకు, మద్యం మానివేత"],
  ["DIABETES_THYROID_MANAGEMENT", "Diabetes/thyroid management if indicated", "అవసరమైతే మధుమేహం/థైరాయిడ్ నిర్వహణ"],
  ["MEDICATION_REVIEW", "Medication review", "మందుల సమీక్ష"],
  ["FOLIC_ACID_COUNSELLING", "Folic acid counselling", "ఫోలిక్ యాసిడ్ కౌన్సెలింగ్"],
  ["BASIC_INVESTIGATIONS", "Basic investigations", "ప్రాథమిక పరీక్షలు"],
  ["MALE_PARTNER_EVALUATED", "Male partner evaluated", "పురుష భాగస్వామి మూల్యాంకనం"],
  ["SPECIALIST_REFERRAL", "Specialist referral initiated", "నిపుణుల రిఫరల్ ప్రారంభం"],
  ["FOLLOW_UP_DATE_ASSIGNED", "Follow-up date assigned", "తదుపరి సందర్శన తేదీ"],
] as const;

const summaryFields: FieldSpec[] = [
  { name: "provisionalDiagnosis", label: { en: "Provisional diagnosis", te: "తాత్కాలిక నిర్ధారణ" }, kind: "textarea" },
  { name: "identifiedRiskFactors", label: { en: "Identified risk factors", te: "గుర్తించిన ప్రమాద కారకాలు" }, kind: "textarea" },
  { name: "managementAdvised", label: { en: "Management advised", te: "సూచించిన నిర్వహణ" }, kind: "textarea" },
  { name: "referralRecommendation", label: { en: "Referral recommendation", te: "రిఫరల్ సిఫార్సు" }, kind: "textarea" },
  { name: "referralPriority", label: { en: "Staff-selected referral priority", te: "సిబ్బంది ఎంచుకున్న రిఫరల్ ప్రాధాన్యత" }, kind: "select", options: priorityOptions },
  { name: "treatmentRequiredDecision", label: { en: "Treatment required decision", te: "చికిత్స అవసర నిర్ణయం" }, kind: "select", options: treatmentOptions },
  { name: "nextFollowUpDate", label: { en: "Next follow-up date", te: "తదుపరి సందర్శన తేదీ" }, kind: "date" },
];

const resultFields: FieldSpec[] = [
  { name: "result", label: { en: "Result", te: "ఫలితం" }, kind: "textarea" },
  { name: "units", label: { en: "Units", te: "యూనిట్లు" }, kind: "text" },
  { name: "referenceInformation", label: { en: "Laboratory reference information", te: "ల్యాబ్ సూచన సమాచారం" }, kind: "text" },
  { name: "volumeMl", label: { en: "Volume (mL)", te: "పరిమాణం (mL)" }, kind: "number" },
  { name: "ph", label: { en: "pH", te: "pH" }, kind: "number" },
  { name: "spermConcentrationMillionPerMl", label: { en: "Sperm concentration (million/mL)", te: "వీర్య కణ సాంద్రత (మిలియన్/mL)" }, kind: "number" },
  { name: "totalSpermMillion", label: { en: "Total sperm number (million)", te: "మొత్తం వీర్య కణాల సంఖ్య (మిలియన్)" }, kind: "number" },
  { name: "motilityPercent", label: { en: "Motility (%)", te: "చలనశీలత (%)" }, kind: "number" },
  { name: "morphologyPercent", label: { en: "Morphology (%)", te: "రూపం (%)" }, kind: "number" },
  { name: "vitalityPercent", label: { en: "Vitality (%)", te: "జీవశక్తి (%)" }, kind: "number" },
  { name: "laboratoryName", label: { en: "Laboratory name", te: "ప్రయోగశాల పేరు" }, kind: "text" },
  { name: "laboratoryDetails", label: { en: "Laboratory details", te: "ప్రయోగశాల వివరాలు" }, kind: "textarea" },
];

function textInput(
  spec: FieldSpec,
  language: "en" | "te",
  name: string,
  value: unknown,
) {
  const base = "mt-1 min-h-11 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm";
  if (spec.kind === "select") {
    return (
      <select name={name} defaultValue={String(value ?? "")} className={base}>
        {spec.options?.map((option) => (
          <option key={option.value} value={option.value}>
            {option[language]}
          </option>
        ))}
      </select>
    );
  }
  if (spec.kind === "textarea") {
    return <textarea name={name} defaultValue={String(value ?? "")} rows={2} maxLength={4000} className={`${base} min-h-20`} />;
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
    <label className="block text-sm font-semibold text-[#263746]">
      {spec.label[language]}
      {textInput(spec, language, name, value)}
    </label>
  );
}

const clinicalSectionLabels: Record<
  string,
  { en: string; te: string }
> = {
  clinicalExamination: { en: "Examination", te: "పరీక్ష" },
  investigations: { en: "Investigations", te: "పరీక్షలు" },
  preliminaryAssessment: { en: "Preliminary assessment", te: "ప్రాథమిక మూల్యాంకనం" },
  clinicalClassification: { en: "Clinical classification", te: "వైద్య వర్గీకరణ" },
  managementPlan: { en: "Management plan", te: "నిర్వహణ ప్రణాళిక" },
  caseSummary: { en: "Case summary", te: "కేసు సారాంశం" },
  investigationReview: { en: "Investigation review", te: "పరీక్ష సమీక్ష" },
  doctorReview: { en: "Doctor review", te: "వైద్యుడి సమీక్ష" },
};

function clinicalSectionLabel(section: string, language: "en" | "te") {
  return clinicalSectionLabels[section]?.[language] ?? section;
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

function clinicalChangeSummary(summary: string | null, language: "en" | "te") {
  if (!summary || language === "en") return summary ?? "";
  const translations: Record<string, string> = {
    "Clinical draft saved": "వైద్య ముసాయిదా సేవ్ అయింది",
    "Investigation reviewed": "పరీక్షను సమీక్షించారు",
    "More information requested": "మరింత సమాచారం కోరారు",
    "Doctor review note": "వైద్యుడి సమీక్ష గమనిక",
  };
  return translations[summary] ?? summary;
}

function partnerFormData(
  form: HTMLFormElement,
  partnerSex: "FEMALE" | "MALE",
  existing: ClinicalExaminationPartner,
) {
  const fields = Object.fromEntries(new FormData(form).entries());
  const values = Object.fromEntries(
    Object.entries(fields)
      .filter(([key]) => key.startsWith(`${partnerSex}.`))
      .map(([key, value]) => [key.slice(partnerSex.length + 1), value]),
  );
  return clinicalExaminationPartnerSchema.parse({
    ...existing,
    ...values,
    partnerSex,
  });
}

function ClinicalCaseContent() {
  const params = useParams<{ coupleId: string }>();
  const coupleId = params.coupleId;
  const { language } = useLanguage();
  const [principal, setPrincipal] = useState<WorkspacePrincipal | null>(null);
  const [clinical, setClinical] = useState<ClinicalResponse | null>(null);
  const [catalogue, setCatalogue] = useState<CatalogueItem[]>([]);
  const [draftInvestigations, setDraftInvestigations] = useState<ClinicalInvestigationDraft[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [sectionVersions, setSectionVersions] = useState<Record<string, number>>({});
  const [dirty, setDirty] = useState(false);
  const [bmiValues, setBmiValues] = useState<Record<string, number | null>>({});
  const [selectedCatalog, setSelectedCatalog] = useState("");
  const [comparisonA, setComparisonA] = useState("");
  const [comparisonB, setComparisonB] = useState("");
  const [reviewNote, setReviewNote] = useState("");
  const [reviewAction, setReviewAction] = useState<"ADD_NOTE" | "REQUEST_MORE_INFORMATION">("ADD_NOTE");
  const dirtyRef = useRef(false);
  const dirtySectionsRef = useRef(new Set<string>());
  const [customTestName, setCustomTestName] = useState("");
  const [customTestSex, setCustomTestSex] = useState<"FEMALE" | "MALE">("FEMALE");

  const text = language === "en"
    ? {
        title: "Clinical assessment and review",
        loading: "Loading clinical case…",
        failed: "Could not load this clinical case.",
        retry: "Reload case",
        save: "Save section",
        saved: "Saved to server",
        requestInfo: "Request more information",
        addNote: "Add review note",
        noVersions: "No saved clinical versions yet.",
        compare: "Compare saved versions",
        signOff: "Sign and lock this summary version",
        signConfirm: "Sign and lock this case-summary version?",
        signed: "Signed and locked",
        addTest: "Add selected catalogue test",
        testCatalog: "Investigation catalogue",
        choose: "Choose a catalogue item",
        custom: "Add a custom investigation",
        addCustom: "Add custom test",
        testName: "Investigation name",
        uploadPoint: "Report upload and document linking will be added in Session 11.",
        bmi: "Calculated BMI",
        bmiWarning: "Check the entered height and weight; this BMI is outside a usual plausible range.",
        bmiNote: "BMI is calculated from the entered height and weight; it is not editable.",
        noResult: "No result details entered.",
        selectedPriority: "Referral priority is selected by clinical staff; the software does not assign it.",
        warning: "A single abnormal semen analysis does not establish sterility. Do not use sperm count alone to determine fertility status.",
        leave: "Unsaved changes remain on this page. Leave anyway?",
      }
    : {
        title: "వైద్య మూల్యాంకనం మరియు సమీక్ష",
        loading: "వైద్య కేసును లోడ్ చేస్తున్నాం…",
        failed: "ఈ వైద్య కేసును లోడ్ చేయలేకపోయాం.",
        retry: "కేసును మళ్లీ లోడ్ చేయండి",
        save: "విభాగాన్ని సేవ్ చేయండి",
        saved: "సర్వర్‌లో సేవ్ అయింది",
        requestInfo: "మరింత సమాచారం కోరండి",
        addNote: "సమీక్ష గమనిక జోడించండి",
        noVersions: "ఇంకా వైద్య వర్షన్లు సేవ్ కాలేదు.",
        compare: "సేవ్ చేసిన వర్షన్లను పోల్చండి",
        signOff: "ఈ సారాంశ వర్షన్‌పై సంతకం చేసి లాక్ చేయండి",
        signConfirm: "ఈ కేసు సారాంశ వర్షన్‌పై సంతకం చేసి లాక్ చేయాలా?",
        signed: "సంతకం చేసి లాక్ చేశారు",
        addTest: "ఎంచుకున్న కేటలాగ్ పరీక్షను జోడించండి",
        testCatalog: "పరీక్షల కేటలాగ్",
        choose: "కేటలాగ్ అంశాన్ని ఎంచుకోండి",
        custom: "కస్టమ్ పరీక్ష జోడించండి",
        addCustom: "కస్టమ్ పరీక్ష జోడించండి",
        testName: "పరీక్ష పేరు",
        uploadPoint: "నివేదిక అప్‌లోడ్ మరియు డాక్యుమెంట్ లింక్ సెషన్ 11లో జోడిస్తాం.",
        bmi: "లెక్కించిన BMI",
        bmiWarning: "నమోదు చేసిన ఎత్తు, బరువు పరిశీలించండి; ఈ BMI సాధారణ సాధ్యమైన పరిధికి వెలుపల ఉంది.",
        bmiNote: "నమోదు చేసిన ఎత్తు, బరువు ఆధారంగా BMI లెక్కించబడుతుంది; మార్చలేరు.",
        noResult: "ఫలిత వివరాలు నమోదు చేయలేదు.",
        selectedPriority: "రిఫరల్ ప్రాధాన్యతను వైద్య సిబ్బంది ఎంచుకుంటారు; సాఫ్ట్‌వేర్ నిర్ణయించదు.",
        warning: "ఒక అసాధారణ వీర్య విశ్లేషణ మాత్రమే వంధ్యత్వాన్ని నిర్ధారించదు. వీర్య కణాల సంఖ్య ఒక్కటితో సంతానోత్పత్తిని నిర్ణయించకూడదు.",
        leave: "ఈ పేజీలో సేవ్ కాని మార్పులున్నాయి. అయినా వెళ్లాలా?",
      };

  const readClinical = useCallback(async (clearUnsaved = true) => {
    setLoading(true);
    setError("");
    try {
      const [result, items] = await Promise.all([
        apiRequest<ClinicalResponse>(
          `/couples/${encodeURIComponent(coupleId)}/case-sheet/clinical`,
        ),
        apiRequest<CatalogueItem[]>(
          `/couples/${encodeURIComponent(coupleId)}/case-sheet/catalogue`,
        ),
      ]);
      const normalized: ClinicalResponse = {
        ...result,
        examinations: clinicalExaminationSchema.parse({
          partners:
            result.examinations.length === 2
              ? result.examinations
              : [
                  ...result.examinations,
                  ...(["FEMALE", "MALE"] as const)
                    .filter(
                      (sex) => !result.examinations.some((exam) => exam.partnerSex === sex),
                    )
                    .map((partnerSex) => ({ partnerSex })),
                ],
        }).partners.map((partner) => ({
          ...partner,
          id: result.examinations.find((item) => item.partnerSex === partner.partnerSex)?.id ?? "",
          bmi:
            result.examinations.find((item) => item.partnerSex === partner.partnerSex)?.bmi ??
            null,
        })),
        investigations: investigationsSchema.parse({
          records: result.investigations.map((record) => ({
            ...record,
            result: record.result ?? {},
          })),
        }).records.map((record, index) => ({
          ...record,
          id: result.investigations[index]?.id ?? null,
          doctorReview: result.investigations[index]?.doctorReview ?? null,
          result: {
            ...record.result,
            id: result.investigations[index]?.result?.id ?? "",
            reviewedByUserId:
              result.investigations[index]?.result?.reviewedByUserId ?? null,
            reviewedAt: result.investigations[index]?.result?.reviewedAt ?? null,
          },
          catalogue: result.investigations[index]?.catalogue ?? null,
        })),
        preliminaryAssessment: preliminaryClinicalAssessmentSchema.parse(
          result.preliminaryAssessment ?? {},
        ),
        classification: clinicalClassificationSchema.parse(
          result.classification ?? {},
        ),
        managementPlan: managementPlanSchema.parse({
          items: result.managementPlan,
        }).items,
        caseSummary: caseSummarySchema.parse(result.caseSummary ?? {}),
        sectionVersions: result.sectionVersions,
      };
      setClinical(normalized);
      if (
        clearUnsaved ||
        !dirtySectionsRef.current.has("investigations")
      ) {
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
            normalized.examinations.map((item) => [item.partnerSex, item.bmi]),
          ),
        );
      }
      if (clearUnsaved) {
        dirtySectionsRef.current.clear();
        setDirty(false);
        dirtyRef.current = false;
      }
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "Could not load clinical case");
    } finally {
      setLoading(false);
    }
  }, [coupleId]);

  useEffect(() => {
    void Promise.resolve().then(() => readClinical());
  }, [readClinical]);

  useEffect(() => {
    void apiRequest<WorkspacePrincipal>("/auth/me")
      .then(setPrincipal)
      .catch((caught: unknown) => {
        setError(caught instanceof Error ? caught.message : "Could not load clinical case");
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
        Number.isFinite(height) && Number.isFinite(weight) && height > 0 && weight > 0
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
    if (!testName) return;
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
    try {
      const comparedVersionIds = [comparisonA, comparisonB].filter(Boolean);
      const body = doctorReviewSchema.parse({
        expectedVersion: sectionVersions.doctorReview ?? 0,
        action: reviewAction,
        note: reviewNote,
        comparedVersionIds,
      });
      await apiRequest(
        `/couples/${encodeURIComponent(coupleId)}/case-sheet/review`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(body),
        },
      );
      setReviewNote("");
      setNotice(text.saved);
      dirtySectionsRef.current.delete("doctorReview");
      setDirty(dirtySectionsRef.current.size > 0);
      dirtyRef.current = dirtySectionsRef.current.size > 0;
      void readClinical(false);
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "Review save failed");
    }
  }

  async function signSummary(form: HTMLFormElement) {
    if (!window.confirm(text.signConfirm)) return;
    setError("");
    try {
      const data = caseSummarySchema.parse(
        Object.fromEntries(new FormData(form).entries()),
      );
      const body = caseSheetClinicalSaveSchema.parse({
        section: "caseSummary",
        expectedVersion: sectionVersions.caseSummary ?? 0,
        data,
      });
      await apiRequest(
        `/couples/${encodeURIComponent(coupleId)}/case-sheet/sign-off`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(body),
        },
      );
      dirtySectionsRef.current.delete("caseSummary");
      setDirty(dirtySectionsRef.current.size > 0);
      dirtyRef.current = dirtySectionsRef.current.size > 0;
      setNotice(text.signed);
      void readClinical(false);
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "Sign-off failed");
    }
  }

  const versionById = new Map(
    (clinical?.versions ?? []).map((version) => [version.id, version]),
  );
  const mayEditClinical = principal?.role === "COUNSELLOR";
  const mayEditDecisions = principal?.role === "DOCTOR";
  const backHref = principal?.role === "DOCTOR" ? "/app/case-review" : "/app/my-couples";
  const partners = clinical?.examinations ?? [];

  return (
    <ManagementLayout
      allowedRoles={["COUNSELLOR", "DOCTOR"]}
      title={{ en: text.title, te: text.title }}
    >
      { () => {
        return (
          <div className="mt-5 space-y-5">
            <Link
              href={backHref}
              onClick={(event) => {
                if (dirtyRef.current && !window.confirm(text.leave)) event.preventDefault();
              }}
              className="inline-flex min-h-11 items-center font-semibold text-[#176e68] hover:underline"
            >
              ← {language === "en" ? "Back" : "వెనక్కి"}
            </Link>
            <Link
              href={`/app/documents/${encodeURIComponent(coupleId)}`}
              onClick={(event) => {
                if (dirtyRef.current && !window.confirm(text.leave)) event.preventDefault();
              }}
              className="ml-4 inline-flex min-h-11 items-center font-semibold text-[#176e68] hover:underline"
            >
              {language === "en" ? "Medical documents" : "వైద్య పత్రాలు"}
            </Link>
            {loading && <p role="status">{text.loading}</p>}
            {error && <p role="alert" className="rounded-lg bg-red-50 p-3 text-sm text-red-900">{error}</p>}
            {notice && <p role="status" className="rounded-lg bg-[#eaf7f3] p-3 text-sm text-[#176e68]">{notice}</p>}
            {clinical && (
              <>
                <p className="text-sm text-slate-600">
                  {language === "en" ? "Couple record" : "దంపతుల రికార్డు"}: <strong>{coupleId}</strong>
                  {dirty && <span className="ml-3 text-amber-800">{language === "en" ? "Unsaved changes" : "సేవ్ కాని మార్పులు"}</span>}
                </p>

                <Card className="p-5">
                  <h2 className="text-xl font-bold text-[#183b56]">{language === "en" ? "Clinical examination" : "వైద్య పరీక్ష"}</h2>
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
                              partners.find((item) => item.partnerSex === sex) ??
                              clinicalExaminationPartnerSchema.parse({ partnerSex: sex });
                            return partnerFormData(form, sex, existing);
                          }),
                        }),
                      );
                    }}
                  >
                    {(["FEMALE", "MALE"] as const).map((sex) => {
                      const existing = partners.find((item) => item.partnerSex === sex);
                      const fields = sex === "FEMALE" ? examinationFemaleFields : examinationMaleFields;
                      const bmi = bmiValues[sex] ?? null;
                      return (
                        <section key={sex} className={`rounded-xl border-l-4 p-4 ${sex === "FEMALE" ? "border-pink-700 bg-pink-50/30" : "border-sky-700 bg-sky-50/30"}`}>
                          <h3 className="mb-4 font-bold text-[#183b56]">
                            {sex === "FEMALE"
                              ? language === "en" ? "Female partner examination" : "మహిళ భాగస్వామి పరీక్ష"
                              : language === "en" ? "Male partner examination" : "పురుష భాగస్వామి పరీక్ష"}
                          </h3>
                          <div className="grid gap-4 sm:grid-cols-2">
                            {fields.map((field) => (
                              <Field
                                key={field.name}
                                spec={field}
                                language={language}
                                name={`${sex}.${field.name}`}
                                value={existing?.[field.name as keyof ClinicalExaminationPartner]}
                              />
                            ))}
                          </div>
                          <p className="mt-3 text-sm text-slate-700">{text.bmi}: {bmi ?? "—"}. {text.bmiNote}</p>
                          {bmi !== null && (bmi < 10 || bmi > 80) && (
                            <p role="alert" className="mt-2 text-sm text-amber-900">{text.bmiWarning}</p>
                          )}
                        </section>
                      );
                    })}
                    {mayEditClinical && <Button type="submit">{text.save}</Button>}
                    {!mayEditClinical && <p className="text-sm text-slate-600">{language === "en" ? "Doctor view is read-only; counsellor examination entries are unchanged." : "వైద్యుడి వీక్షణ మాత్రమే; కౌన్సెలర్ పరీక్ష నమోదు మారదు."}</p>}
                  </form>
                </Card>

                <Card className="p-5">
                  <h2 className="text-xl font-bold text-[#183b56]">{language === "en" ? "Investigations" : "పరీక్షలు"}</h2>
                  <p className="mt-2 text-sm text-slate-700">{text.warning}</p>
                  {mayEditClinical && (
                    <div className="mt-4 flex flex-wrap gap-3">
                      <label className="block min-w-64 flex-1 text-sm font-semibold">{text.testCatalog}
                        <select value={selectedCatalog} onChange={(event) => setSelectedCatalog(event.target.value)} className="mt-1 min-h-11 w-full rounded-lg border border-slate-300 bg-white px-3">
                          <option value="">{text.choose}</option>
                          {catalogue.map((item) => <option key={item.id} value={item.id}>{item.partnerSex === "FEMALE" ? language === "en" ? "Female · " : "మహిళ · " : language === "en" ? "Male · " : "పురుషుడు · "}{language === "en" ? item.nameEnglish : item.nameTelugu}</option>)}
                        </select>
                      </label>
                      <Button type="button" className="self-end" onClick={addCatalogueInvestigation}>{text.addTest}</Button>
                      <label className="block min-w-64 flex-1 text-sm font-semibold">{text.custom}
                        <input value={customTestName} onChange={(event) => setCustomTestName(event.target.value)} maxLength={256} className="mt-1 min-h-11 w-full rounded-lg border border-slate-300 bg-white px-3" />
                      </label>
                      <label className="block min-w-40 text-sm font-semibold">{language === "en" ? "Partner" : "భాగస్వామి"}
                        <select value={customTestSex} onChange={(event) => setCustomTestSex(event.target.value as typeof customTestSex)} className="mt-1 min-h-11 w-full rounded-lg border border-slate-300 bg-white px-3">
                          <option value="FEMALE">{language === "en" ? "Female" : "మహిళ"}</option>
                          <option value="MALE">{language === "en" ? "Male" : "పురుషుడు"}</option>
                        </select>
                      </label>
                      <Button type="button" className="self-end" onClick={addCustomInvestigation}>{text.addCustom}</Button>
                    </div>
                  )}
                  {draftInvestigations.length === 0 && <p className="mt-4 text-sm text-slate-600">{language === "en" ? "No investigation records. Catalogue items are never automatically ordered." : "పరీక్షల రికార్డులు లేవు. కేటలాగ్ అంశాలు స్వయంచాలకంగా ఆర్డర్ కావు."}</p>}
                  {mayEditClinical && draftInvestigations.length > 0 && (
                    <form
                      className="mt-5 space-y-5"
                      onChange={() => markChanged("investigations")}
                      onSubmit={(event) => {
                        const form = event.currentTarget;
                        void saveSection(event, "investigations", () => {
                          const formData = new FormData(form);
                          const records = draftInvestigations.map((record, index) => {
                            const read = (name: string) => formData.get(`${index}.${name}`);
                            const result = Object.fromEntries(resultFields.map((field) => [field.name, read(`result.${field.name}`)]));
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
                          });
                          return investigationsSchema.parse({ records });
                        });
                      }}
                    >
                      {draftInvestigations.map((record, index) => {
                        const item = catalogue.find((entry) => entry.id === record.catalogueId);
                        const label = item
                          ? language === "en" ? item.nameEnglish : item.nameTelugu
                          : record.testName;
                        return (
                          <fieldset key={record.id ?? `${record.catalogueId}-${index}`} className="rounded-xl border border-slate-200 p-4">
                            <legend className="px-2 font-semibold text-[#183b56]">{record.partnerSex === "FEMALE" ? language === "en" ? "Female" : "మహిళ" : language === "en" ? "Male" : "పురుషుడు"} · {label}</legend>
                            {item?.staffNoteEnglish && <p className="mb-3 text-sm text-amber-900">{language === "en" ? item.staffNoteEnglish : item.staffNoteTelugu ?? item.staffNoteEnglish}</p>}
                            <div className="grid gap-4 sm:grid-cols-2">
                              <Field spec={{ name: "testName", label: { en: "Test name", te: "పరీక్ష పేరు" }, kind: "text" }} language={language} name={`${index}.testName`} value={record.testName} />
                              <Field spec={{ name: "partnerSex", label: { en: "Partner", te: "భాగస్వామి" }, kind: "select", options: [{ value: "FEMALE", en: "Female", te: "మహిళ" }, { value: "MALE", en: "Male", te: "పురుషుడు" }] }} language={language} name={`${index}.partnerSex`} value={record.partnerSex} />
                              <Field spec={{ name: "testDate", label: { en: "Test date", te: "పరీక్ష తేదీ" }, kind: "date" }} language={language} name={`${index}.testDate`} value={record.testDate} />
                              <Field spec={{ name: "indication", label: { en: "Indication", te: "కారణం" }, kind: "textarea" }} language={language} name={`${index}.indication`} value={record.indication} />
                              {record.status === "REVIEWED" ? (
                                <>
                                  <span className="self-center text-sm font-semibold">{language === "en" ? "Status: Reviewed by doctor" : "స్థితి: వైద్యుడు సమీక్షించారు"}</span>
                                  <input type="hidden" name={`${index}.status`} value="REVIEWED" />
                                </>
                              ) : (
                                <Field spec={{ name: "status", label: { en: "Status", te: "స్థితి" }, kind: "select", options: investigationStatusOptions }} language={language} name={`${index}.status`} value={record.status} />
                              )}
                              <label className="flex min-h-11 items-center gap-3 text-sm font-semibold"><input name={`${index}.indicated`} type="checkbox" defaultChecked={record.indicated} className="size-5" />{language === "en" ? "Indicated by staff" : "సిబ్బంది సూచించారు"}</label>
                              <Field spec={{ name: "notes", label: { en: "Notes", te: "గమనికలు" }, kind: "textarea" }} language={language} name={`${index}.notes`} value={record.notes} />
                              {resultFields.map((field) => (
                                <Field key={field.name} spec={field} language={language} name={`${index}.result.${field.name}`} value={record.result[field.name as keyof typeof record.result]} />
                              ))}
                            </div>
                          </fieldset>
                        );
                      })}
                      <p className="text-sm text-slate-600">{text.uploadPoint}</p>
                      <Button type="submit">{text.save}</Button>
                    </form>
                  )}
                  {!mayEditClinical && draftInvestigations.map((record) => (
                    <div key={record.id} className="mt-4 rounded-xl border border-slate-200 p-4">
                      <h3 className="font-semibold">
                        {catalogue.find((item) => item.id === record.catalogueId)?.[
                          language === "en" ? "nameEnglish" : "nameTelugu"
                        ] ?? record.testName} · {investigationStatusLabel(record.status, language)}
                      </h3>
                      <p className="mt-2 text-sm">{record.result.result ?? text.noResult}</p>
                      <form className="mt-3 grid gap-3 sm:grid-cols-2" onChange={() => markChanged("investigationReview")} onSubmit={(event) => {
                        event.preventDefault();
                        const form = event.currentTarget;
                        const note = String(new FormData(form).get("doctorReview") ?? "");
                        void reviewInvestigation(record.id ?? "", note, form);
                      }}>
                        <label className="text-sm font-semibold sm:col-span-2">{language === "en" ? "Doctor review" : "వైద్యుడి సమీక్ష"}
                          <textarea name="doctorReview" required minLength={1} maxLength={2000} defaultValue={record.doctorReview ?? ""} rows={2} className="mt-1 min-h-20 w-full rounded-lg border border-slate-300 p-3" />
                        </label>
                        <Button type="submit">{language === "en" ? "Save doctor review" : "వైద్యుడి సమీక్షను సేవ్ చేయండి"}</Button>
                      </form>
                    </div>
                  ))}
                </Card>

                {mayEditDecisions && (
                  <>
                    <Card className="p-5">
                      <h2 className="text-xl font-bold text-[#183b56]">{language === "en" ? "Preliminary clinical assessment" : "ప్రాథమిక వైద్య మూల్యాంకనం"}</h2>
                      <form className="mt-4 space-y-4" onChange={() => markChanged("preliminaryAssessment")} onSubmit={(event) => {
                        const form = event.currentTarget;
                        void saveSection(event, "preliminaryAssessment", () => preliminaryClinicalAssessmentSchema.parse({
                          ...Object.fromEntries(new FormData(form).entries()),
                        }));
                      }}>
                        <div className="grid gap-4 sm:grid-cols-2">
                          {assessmentFields.map((field) => <Field key={field.name} spec={field} language={language} value={clinical.preliminaryAssessment?.[field.name]} />)}
                          <Field spec={{ name: "findings", label: { en: "Findings", te: "వివరాలు" }, kind: "textarea" }} language={language} value={clinical.preliminaryAssessment?.findings} />
                        </div>
                        <Button type="submit">{text.save}</Button>
                      </form>
                    </Card>

                    <Card className="p-5">
                      <h2 className="text-xl font-bold text-[#183b56]">{language === "en" ? "Clinical classification" : "వైద్య వర్గీకరణ"}</h2>
                      <form className="mt-4 flex flex-wrap items-end gap-4" onChange={() => markChanged("clinicalClassification")} onSubmit={(event) => {
                        const form = event.currentTarget;
                        void saveSection(event, "clinicalClassification", () => clinicalClassificationSchema.parse({
                          classification: new FormData(form).get("classification") || null,
                        }));
                      }}>
                        <Field spec={{ name: "classification", label: { en: "Doctor-confirmed classification", te: "వైద్యుడు నిర్ధారించిన వర్గీకరణ" }, kind: "select", options: classificationOptions }} language={language} value={clinical.classification?.classification} />
                        <Button type="submit">{text.save}</Button>
                      </form>
                    </Card>

                    <Card className="p-5">
                      <h2 className="text-xl font-bold text-[#183b56]">{language === "en" ? "Primary-care management plan" : "ప్రాథమిక వైద్య నిర్వహణ ప్రణాళిక"}</h2>
                      <form className="mt-4 space-y-4" onChange={() => markChanged("managementPlan")} onSubmit={(event) => {
                        const form = event.currentTarget;
                        void saveSection(event, "managementPlan", () => {
                          const data = new FormData(form);
                          const items = managementCodes.map(([code]) => {
                            const existing = clinical.managementPlan.find((item) => item.code === code);
                            return {
                              code,
                              status: data.get(`${code}.status`) ?? existing?.status ?? "PENDING",
                              notes: data.get(`${code}.notes`) ?? existing?.notes ?? "",
                              followUpDate: data.get(`${code}.followUpDate`) ?? existing?.followUpDate ?? "",
                              treatmentRequiredDecision: data.get(`${code}.treatmentRequiredDecision`) ?? existing?.treatmentRequiredDecision ?? "NOT_ASKED",
                            };
                          });
                          return managementPlanSchema.parse({ items });
                        });
                      }}>
                        {managementCodes.map(([code, en, te]) => {
                          const item = clinical.managementPlan.find((entry) => entry.code === code);
                          return (
                            <fieldset key={code} className="grid gap-3 rounded-xl border border-slate-200 p-4 sm:grid-cols-2">
                              <legend className="px-2 font-semibold">{language === "en" ? en : te}</legend>
                              <Field spec={{ name: "status", label: { en: "Status", te: "స్థితి" }, kind: "select", options: statusOptions }} language={language} name={`${code}.status`} value={item?.status ?? "PENDING"} />
                              <Field spec={{ name: "notes", label: { en: "Notes", te: "గమనికలు" }, kind: "textarea" }} language={language} name={`${code}.notes`} value={item?.notes} />
                              <Field spec={{ name: "followUpDate", label: { en: "Follow-up date", te: "తదుపరి సందర్శన తేదీ" }, kind: "date" }} language={language} name={`${code}.followUpDate`} value={item?.followUpDate} />
                              <Field spec={{ name: "treatmentRequiredDecision", label: { en: "Treatment required", te: "చికిత్స అవసరం" }, kind: "select", options: treatmentOptions }} language={language} name={`${code}.treatmentRequiredDecision`} value={item?.treatmentRequiredDecision ?? "NOT_ASKED"} />
                            </fieldset>
                          );
                        })}
                        <Button type="submit">{text.save}</Button>
                      </form>
                    </Card>

                    <Card className="p-5">
                      <h2 className="text-xl font-bold text-[#183b56]">{language === "en" ? "Final case summary" : "చివరి కేసు సారాంశం"}</h2>
                      <p className="mt-2 text-sm text-slate-600">{text.selectedPriority}</p>
                      <form className="mt-4 space-y-4" onChange={() => markChanged("caseSummary")} onSubmit={(event) => {
                        const form = event.currentTarget;
                        void saveSection(event, "caseSummary", () => caseSummarySchema.parse(Object.fromEntries(new FormData(form).entries())));
                      }}>
                        <div className="grid gap-4 sm:grid-cols-2">
                          {summaryFields.map((field) => <Field key={field.name} spec={field} language={language} value={clinical.caseSummary?.[field.name]} />)}
                        </div>
                        {clinical.caseSummary !== null &&
                          clinical.caseSummary.signedAt != null && (
                          <p className="rounded-lg bg-[#eaf7f3] p-3 text-sm text-[#176e68]">
                            {text.signed}: {String(clinical.caseSummary.medicalOfficerName)} · {new Date(String(clinical.caseSummary.signedAt)).toLocaleString(language === "en" ? "en" : "te-IN")}
                          </p>
                        )}
                        <div className="flex flex-wrap gap-3">
                          <Button type="submit">{text.save}</Button>
                          <Button type="button" onClick={(event) => {
                            const form = event.currentTarget.form;
                            if (form) void signSummary(form);
                          }}>{text.signOff}</Button>
                        </div>
                      </form>
                    </Card>
                  </>
                )}

                {principal?.role === "COUNSELLOR" && (
                  <Card className="p-5">
                    <h2 className="text-xl font-bold text-[#183b56]">{language === "en" ? "Doctor review" : "వైద్యుడి సమీక్ష"}</h2>
                    <p className="mt-2 text-sm text-slate-600">{language === "en" ? "Counsellors can read doctor review notes but cannot add, edit, or sign them." : "కౌన్సెలర్లు వైద్యుడి సమీక్షను చూడగలరు; జోడించలేరు లేదా సంతకం చేయలేరు."}</p>
                  </Card>
                )}

                {principal?.role === "DOCTOR" && (
                  <Card className="p-5">
                    <h2 className="text-xl font-bold text-[#183b56]">{language === "en" ? "Doctor review and version comparison" : "వైద్యుడి సమీక్ష, వర్షన్ పోలిక"}</h2>
                    <form className="mt-4 space-y-4" onChange={() => markChanged("doctorReview")} onSubmit={(event) => void saveDoctorReview(event)}>
                      <div className="grid gap-4 sm:grid-cols-2">
                        <label className="text-sm font-semibold">{language === "en" ? "Review action" : "సమీక్ష చర్య"}
                          <select value={reviewAction} onChange={(event) => setReviewAction(event.target.value as typeof reviewAction)} className="mt-1 min-h-11 w-full rounded-lg border border-slate-300 bg-white px-3">
                            <option value="ADD_NOTE">{text.addNote}</option>
                            <option value="REQUEST_MORE_INFORMATION">{text.requestInfo}</option>
                          </select>
                        </label>
                        <label className="text-sm font-semibold">{text.compare}
                          <select value={comparisonA} onChange={(event) => setComparisonA(event.target.value)} className="mt-1 min-h-11 w-full rounded-lg border border-slate-300 bg-white px-3">
                            <option value="">{language === "en" ? "Select first version" : "మొదటి వర్షన్ ఎంచుకోండి"}</option>
                            {clinical.versions.map((version) => <option key={version.id} value={version.id}>{clinicalSectionLabel(version.section, language)} · v{version.versionNumber}</option>)}
                          </select>
                        </label>
                        <label className="text-sm font-semibold">{language === "en" ? "Second version" : "రెండవ వర్షన్"}
                          <select value={comparisonB} onChange={(event) => setComparisonB(event.target.value)} className="mt-1 min-h-11 w-full rounded-lg border border-slate-300 bg-white px-3">
                            <option value="">{language === "en" ? "Select second version" : "రెండవ వర్షన్ ఎంచుకోండి"}</option>
                            {clinical.versions.map((version) => <option key={version.id} value={version.id}>{clinicalSectionLabel(version.section, language)} · v{version.versionNumber}</option>)}
                          </select>
                        </label>
                        <label className="text-sm font-semibold sm:col-span-2">{language === "en" ? "Doctor note" : "వైద్యుడి గమనిక"}
                          <textarea value={reviewNote} onChange={(event) => setReviewNote(event.target.value)} required minLength={1} maxLength={2000} rows={3} className="mt-1 min-h-24 w-full rounded-lg border border-slate-300 p-3" />
                        </label>
                      </div>
                      <Button type="submit">{reviewAction === "REQUEST_MORE_INFORMATION" ? text.requestInfo : text.addNote}</Button>
                    </form>
                    {comparisonA && comparisonB && (
                      <div className="mt-5 grid gap-4 lg:grid-cols-2">
                        {[comparisonA, comparisonB].map((id, index) => (
                          <section key={id} className="min-w-0 rounded-xl border border-slate-200 p-4">
                            <h3 className="font-semibold">{language === "en" ? `Version ${index + 1}` : `వర్షన్ ${index + 1}`} · {clinicalSectionLabel(versionById.get(id)?.section ?? "", language)} v{versionById.get(id)?.versionNumber}</h3>
                            <pre className="mt-3 max-h-80 overflow-auto whitespace-pre-wrap break-words text-xs">{JSON.stringify(versionById.get(id)?.snapshot, null, 2)}</pre>
                          </section>
                        ))}
                      </div>
                    )}
                    <h3 className="mt-6 font-semibold">{language === "en" ? "Version history" : "వర్షన్ చరిత్ర"}</h3>
                    {clinical.versions.length === 0 ? (
                      <p className="mt-2 text-sm text-slate-600">{text.noVersions}</p>
                    ) : (
                      <ol className="mt-3 space-y-2">
                        {clinical.versions.map((version) => (
                          <li key={version.id} className="rounded-lg border border-slate-200 px-3 py-2 text-sm">
                            {clinicalSectionLabel(version.section, language)} · v{version.versionNumber} · {new Date(version.changedAt).toLocaleString(language === "en" ? "en" : "te-IN")} · {clinicalChangeSummary(version.changeSummary, language)}
                            {version.signedLocked && <strong className="ml-2 text-[#176e68]">{text.signed}</strong>}
                          </li>
                        ))}
                      </ol>
                    )}
                  </Card>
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
