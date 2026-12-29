"use client";

import { Suspense, useCallback, useEffect, useRef, useState, type ChangeEvent } from "react";
import { useParams, useRouter, useSearchParams } from "next/navigation";
import { Button, Card } from "@/components/ui";
import { ManagementLayout } from "@/components/ManagementLayout";
import { useLanguage } from "@/components/LanguageProvider";
import { apiRequest } from "@/lib/api-client";
import {
  caseSheetHistorySaveSchema,
  femaleHistorySchema,
  lifestyleHistorySchema,
  maleHistorySchema,
  presentingComplaintHistorySchema,
  sexualHistorySchema,
  type CaseSheetHistorySection,
  type FemaleHistory,
  type LifestyleHistory,
  type MaleHistory,
  type PresentingComplaintHistory,
  type SexualHistory,
} from "@santhana/validation";

type HistoryResponse = {
  coupleId: string;
  presentingComplaint: PresentingComplaintHistory;
  femaleHistory: FemaleHistory;
  maleHistory: MaleHistory;
  sexualHistory: SexualHistory;
  lifestyleHistory: LifestyleHistory;
  statuses: Record<CaseSheetHistorySection, string>;
  sectionVersions: Record<CaseSheetHistorySection, number>;
  versions: Array<{
    id: string;
    section: CaseSheetHistorySection;
    versionNumber: number;
    changedByUserId: string;
    changedBy: { displayName: string; role: string } | null;
    changedAt: string;
    changeSummary: string | null;
    signedLocked: boolean;
  }>;
};

type FieldSpec = {
  name: string;
  label: { en: string; te: string };
  kind: "text" | "textarea" | "number" | "date" | "select";
  options?: { value: string; en: string; te: string }[];
};

const yesNoOptions = [
  { value: "NOT_ASKED", en: "Not asked", te: "అడగలేదు" },
  { value: "YES", en: "Yes", te: "అవును" },
  { value: "NO", en: "No", te: "కాదు" },
];

function textField(
  name: string,
  en: string,
  te: string,
  kind: FieldSpec["kind"] = "text",
): FieldSpec {
  return { name, label: { en, te }, kind };
}

function selectField(
  name: string,
  en: string,
  te: string,
  options: FieldSpec["options"],
): FieldSpec {
  return { name, label: { en, te }, kind: "select", options };
}

function answerField(name: string, en: string, te: string): FieldSpec {
  return selectField(name, en, te, yesNoOptions);
}

const presentingFields: FieldSpec[] = [
  textField("presentingPrimaryReason", "Primary reason for consultation", "సంప్రదింపునకు ప్రధాన కారణం", "textarea"),
  answerField("unableToConceive", "Unable to conceive", "గర్భం ధరించలేకపోవడం"),
  answerField("recurrentPregnancyLoss", "Recurrent pregnancy loss", "పునరావృత గర్భ నష్టం"),
  answerField("irregularMenstruation", "Irregular menstruation", "క్రమరహిత నెలసరి"),
  answerField("previousInfertilityTreatment", "Previous infertility treatment", "గత సంతానలేమి చికిత్స"),
  textField("otherReason", "Other reason", "ఇతర కారణం", "textarea"),
  selectField("infertilityType", "Type of infertility", "సంతానలేమి రకం", [
    { value: "UNKNOWN", en: "Not recorded", te: "నమోదు చేయలేదు" },
    { value: "PRIMARY", en: "Primary", te: "ప్రాథమిక" },
    { value: "SECONDARY", en: "Secondary", te: "ద్వితీయ" },
  ]),
  selectField("infertilityDuration", "Duration", "వ్యవధి", [
    { value: "", en: "Not recorded", te: "నమోదు చేయలేదు" },
    { value: "LESS_THAN_1_YEAR", en: "Less than one year", te: "ఒక సంవత్సరం కంటే తక్కువ" },
    { value: "1-2_YEARS", en: "1–2 years", te: "1–2 సంవత్సరాలు" },
    { value: "2-5_YEARS", en: "2–5 years", te: "2–5 సంవత్సరాలు" },
    { value: "MORE_THAN_5_YEARS", en: "More than five years", te: "ఐదు సంవత్సరాల కంటే ఎక్కువ" },
  ]),
  answerField("regularUnprotectedIntercourse", "Regular unprotected intercourse", "క్రమమైన రక్షణలేని సంభోగం"),
  selectField("intercourseFrequency", "Intercourse frequency", "సంభోగం తరచుదనం", [
    { value: "", en: "Not recorded", te: "నమోదు చేయలేదు" },
    { value: "UNDER_1_PER_WEEK", en: "Under 1 per week", te: "వారానికి 1 కంటే తక్కువ" },
    { value: "1-2_PER_WEEK", en: "1–2 per week", te: "వారానికి 1–2 సార్లు" },
    { value: "3_OR_MORE_PER_WEEK", en: "3 or more per week", te: "వారానికి 3 లేదా అంతకంటే ఎక్కువ" },
    { value: "IRREGULAR_OR_INFREQUENT", en: "Irregular or infrequent", te: "క్రమం లేని లేదా అరుదుగా" },
  ]),
  selectField("timedAroundFertileWindow", "Timed around fertile window", "సారవంతమైన సమయంలో సంభోగం", [
    { value: "NOT_ASKED", en: "Not asked", te: "అడగలేదు" },
    { value: "YES", en: "Yes", te: "అవును" },
    { value: "NO", en: "No", te: "కాదు" },
    { value: "NOT_AWARE", en: "Not aware", te: "తెలియదు" },
  ]),
  selectField("previousFertilityConsultation", "Previous fertility consultation", "గత సంతానోత్పత్తి సంప్రదింపు", [
    { value: "", en: "Not recorded", te: "నమోదు చేయలేదు" },
    { value: "NONE", en: "None", te: "ఏదీ లేదు" },
    { value: "GOVERNMENT_FACILITY", en: "Government facility", te: "ప్రభుత్వ కేంద్రం" },
    { value: "PRIVATE_FACILITY", en: "Private facility", te: "ప్రైవేట్ కేంద్రం" },
  ]),
  textField("previousInvestigations", "Previous investigations", "గత పరీక్షలు", "textarea"),
  textField("previousTreatment", "Previous treatment", "గత చికిత్స", "textarea"),
  textField("previousInfertilityDiagnosis", "Previous infertility diagnosis", "గత సంతానలేమి నిర్ధారణ", "textarea"),
];

const femaleFields: FieldSpec[] = [
  textField("ageAtMenarche", "Age at menarche", "మొదటి నెలసరి వచ్చిన వయస్సు", "number"),
  selectField("cycleRegularity", "Cycle regularity", "నెలసరి క్రమబద్ధత", [
    { value: "", en: "Not recorded", te: "నమోదు చేయలేదు" },
    { value: "REGULAR", en: "Regular", te: "క్రమబద్ధం" },
    { value: "IRREGULAR", en: "Irregular", te: "క్రమరహితం" },
    { value: "NOT_ASKED", en: "Not asked", te: "అడగలేదు" },
  ]),
  textField("cycleIntervalDays", "Cycle interval in days", "చక్రాల మధ్య రోజులు", "number"),
  textField("bleedingDurationDays", "Bleeding duration in days", "రక్తస్రావం రోజులు", "number"),
  selectField("menstrualFlow", "Menstrual flow", "నెలసరి రక్తస్రావం", [
    { value: "", en: "Not recorded", te: "నమోదు చేయలేదు" },
    { value: "SCANTY", en: "Scanty", te: "తక్కువ" },
    { value: "NORMAL", en: "Normal", te: "సాధారణం" },
    { value: "HEAVY", en: "Heavy", te: "ఎక్కువ" },
    { value: "NOT_ASKED", en: "Not asked", te: "అడగలేదు" },
  ]),
  answerField("dysmenorrhoea", "Painful menstruation", "నెలసరి సమయంలో నొప్పి"),
  answerField("intermenstrualBleeding", "Intermenstrual bleeding", "నెలసరి మధ్య రక్తస్రావం"),
  answerField("amenorrhoea", "Absent menstruation", "నెలసరి లేకపోవడం"),
  textField("lastMenstrualPeriod", "Last menstrual period", "చివరి నెలసరి తేదీ", "date"),
  answerField("pcosFeatures", "PCOS features", "PCOS లక్షణాలు"),
  answerField("hirsutismOrAcne", "Hirsutism or acne", "అధిక రోమాలు లేదా మొటిమలు"),
  answerField("galactorrhoea", "Galactorrhoea", "పాల స్రావం"),
  answerField("hotFlushes", "Hot flashes / early menopause symptoms", "వేడి ఆవిర్లు / ముందస్తు మెనోపాజ్ లక్షణాలు"),
  answerField("thyroidDisorder", "Thyroid disorder", "థైరాయిడ్ సమస్య"),
  answerField("previousPid", "Previous pelvic infection", "గత కటి ప్రాంత ఇన్ఫెక్షన్"),
  answerField("tuberculosisHistory", "Tuberculosis history", "క్షయ వ్యాధి చరిత్ర"),
  answerField("endometriosis", "Endometriosis", "ఎండోమెట్రియోసిస్"),
  answerField("pelvicPain", "Pelvic pain", "కటి ప్రాంత నొప్పి"),
  answerField("stiHistory", "STI history", "లైంగిక సంక్రమణ ఇన్ఫెక్షన్ చరిత్ర"),
  answerField("abdominalPelvicSurgery", "Abdominal or pelvic surgery", "పొత్తికడుపు లేదా కటి శస్త్రచికిత్స"),
  answerField("chemotherapyRadiotherapy", "Chemotherapy or radiotherapy", "కీమోథెరపీ లేదా రేడియోథెరపీ"),
  answerField("ectopicPregnancy", "Ectopic pregnancy", "గర్భాశయం వెలుపల గర్భం"),
  answerField("miscarriage", "Miscarriage", "గర్భస్రావం"),
  answerField("mtp", "MTP", "MTP"),
  answerField("stillbirth", "Stillbirth", "మృత శిశు జననం"),
  answerField("caesareanSection", "Caesarean section", "సిజేరియన్ శస్త్రచికిత్స"),
  answerField("uterineOvarianSurgery", "Uterine or ovarian surgery", "గర్భాశయం లేదా అండాశయ శస్త్రచికిత్స"),
  textField("pregnancyComplications", "Pregnancy complications", "గర్భధారణ సమస్యలు", "textarea"),
  textField("otherRelevantHistory", "Other relevant history", "ఇతర సంబంధిత చరిత్ర", "textarea"),
];

const maleFields: FieldSpec[] = [
  answerField("previousPaternity", "Previous paternity", "గతంలో సంతానం కలగడం"),
  answerField("undescendedTestis", "Undescended testis", "వృషణం దిగకపోవడం"),
  answerField("mumpsOrchitis", "Mumps orchitis", "గవదబిళ్లల వల్ల వృషణ వాపు"),
  answerField("testicularInjurySurgery", "Testicular injury or surgery", "వృషణ గాయం లేదా శస్త్రచికిత్స"),
  answerField("genitalInfectionSti", "Genital infection or STI", "జననేంద్రియ ఇన్ఫెక్షన్ లేదా STI"),
  answerField("varicoceleDiagnosed", "Varicocele diagnosed", "వెరికోసీల్ నిర్ధారణ"),
  answerField("erectileDysfunction", "Erectile dysfunction", "అంగస్తంభన సమస్య"),
  answerField("ejaculatoryProblems", "Ejaculatory problems", "స్ఖలన సమస్యలు"),
  answerField("reducedLibido", "Reduced libido", "లైంగిక ఆసక్తి తగ్గడం"),
  answerField("genitalUrinarySurgery", "Genital or urinary surgery", "జననేంద్రియ లేదా మూత్ర శస్త్రచికిత్స"),
  answerField("diabetesMellitus", "Diabetes mellitus", "మధుమేహం"),
  answerField("hypertension", "Hypertension", "అధిక రక్తపోటు"),
  answerField("tuberculosis", "Tuberculosis", "క్షయ వ్యాధి"),
  answerField("chemotherapyRadiotherapy", "Chemotherapy or radiotherapy", "కీమోథెరపీ లేదా రేడియోథెరపీ"),
  answerField("testosteroneAnabolicSteroidUse", "Testosterone or anabolic steroid use", "టెస్టోస్టెరాన్ లేదా అనాబాలిక్ స్టెరాయిడ్ వాడకం"),
  textField("regularMedication", "Regular medication", "క్రమం తప్పకుండా వాడే మందులు", "textarea"),
  answerField("occupationalHeatExposure", "Occupational heat exposure", "పని సమయంలో వేడి ప్రభావం"),
  textField("pubertalHistory", "Pubertal history", "యౌవన ప్రారంభ చరిత్ర", "textarea"),
  answerField("herniaRepair", "Hernia repair", "హెర్నియా శస్త్రచికిత్స"),
  answerField("feverPastThreeMonths", "Fever in the past 3 months", "గత 3 నెలల్లో జ్వరం"),
  answerField("recreationalDrugs", "Recreational drugs", "వినోద ప్రయోజన మాదకద్రవ్యాలు"),
  textField("otherRelevantHistory", "Other relevant history", "ఇతర సంబంధిత చరిత్ర", "textarea"),
];

const lifestyleFields: FieldSpec[] = [
  answerField("smokingTobacco", "Smoking or tobacco", "ధూమపానం లేదా పొగాకు"),
  answerField("alcohol", "Alcohol consumption", "మద్యపానం"),
  textField("obesityStatus", "Weight status as recorded", "నమోదు చేసిన బరువు స్థితి"),
  answerField("physicalInactivity", "Physical inactivity", "శారీరక చురుకుదనం లేకపోవడం"),
  answerField("occupationalChemicalExposure", "Occupational chemical exposure", "పని సమయంలో రసాయనాల ప్రభావం"),
  answerField("chronicStressSleepDisturbance", "Chronic stress or sleep disturbance", "దీర్ఘకాలిక ఒత్తిడి లేదా నిద్ర సమస్య"),
  answerField("familyInfertility", "Family history of infertility", "కుటుంబంలో సంతానలేమి చరిత్ర"),
  answerField("familyPrematureMenopause", "Family history of premature menopause", "కుటుంబంలో ముందస్తు మెనోపాజ్ చరిత్ర"),
  answerField("geneticCongenitalDisorders", "Genetic or congenital disorders", "జన్యు లేదా పుట్టుకతో వచ్చే సమస్యలు"),
  textField("psychosocialHistory", "Psychosocial history", "మానసిక-సామాజిక చరిత్ర", "textarea"),
  textField("emotionalConcerns", "Emotional concerns", "భావోద్వేగ ఆందోళనలు", "textarea"),
  textField("socialConcerns", "Social concerns", "సామాజిక ఆందోళనలు", "textarea"),
  textField("culturalConcerns", "Cultural concerns", "సాంస్కృతిక ఆందోళనలు", "textarea"),
  textField("financialConcerns", "Financial concerns", "ఆర్థిక ఆందోళనలు", "textarea"),
];

const sexualFields: FieldSpec[] = [
  textField("intercourseFrequency", "Intercourse frequency", "సంభోగం తరచుదనం"),
  answerField("painDuringIntercourse", "Pain during intercourse", "సంభోగం సమయంలో నొప్పి"),
  answerField("erectileOrEjaculatoryDifficulties", "Erectile or ejaculatory difficulties", "అంగస్తంభన లేదా స్ఖలన ఇబ్బందులు"),
  answerField("vaginalDryness", "Vaginal dryness", "యోని పొడిబారడం"),
  answerField("sexualDysfunctionAffectingConception", "Sexual dysfunction affecting conception", "గర్భధారణను ప్రభావితం చేసే లైంగిక సమస్య"),
  textField("pastContraceptiveUse", "Past contraceptive use", "గత గర్భనిరోధక పద్ధతుల వాడకం", "textarea"),
  textField("traumaOrSafetyConcern", "Private safety concern (restricted)", "వ్యక్తిగత భద్రత ఆందోళన (పరిమిత)", "textarea"),
  textField("femalePrivateNotes", "Female partner private notes", "మహిళ భాగస్వామి వ్యక్తిగత గమనికలు", "textarea"),
  textField("malePrivateNotes", "Male partner private notes", "పురుష భాగస్వామి వ్యక్తిగత గమనికలు", "textarea"),
];

function HistoryField({
  field,
  language,
  name = field.name,
  value,
  disabled = false,
}: {
  field: FieldSpec;
  language: "en" | "te";
  name?: string;
  value: unknown;
  disabled?: boolean;
}) {
  const label = field.label[language];
  const className =
    "mt-1 min-h-11 w-full rounded-lg border border-[#173f93]/30 bg-white px-3 py-2 text-sm";
  if (field.kind === "select") {
    return (
      <label className="block text-sm font-semibold">
        {label}
        <select name={name} defaultValue={String(value ?? "")} disabled={disabled} className={className}>
          {field.options?.map((option) => (
            <option key={option.value} value={option.value}>
              {option[language]}
            </option>
          ))}
        </select>
      </label>
    );
  }
  if (field.kind === "textarea") {
    return (
      <label className="block text-sm font-semibold">
        {label}
        <textarea
          name={name}
          defaultValue={String(value ?? "")}
          maxLength={2000}
          rows={2}
          disabled={disabled}
          className={`${className} min-h-20`}
        />
      </label>
    );
  }
  return (
    <label className="block text-sm font-semibold">
      {label}
      <input
        name={name}
        type={field.kind}
        min={field.kind === "number" ? 0 : undefined}
        max={
          field.kind === "number"
            ? field.name === "year" ? 9999 : 999
            : undefined
        }
        defaultValue={String(value ?? "")}
        disabled={disabled}
        className={className}
      />
    </label>
  );
}

const stepSections: CaseSheetHistorySection[] = [
  "presentingComplaint",
  "femaleHistory",
  "maleHistory",
  "sexualHistory",
  "lifestyleHistory",
];

function CaseSheetHistoryContent() {
  const params = useParams<{ coupleId: string }>();
  const router = useRouter();
  const searchParams = useSearchParams();
  const coupleId = params.coupleId;
  const { language } = useLanguage();
  const [history, setHistory] = useState<HistoryResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState("");
  const [saveError, setSaveError] = useState("");
  const [sexualConsentReady, setSexualConsentReady] = useState(false);
  const [saveState, setSaveState] = useState<"saved" | "unsaved" | "saving" | "error">("saved");
  const [activeStep, setActiveStep] = useState(0);
  const [sectionVersions, setSectionVersions] = useState<
    Record<CaseSheetHistorySection, number>
  >({
    presentingComplaint: 0,
    femaleHistory: 0,
    maleHistory: 0,
    sexualHistory: 0,
    lifestyleHistory: 0,
  });
  const [sectionStatuses, setSectionStatuses] = useState<
    Record<CaseSheetHistorySection, string>
  >({
    presentingComplaint: "NOT_STARTED",
    femaleHistory: "NOT_STARTED",
    maleHistory: "NOT_STARTED",
    sexualHistory: "NOT_STARTED",
    lifestyleHistory: "NOT_STARTED",
  });
  const [obstetricRows, setObstetricRows] = useState<number[]>([]);
  const nextObstetricRow = useRef(0);
  const formRefs = useRef<
    Partial<Record<CaseSheetHistorySection, HTMLFormElement | null>>
  >({});
  const versionRef = useRef(sectionVersions);
  const generationRef = useRef<Record<CaseSheetHistorySection, number>>({
    presentingComplaint: 0,
    femaleHistory: 0,
    maleHistory: 0,
    sexualHistory: 0,
    lifestyleHistory: 0,
  });
  const dirtyRef = useRef(false);
  const timersRef = useRef(
    new Map<CaseSheetHistorySection, ReturnType<typeof setTimeout>>(),
  );
  const queuesRef = useRef(
    new Map<CaseSheetHistorySection, Promise<void>>(),
  );

  const text = language === "en"
    ? {
        title: "Case history",
        back: "Back to couple overview",
        backDoctor: "Back to case review",
        readOnly: "Doctor history review is read-only. Counsellor-entered history is preserved.",
        author: "Entered by",
        changedAt: "Updated",
        loading: "Loading saved history…",
        loadFailure: "Could not load the case history.",
        steps: ["Presenting complaint", "Female history", "Male history", "Sexual and couple history", "Lifestyle and family"],
        previous: "Previous step",
        next: "Next step",
        complete: "Complete History & Continue to Follow-up",
        completionFailed: "History could not be completed. Check all sections and try again.",
        saving: "Saving draft…",
        saved: "Saved to server",
        unsaved: "Changes waiting to save",
        notSaved: "Not saved. Review the message and retry.",
        retry: "Retry save",
        reload: "Reload saved draft",
        leaveWarning: "This draft is not saved yet. Leave this page?",
        notAsked: "Not asked",
        notStarted: "Not started",
        addPregnancy: "Add pregnancy record",
        removePregnancy: "Remove",
        pregnancy: "Pregnancy record",
        consent: "Sensitive history consent",
        femaleConsent: "The female partner agrees to discuss and record this sexual history.",
        maleConsent: "The male partner agrees to discuss and record this sexual history.",
        consentRequired: "Both partners must agree before sexual history can be entered or saved.",
        confidentiality: "This section is restricted to assigned counsellors and doctors. Its contents are encrypted before storage and are not available to administrator or partner accounts.",
        reminderTitle: "Information reminder — not a diagnosis",
        reminder: "Evaluation is due after 12 months of regular unprotected intercourse when the female partner is under 35, and after 6 months at age 35 or above. Over 40, known risk factors, or specified symptoms warrant evaluation without delay.",
        definitionTitle: "Definitions",
        definition: "Infertility: no pregnancy after 12 months of regular unprotected intercourse. Primary: no previous clinical pregnancy. Secondary: difficulty conceiving after one or more pregnancies, whatever the outcome. Both partners are evaluated at the same time.",
        step: "Step",
        of: "of",
        incomplete: "Drafts can be saved incomplete. Every unanswered Yes/No question stays Not asked.",
      }
    : {
        title: "కేసు చరిత్ర",
        back: "దంపతుల సారాంశానికి తిరిగి వెళ్లండి",
        backDoctor: "కేసు సమీక్షకు తిరిగి వెళ్లండి",
        readOnly: "వైద్యుడి చరిత్ర సమీక్ష వీక్షణ మాత్రమే. కౌన్సెలర్ నమోదు చేసిన చరిత్ర అలాగే ఉంటుంది.",
        author: "నమోదు చేసినవారు",
        changedAt: "నవీకరించిన సమయం",
        loading: "సేవ్ చేసిన చరిత్రను లోడ్ చేస్తున్నాం…",
        loadFailure: "కేసు చరిత్రను లోడ్ చేయలేకపోయాం.",
        steps: ["సంప్రదింపునకు కారణం", "మహిళ చరిత్ర", "పురుష చరిత్ర", "లైంగిక మరియు దంపతుల చరిత్ర", "జీవనశైలి మరియు కుటుంబం"],
        previous: "మునుపటి దశ",
        next: "తదుపరి దశ",
        complete: "చరిత్రను పూర్తి చేసి తదుపరి పరిశీలనకు కొనసాగండి",
        completionFailed: "చరిత్రను పూర్తి చేయలేకపోయాం. అన్ని విభాగాలను తనిఖీ చేసి మళ్లీ ప్రయత్నించండి.",
        saving: "డ్రాఫ్ట్ సేవ్ చేస్తున్నాం…",
        saved: "సర్వర్‌లో సేవ్ అయింది",
        unsaved: "మార్పులు సేవ్ కావాల్సి ఉంది",
        notSaved: "సేవ్ కాలేదు. సందేశాన్ని పరిశీలించి మళ్లీ ప్రయత్నించండి.",
        retry: "మళ్లీ సేవ్ చేయండి",
        reload: "సేవ్ చేసిన డ్రాఫ్ట్‌ను మళ్లీ లోడ్ చేయండి",
        leaveWarning: "ఈ డ్రాఫ్ట్ ఇంకా సేవ్ కాలేదు. ఈ పేజీని వదిలి వెళ్లాలా?",
        notAsked: "అడగలేదు",
        notStarted: "ప్రారంభించలేదు",
        addPregnancy: "గర్భధారణ రికార్డు జోడించండి",
        removePregnancy: "తొలగించండి",
        pregnancy: "గర్భధారణ రికార్డు",
        consent: "సున్నితమైన చరిత్రకు సమ్మతి",
        femaleConsent: "మహిళ భాగస్వామి ఈ లైంగిక చరిత్ర గురించి చర్చించి నమోదు చేయడానికి అంగీకరించారు.",
        maleConsent: "పురుష భాగస్వామి ఈ లైంగిక చరిత్ర గురించి చర్చించి నమోదు చేయడానికి అంగీకరించారు.",
        consentRequired: "లైంగిక చరిత్రను నమోదు చేయడానికి లేదా సేవ్ చేయడానికి ఇద్దరు భాగస్వాముల అంగీకారం అవసరం.",
        confidentiality: "ఈ విభాగాన్ని కేటాయించిన కౌన్సెలర్లు మరియు వైద్యులు మాత్రమే చూడగలరు. నిల్వకు ముందు వివరాలు ఎన్‌క్రిప్ట్ అవుతాయి; నిర్వాహకులు లేదా భాగస్వామి ఖాతాలకు అందుబాటులో ఉండవు.",
        reminderTitle: "సమాచార సూచన — నిర్ధారణ కాదు",
        reminder: "మహిళ వయస్సు 35 కంటే తక్కువగా ఉంటే 12 నెలల క్రమమైన రక్షణలేని సంభోగం తర్వాత, 35 లేదా అంతకంటే ఎక్కువైతే 6 నెలల తర్వాత మూల్యాంకనం చేయాలి. 40 కంటే ఎక్కువ వయస్సు, తెలిసిన ప్రమాద కారకాలు లేదా పేర్కొన్న లక్షణాలుంటే ఆలస్యం చేయకుండా మూల్యాంకనం చేయాలి.",
        definitionTitle: "నిర్వచనాలు",
        definition: "సంతానలేమి: 12 నెలల క్రమమైన రక్షణలేని సంభోగం తర్వాత గర్భం రాకపోవడం. ప్రాథమిక: గతంలో క్లినికల్ గర్భధారణ లేదు. ద్వితీయ: గతంలో ఒకటి లేదా అంతకంటే ఎక్కువ గర్భధారణలు ఉన్నా, ఫలితం ఏదైనా, మళ్లీ గర్భం ధరించడంలో ఇబ్బంది. ఇద్దరు భాగస్వాములకూ ఒకేసారి మూల్యాంకనం చేస్తారు.",
        step: "దశ",
        of: "లో",
        incomplete: "డ్రాఫ్ట్‌ను అసంపూర్ణంగానూ సేవ్ చేయవచ్చు. సమాధానం లేని Yes/No ప్రశ్నలు అడగలేదు అనే స్థితిలోనే ఉంటాయి.",
      };
  const loadFailureRef = useRef(text.loadFailure);
  useEffect(() => {
    loadFailureRef.current = text.loadFailure;
  }, [text.loadFailure]);

  const loadHistory = useCallback(async () => {
    setLoading(true);
    try {
      const result = await apiRequest<HistoryResponse>(
        `/couples/${encodeURIComponent(coupleId)}/history`,
      );
      setHistory(result);
      setSexualConsentReady(result.sexualHistory.consentRecorded);
      setSectionVersions(result.sectionVersions);
      versionRef.current = result.sectionVersions;
      setSectionStatuses(result.statuses);
      const rows = result.femaleHistory.obstetricHistory.map((_, index) => index);
      setObstetricRows(rows);
      nextObstetricRow.current = rows.length;
      setLoadError("");
    } catch (caught) {
      setLoadError(
        caught instanceof Error ? caught.message : loadFailureRef.current,
      );
    } finally {
      setLoading(false);
    }
  }, [coupleId]);

  useEffect(() => {
    void Promise.resolve().then(loadHistory);
    const timers = timersRef.current;
    return () => {
      for (const timer of timers.values()) clearTimeout(timer);
    };
  }, [loadHistory]);

  useEffect(() => {
    const beforeUnload = (event: BeforeUnloadEvent) => {
      if (!dirtyRef.current) return;
      event.preventDefault();
      event.returnValue = "";
    };
    window.addEventListener("beforeunload", beforeUnload);
    return () => window.removeEventListener("beforeunload", beforeUnload);
  }, []);

  const collectSectionData = useCallback((
    section: CaseSheetHistorySection,
    form: HTMLFormElement,
  ) => {
    const fields = Object.fromEntries(new FormData(form).entries());
    if (section === "presentingComplaint") {
      return presentingComplaintHistorySchema.parse(fields);
    }
    if (section === "femaleHistory") {
      const records = Array.from(
        form.querySelectorAll<HTMLElement>("[data-obstetric-row]"),
      ).map((row) => ({
        year: row.querySelector<HTMLInputElement>('[data-field="year"]')?.value ?? "",
        outcome: row.querySelector<HTMLInputElement>('[data-field="outcome"]')?.value ?? "",
        modeOfDelivery: row.querySelector<HTMLInputElement>('[data-field="modeOfDelivery"]')?.value ?? "",
        additionalDetails: row.querySelector<HTMLTextAreaElement>('[data-field="additionalDetails"]')?.value ?? "",
      }));
      return femaleHistorySchema.parse({
        ...fields,
        obstetricHistory: records,
      });
    }
    if (section === "maleHistory") {
      return maleHistorySchema.parse(fields);
    }
    if (section === "sexualHistory") {
      const femaleConsent = fields.femaleConsent === "on";
      const maleConsent = fields.maleConsent === "on";
      if (!femaleConsent || !maleConsent) {
        throw new Error(text.consentRequired);
      }
      return sexualHistorySchema.parse({
        ...fields,
        consentRecorded: femaleConsent && maleConsent,
        femaleConsent,
        maleConsent,
        consentLanguage: language,
      });
    }
    const partnerData = (partner: "female" | "male") =>
      Object.fromEntries(
        Object.entries(fields)
          .filter(([name]) => name.startsWith(`${partner}.`))
          .map(([name, value]) => [name.slice(partner.length + 1), value]),
      );
    return lifestyleHistorySchema.parse({
      female: partnerData("female"),
      male: partnerData("male"),
    });
  }, [language, text.consentRequired]);

  const saveSection = useCallback(
    (section: CaseSheetHistorySection): Promise<void> => {
      const previous = queuesRef.current.get(section) ?? Promise.resolve();
      const saving = previous
        .catch(() => undefined)
        .then(async () => {
          const form = formRefs.current[section];
          if (!form) return;
          const generation = generationRef.current[section];
          setSaveState("saving");
          setSaveError("");
          try {
              const data = collectSectionData(section, form);
              const body = caseSheetHistorySaveSchema.parse({
                section,
                expectedVersion: versionRef.current[section],
                data,
              });
            const result = await apiRequest<{
              section: CaseSheetHistorySection;
              versionNumber: number;
              status: string;
            }>(`/couples/${encodeURIComponent(coupleId)}/history`, {
              method: "PUT",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify(body),
            });
            versionRef.current = {
              ...versionRef.current,
              [section]: result.versionNumber,
            };
            setSectionVersions(versionRef.current);
            setSectionStatuses((current) => ({
              ...current,
              [section]: result.status,
            }));
            if (generationRef.current[section] === generation) {
              dirtyRef.current = false;
              setSaveState("saved");
            } else {
              setSaveState("unsaved");
            }
          } catch (caught) {
            setSaveState("error");
            setSaveError(
              caught instanceof Error ? caught.message : text.notSaved,
            );
            throw caught;
          }
        });
      queuesRef.current.set(section, saving);
      return saving;
    },
    [collectSectionData, coupleId, text.notSaved],
  );

  function markChanged(section: CaseSheetHistorySection) {
    generationRef.current[section] += 1;
    dirtyRef.current = true;
    setSaveState("unsaved");
    setSaveError("");
    const oldTimer = timersRef.current.get(section);
    if (oldTimer) clearTimeout(oldTimer);
    timersRef.current.set(
      section,
      setTimeout(() => {
        void saveSection(section).catch(() => undefined);
      }, 800),
    );
  }

  function handleSexualHistoryChange(event: ChangeEvent<HTMLFormElement>) {
    const form = event.currentTarget;
    const femaleConsent =
      form.querySelector<HTMLInputElement>('[name="femaleConsent"]')?.checked ?? false;
    const maleConsent =
      form.querySelector<HTMLInputElement>('[name="maleConsent"]')?.checked ?? false;
    const bothConsented = femaleConsent && maleConsent;
    setSexualConsentReady(bothConsented);

    if (bothConsented || history?.sexualHistory.consentRecorded) {
      markChanged("sexualHistory");
      return;
    }

    const timer = timersRef.current.get("sexualHistory");
    if (timer) clearTimeout(timer);
    timersRef.current.delete("sexualHistory");
    setSaveError("");
    setSaveState("saved");
  }

  async function moveStep(direction: -1 | 1): Promise<boolean> {
    const section = stepSections[activeStep];
    const timer = timersRef.current.get(section);
    if (timer) {
      clearTimeout(timer);
      timersRef.current.delete(section);
    }
    if (dirtyRef.current) {
      try {
        await saveSection(section);
      } catch {
        return false;
      }
    }
    setActiveStep((current) =>
      Math.min(stepSections.length - 1, Math.max(0, current + direction)),
    );
    return true;
  }

  async function completeHistory() {
    for (const section of stepSections) {
      const timer = timersRef.current.get(section);
      if (timer) clearTimeout(timer);
      timersRef.current.delete(section);
    }
    try {
      for (const section of stepSections) await saveSection(section);
      await apiRequest(`/couples/${encodeURIComponent(coupleId)}/history/complete`, {
        method: "PUT",
      });
      dirtyRef.current = false;
      router.push(`/app/care/${encodeURIComponent(coupleId)}`);
    } catch (caught) {
      if (!(caught instanceof Error)) setSaveError(text.completionFailed);
      else setSaveError(caught.message || text.completionFailed);
      setSaveState("error");
    }
  }

  function renderFields(
    fields: FieldSpec[],
    values: object,
    prefix = "",
    disabled = false,
  ) {
    return (
      <div className="grid gap-4 sm:grid-cols-2">
        {fields.map((field) => (
          <HistoryField
            key={`${prefix}${field.name}`}
            field={field}
            language={language}
            name={`${prefix}${field.name}`}
            value={Reflect.get(values, field.name)}
            disabled={disabled}
          />
        ))}
      </div>
    );
  }

  const sectionStatusLabel = (section: CaseSheetHistorySection) => {
    const status = sectionStatuses[section];
    return status === "NOT_STARTED"
      ? text.notStarted
      : status.replaceAll("_", " ");
  };

  return (
    <ManagementLayout
      allowedRoles={["COUNSELLOR", "DOCTOR"]}
      title={{ en: text.title, te: text.title }}
    >
      {({ role }) => (
        <div
          className="mt-5 space-y-5"
          onClickCapture={(event) => {
            if (role === "DOCTOR") return;
            if (!dirtyRef.current || !(event.target instanceof Element)) return;
            const link = event.target.closest("a");
            if (link && !window.confirm(text.leaveWarning)) {
              event.preventDefault();
              event.stopPropagation();
            }
          }}
        >
          <a
            href={role === "DOCTOR"
              ? searchParams.get("returnTo") === `/app/clinical-cases/${coupleId}`
                ? searchParams.get("returnTo")!
                : `/app/clinical-cases/${encodeURIComponent(coupleId)}`
              : `/app/my-couples/${encodeURIComponent(coupleId)}`}
            className="inline-flex min-h-11 items-center font-semibold text-[#2f8752] hover:underline"
          >
            ← {role === "DOCTOR" ? text.backDoctor : text.back}
          </a>
          {role === "DOCTOR" && <p className="rounded-lg bg-slate-50 p-3 text-sm text-slate-700">{text.readOnly}</p>}
          {loading && <p role="status">{text.loading}</p>}
          {loadError && <p role="alert">{loadError}</p>}
          {history && (
            <>
              <Card className="p-4 sm:p-5">
                <div className="flex flex-wrap items-start justify-between gap-4">
                  <div>
                    <p className="text-sm text-slate-600">{text.step} {activeStep + 1} {text.of} {stepSections.length}</p>
                    <h2 className="mt-1 text-xl font-bold text-[#173f93]">{text.steps[activeStep]}</h2>
                  </div>
                  {role === "COUNSELLOR" && <div aria-live="polite" className="rounded-full bg-[#fff8e8] px-3 py-2 text-sm font-semibold text-[#2f8752]">
                    {saveState === "saving" ? text.saving : saveState === "error" ? text.notSaved : saveState === "unsaved" ? text.unsaved : text.saved}
                  </div>}
                </div>
                <ol className="mt-4 grid gap-2 sm:grid-cols-5">
                  {stepSections.map((section, index) => (
                    <li key={section}>
                      <button
                        type="button"
                        onClick={async () => {
                          if (index === activeStep) return;
                          if (await moveStep(index < activeStep ? -1 : 1)) {
                            setActiveStep(index);
                          }
                        }}
                        className={`min-h-11 w-full rounded-lg px-3 text-left text-xs font-semibold ${index === activeStep ? "bg-[#173f93] text-white" : "border border-[#173f93]/20 bg-white text-slate-700"}`}
                      >
                        {index + 1}. {text.steps[index]}
                        <span className="mt-1 block opacity-75">{sectionStatusLabel(section)}</span>
                      </button>
                    </li>
                  ))}
                </ol>
                <p className="mt-3 text-sm text-slate-600">{text.incomplete}</p>
              </Card>

              {role === "COUNSELLOR" && saveError && (
                <div role="alert" className="rounded-xl border border-red-300 bg-red-50 p-4 text-sm text-red-900">
                  <p>{saveError}</p>
                  <div className="mt-3 flex flex-wrap gap-2">
                    <Button type="button" onClick={() => void saveSection(stepSections[activeStep]).catch(() => undefined)}>{text.retry}</Button>
                    <Button type="button" onClick={() => window.location.reload()}>{text.reload}</Button>
                  </div>
                </div>
              )}

              <form
                id="history-presentingComplaint"
                ref={(form) => { formRefs.current.presentingComplaint = form; }}
                hidden={activeStep !== 0}
                onChange={() => markChanged("presentingComplaint")}
                className="space-y-5"
              >
                <Card className="border-l-4 border-l-[#dda72d] p-5">
                  <h3 className="font-bold text-[#173f93]">{text.reminderTitle}</h3>
                  <p className="mt-2 text-sm text-slate-700">{text.reminder}</p>
                  <details className="mt-3 text-sm">
                    <summary className="cursor-pointer font-semibold">{text.definitionTitle}</summary>
                    <p className="mt-2 text-slate-700">{text.definition}</p>
                  </details>
                </Card>
                <Card className="p-5">
                  {renderFields(presentingFields, history.presentingComplaint, "", role === "DOCTOR")}
                </Card>
              </form>

              <form
                id="history-femaleHistory"
                ref={(form) => { formRefs.current.femaleHistory = form; }}
                hidden={activeStep !== 1}
                onChange={() => markChanged("femaleHistory")}
                className="space-y-5"
              >
                <Card className="border-l-4 border-l-pink-700 p-5">
                  <h3 className="mb-4 text-lg font-bold text-[#173f93]">{language === "en" ? "Menstrual history" : "నెలసరి చరిత్ర"}</h3>
                  {renderFields(femaleFields.slice(0, 5), history.femaleHistory, "", role === "DOCTOR")}
                  <div className="mt-4">
                    {renderFields(femaleFields.slice(5), history.femaleHistory, "", role === "DOCTOR")}
                  </div>
                </Card>
                <Card className="p-5">
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <h3 className="text-lg font-bold text-[#173f93]">{language === "en" ? "Obstetric history" : "గర్భధారణ చరిత్ర"}</h3>
                    {role === "COUNSELLOR" && <Button
                      type="button"
                      onClick={() => {
                        const row = nextObstetricRow.current++;
                        setObstetricRows((current) => [...current, row]);
                        markChanged("femaleHistory");
                      }}
                    >
                      {text.addPregnancy}
                    </Button>}
                  </div>
                  <div className="mt-4 space-y-4">
                    {obstetricRows.map((row, index) => {
                      const record = history.femaleHistory.obstetricHistory[index];
                      return (
                        <fieldset key={row} data-obstetric-row className="rounded-xl border border-[#173f93]/20 p-4">
                          <legend className="px-2 font-semibold">{text.pregnancy} G{index + 1}</legend>
                          <div className="grid gap-4 sm:grid-cols-2">
                            {[
                              { field: "year", en: "Year", te: "సంవత్సరం", type: "number" },
                              { field: "outcome", en: "Outcome", te: "ఫలితం", type: "text" },
                              { field: "modeOfDelivery", en: "Mode of delivery", te: "ప్రసవ విధానం", type: "text" },
                            ].map((item) => (
                              <label key={item.field} className="block text-sm font-semibold">
                                {language === "en" ? item.en : item.te}
                                <input
                                  data-field={item.field}
                                  type={item.type}
                                  min={item.type === "number" ? 0 : undefined}
                                  max={item.type === "number" ? 999 : undefined}
                                  defaultValue={String(record?.[item.field as keyof typeof record] ?? "")}
                                  disabled={role === "DOCTOR"}
                                  className="mt-1 min-h-11 w-full rounded-lg border border-[#173f93]/30 bg-white px-3"
                                />
                              </label>
                            ))}
                            <label className="block text-sm font-semibold sm:col-span-2">
                              {language === "en" ? "Additional details" : "అదనపు వివరాలు"}
                              <textarea
                                data-field="additionalDetails"
                                defaultValue={record?.additionalDetails ?? ""}
                                disabled={role === "DOCTOR"}
                                rows={2}
                                maxLength={2000}
                                className="mt-1 min-h-20 w-full rounded-lg border border-[#173f93]/30 bg-white px-3 py-2"
                              />
                            </label>
                          </div>
                          {role === "COUNSELLOR" && <Button
                            type="button"
                            className="mt-3"
                            onClick={() => {
                              setObstetricRows((current) => current.filter((value) => value !== row));
                              markChanged("femaleHistory");
                            }}
                          >
                            {text.removePregnancy}
                          </Button>}
                        </fieldset>
                      );
                    })}
                  </div>
                </Card>
              </form>

              <form
                id="history-maleHistory"
                ref={(form) => { formRefs.current.maleHistory = form; }}
                hidden={activeStep !== 2}
                onChange={() => markChanged("maleHistory")}
              >
                <Card className="border-l-4 border-l-sky-700 p-5">
                  {renderFields(maleFields, history.maleHistory, "", role === "DOCTOR")}
                </Card>
              </form>

              <form
                id="history-sexualHistory"
                ref={(form) => { formRefs.current.sexualHistory = form; }}
                hidden={activeStep !== 3}
                onChange={handleSexualHistoryChange}
              >
                <Card className="border-l-4 border-l-[#dda72d] p-5">
                  <h3 className="font-bold text-[#173f93]">{text.consent}</h3>
                  <p className="mt-2 text-sm text-slate-700">{text.confidentiality}</p>
                  <div className="mt-4 space-y-3">
                    <label className="flex min-h-11 items-start gap-3 text-sm">
                      <input name="femaleConsent" type="checkbox" defaultChecked={history.sexualHistory.consentRecorded} disabled={role === "DOCTOR"} className="mt-1 size-5" />
                      <span>{text.femaleConsent}</span>
                    </label>
                    <label className="flex min-h-11 items-start gap-3 text-sm">
                      <input name="maleConsent" type="checkbox" defaultChecked={history.sexualHistory.consentRecorded} disabled={role === "DOCTOR"} className="mt-1 size-5" />
                      <span>{text.maleConsent}</span>
                    </label>
                  </div>
                  {!sexualConsentReady && (
                    <p className="mt-3 text-sm font-medium text-amber-900" role="status">
                      {text.consentRequired}
                    </p>
                  )}
                  <fieldset disabled={!sexualConsentReady || role === "DOCTOR"} className="mt-5">
                    <legend className="sr-only">{text.consent}</legend>
                    {renderFields(sexualFields, history.sexualHistory)}
                  </fieldset>
                </Card>
              </form>

              <form
                id="history-lifestyleHistory"
                ref={(form) => { formRefs.current.lifestyleHistory = form; }}
                hidden={activeStep !== 4}
                onChange={() => markChanged("lifestyleHistory")}
                className="space-y-5"
              >
                {(["female", "male"] as const).map((partner) => (
                  <Card key={partner} className={`border-l-4 p-5 ${partner === "female" ? "border-l-pink-700" : "border-l-sky-700"}`}>
                    <h3 className="mb-4 text-lg font-bold text-[#173f93]">
                      {partner === "female"
                        ? language === "en" ? "Female partner" : "మహిళ భాగస్వామి"
                        : language === "en" ? "Male partner" : "పురుష భాగస్వామి"}
                    </h3>
                    {renderFields(
                      lifestyleFields,
                      history.lifestyleHistory[partner],
                      `${partner}.`,
                      role === "DOCTOR",
                    )}
                  </Card>
                ))}
              </form>

              <div className="flex flex-wrap items-center justify-between gap-3">
                <Button type="button" disabled={activeStep === 0} onClick={() => setActiveStep((current) => Math.max(0, current - 1))}>{text.previous}</Button>
                {activeStep === stepSections.length - 1 ? (
                  role === "COUNSELLOR" ? (
                    <Button type="button" onClick={() => void completeHistory()} disabled={saveState === "saving"}>
                      {text.complete}
                    </Button>
                  ) : (
                    <Button type="button" onClick={() => router.push(`/app/care/${encodeURIComponent(coupleId)}`)}>
                      {language === "en" ? "Continue to Follow-up" : "తదుపరి పరిశీలనకు కొనసాగండి"}
                    </Button>
                  )
                ) : (
                  <Button type="button" onClick={() => void moveStep(1)}>{text.next}</Button>
                )}
              </div>
            </>
          )}
        </div>
      )}
    </ManagementLayout>
  );
}

export default function CaseSheetHistoryPage() {
  return (
    <Suspense fallback={<div aria-hidden="true" className="min-h-32" />}>
      <CaseSheetHistoryContent />
    </Suspense>
  );
}
