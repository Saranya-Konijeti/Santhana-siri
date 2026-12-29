"use client";

import {
  Suspense,
  useCallback,
  useEffect,
  useState,
  type FormEvent,
  type ReactNode,
} from "react";
import { useParams } from "next/navigation";
import Link from "next/link";
import { Button, Card } from "@/components/ui";
import { ManagementLayout } from "@/components/ManagementLayout";
import { useLanguage } from "@/components/LanguageProvider";
import { apiRequest } from "@/lib/api-client";
import {
  appointmentCreateSchema,
  appointmentStatusSchema,
  counsellingCategorySchema,
  counsellingSessionSchema,
  counsellingSessionStatusSchema,
  counsellingTopicCodes,
  followUpVisitSchema,
  followUpPlanSchema,
  followUpReviewSchema,
  referralCreateSchema,
  referralStatusUpdateSchema,
  type CounsellingCategory,
  type CounsellingTopicCode,
} from "@santhana/validation";
import styles from "./page.module.css";

type CareWorkflow = {
  coupleId: string;
  registration: { registrationDate: string; historyStatus: string } | null;
  pathway: Array<{ code: string; complete: boolean }>;
  sessions: Array<{
    id: string;
    sessionId: string;
    sessionDate: string;
    category: CounsellingCategory;
    status: "SCHEDULED" | "COMPLETED" | "MISSED" | "CANCELLED";
    mode: "IN_PERSON" | "OTHER";
    participants: string | null;
    consentRecordedBeforeStart: boolean;
    topics: string[];
    topicsFreeText: string | null;
    assessmentNotes: string | null;
    counsellingProvided: string | null;
    recommendations: string | null;
    summaryForCouple: string | null;
    referralRequired: string;
    followUpRequired: string;
    nextAppointmentDate: string | null;
    createdAt: string;
  }>;
  referrals: Array<{
    id: string;
    referralId: string;
    referralDate: string;
    referredTo: string | null;
    specialistType: string;
    hospitalInstitution: string;
    reason: string;
    priority: "GREEN" | "AMBER" | "RED";
    appointmentDate: string | null;
    status: string;
    statusHistory: Array<{ status: string; changedAt: string; note: string | null }>;
  }>;
  appointments: Array<{
    id: string;
    appointmentDate: string;
    purpose: string | null;
    location: string | null;
    status: string;
    createdAt: string;
    createdByUserId: string | null;
    createdBy: { username: string; person: { name: string } | null } | null;
  }>;
  followUpVisits: Array<{
    id: string;
    visitDate: string;
    createdAt: string;
    createdByUserId: string | null;
    createdBy: { username: string; person: { name: string } | null } | null;
    coupleAttended: string;
    treatmentInitiated: string;
    pregnancyAchieved: string;
    pregnancyOutcome: string | null;
    contactStatus: string | null;
    progress: string | null;
    clinicalRemarks: string | null;
    reviewedAt: string | null;
  }>;
  pregnancyOutcomes: Array<{
    id: string;
    outcome: string;
    achievedDate: string | null;
    outcomeDate: string | null;
    confirmationMethod: string | null;
  }>;
  investigations: Array<{ id: string; testName: string; status: string }>;
  followUps: Array<{ id: string; dueDate: string; completedAt: string | null; status: string; reason: string | null; type: string; priority: string; instructions: string | null; createdByUserId: string | null; updatedByUserId: string | null; createdBy: { username: string; person: { name: string } | null } | null; updatedBy: { username: string; person: { name: string } | null } | null }>;
  overdueFollowUps: Array<{ id: string; dueDate: string; status: string }>;
};

type CareNotification = {
  id: string;
  titleCode: string;
  bodyCode: string;
  readAt: string | null;
  createdAt: string;
};

type ReferralSlip = {
  referralId: string;
  referralDate: string;
  referredTo: string | null;
  specialistType: string;
  hospitalInstitution: string;
  reason: string;
  priority: "GREEN" | "AMBER" | "RED";
  appointmentDate: string | null;
  status: string;
  couple: { coupleId: string; phc: { name: string; code: string } };
};

const categories: Array<{ value: CounsellingCategory; en: string; te: string }> = [
  { value: "PRE_CONCEPTION", en: "Pre-conception", te: "గర్భధారణకు ముందు" },
  { value: "INFERTILITY", en: "Infertility", te: "సంతానలేమి" },
  { value: "ASSISTED_REPRODUCTION", en: "Assisted reproductive technology", te: "సహాయక పునరుత్పత్తి సాంకేతికత" },
  { value: "PSYCHOLOGICAL", en: "Psychological", te: "మానసిక" },
  { value: "ALTERNATIVE_PARENT_HOOD", en: "Alternative parenthood", te: "ప్రత్యామ్నాయ పేరెంటింగ్" },
  { value: "FOLLOW_UP", en: "Follow-up", te: "తదుపరి సందర్శన" },
];

const topicCodesByCategory: Record<CounsellingCategory, CounsellingTopicCode[]> = {
  PRE_CONCEPTION: counsellingTopicCodes.slice(0, 7),
  INFERTILITY: counsellingTopicCodes.slice(7, 13),
  ASSISTED_REPRODUCTION: counsellingTopicCodes.slice(13, 19),
  PSYCHOLOGICAL: counsellingTopicCodes.slice(19, 27),
  ALTERNATIVE_PARENT_HOOD: counsellingTopicCodes.slice(27, 31),
  FOLLOW_UP: counsellingTopicCodes.slice(31, 34),
};

const topics: Record<CounsellingTopicCode, { en: string; te: string }> = {
  PREGNANCY_PLANNING: { en: "Pregnancy planning", te: "గర్భధారణ ప్రణాళిక" },
  REPRODUCTIVE_HEALTH: { en: "Reproductive health", te: "పునరుత్పత్తి ఆరోగ్యం" },
  NUTRITION: { en: "Nutrition", te: "పోషకాహారం" },
  LIFESTYLE_MODIFICATION: { en: "Lifestyle modification", te: "జీవనశైలి మార్పులు" },
  FOLIC_ACID_COUNSELLING: { en: "Folic acid counselling", te: "ఫోలిక్ యాసిడ్ కౌన్సెలింగ్" },
  IMMUNIZATION_ADVICE: { en: "Immunization advice", te: "టీకాలపై సలహా" },
  MEDICAL_RISK_FACTORS: { en: "Medical risk factors", te: "వైద్యపరమైన ప్రమాద కారకాలు" },
  UNDERSTANDING_INFERTILITY: { en: "Understanding infertility", te: "సంతానలేమిని అర్థం చేసుకోవడం" },
  CAUSES_OF_INFERTILITY: { en: "Causes of infertility", te: "సంతానలేమి కారణాలు" },
  MALE_FEMALE_REPRODUCTIVE_HEALTH: { en: "Male and female reproductive health", te: "పురుష, మహిళ పునరుత్పత్తి ఆరోగ్యం" },
  INVESTIGATIONS: { en: "Investigations", te: "పరీక్షలు" },
  TREATMENT_OPTIONS: { en: "Treatment options", te: "చికిత్స ఎంపికలు" },
  EMOTIONAL_SUPPORT: { en: "Emotional support", te: "భావోద్వేగ మద్దతు" },
  OVULATION_INDUCTION: { en: "Ovulation induction", te: "అండోత్సర్గ ప్రేరణ" },
  IUI: { en: "IUI", te: "IUI" },
  IVF: { en: "IVF", te: "IVF" },
  ICSI: { en: "ICSI", te: "ICSI" },
  DONOR_GAMETES: { en: "Donor gametes", te: "దాత గామీట్లు" },
  ART_ETHICAL_CONSIDERATIONS: { en: "Ethical considerations", te: "నైతిక అంశాలు" },
  STRESS: { en: "Stress", te: "ఒత్తిడి" },
  ANXIETY: { en: "Anxiety", te: "ఆందోళన" },
  DEPRESSION_SUPPORT: { en: "Depression support", te: "నిరాశకు మద్దతు" },
  COUPLE_COMMUNICATION: { en: "Couple communication", te: "దంపతుల సంభాషణ" },
  FAMILY_PRESSURE: { en: "Family pressure", te: "కుటుంబ ఒత్తిడి" },
  SOCIAL_PRESSURE: { en: "Social pressure", te: "సామాజిక ఒత్తిడి" },
  UNSUCCESSFUL_TREATMENT_COPING: { en: "Coping with unsuccessful treatment", te: "విఫలమైన చికిత్సను ఎదుర్కోవడం" },
  STIGMA_DISCRIMINATION_PREVENTION: { en: "Preventing stigma and discrimination", te: "కళంకం, వివక్ష నివారణ" },
  ADOPTION_INFORMATION: { en: "Adoption information", te: "దత్తత సమాచారం" },
  ADOPTION_LEGAL_ASPECTS: { en: "Legal aspects", te: "చట్టపరమైన అంశాలు" },
  ADOPTION_ETHICAL_ASPECTS: { en: "Ethical considerations", te: "నైతిక అంశాలు" },
  VOLUNTARY_ADOPTION_REFERRAL: { en: "Voluntary adoption referral", te: "స్వచ్ఛంద దత్తత రిఫరల్" },
  TREATMENT_ADHERENCE: { en: "Treatment adherence", te: "చికిత్సను కొనసాగించడం" },
  FOLLOW_UP_APPOINTMENTS: { en: "Follow-up appointments", te: "తదుపరి అపాయింట్‌మెంట్లు" },
  PREGNANCY_CARE_AFTER_CONCEPTION: { en: "Pregnancy care after conception", te: "గర్భధారణ తర్వాత సంరక్షణ" },
};

const yesNoOptions = [
  { value: "NOT_ASKED", en: "Not asked", te: "అడగలేదు" },
  { value: "YES", en: "Yes", te: "అవును" },
  { value: "NO", en: "No", te: "కాదు" },
];

function optionLabel(
  values: Array<{ value: string; en: string; te: string }>,
  value: string,
  language: "en" | "te",
) {
  return values.find((option) => option.value === value)?.[language] ?? value;
}

function dateLabel(value: string, language: "en" | "te") {
  return new Date(`${value}T00:00:00.000Z`).toLocaleDateString(
    language === "en" ? "en" : "te-IN",
    { timeZone: "UTC" },
  );
}

function caughtErrorMessage(caught: unknown, fallback: string) {
  if (caught && typeof caught === "object" && "issues" in caught) {
    const issues = caught.issues;
    if (Array.isArray(issues)) {
      const messages = [
        ...new Set(
          issues.flatMap((issue) =>
            issue &&
            typeof issue === "object" &&
            "message" in issue &&
            typeof issue.message === "string"
              ? [issue.message]
              : [],
          ),
        ),
      ];
      if (messages.length > 0) return messages.join(" ");
    }
  }
  return caught instanceof Error ? caught.message : fallback;
}

function HistoryDisclosure({
  label,
  children,
}: {
  label: string;
  children: ReactNode;
}) {
  return (
    <details className="mt-3">
      <summary className="inline-flex min-h-10 cursor-pointer list-none items-center rounded-lg border border-[#002060]/30 bg-white px-3 text-sm font-semibold text-[#16724b] hover:bg-slate-50">
        {label}
      </summary>
      <div className="mt-3">{children}</div>
    </details>
  );
}

function CareWorkflowContent() {
  const params = useParams<{ coupleId: string }>();
  const coupleId = params.coupleId;
  const { language } = useLanguage();
  const [workflow, setWorkflow] = useState<CareWorkflow | null>(null);
  const [notifications, setNotifications] = useState<CareNotification[]>([]);
  const [category, setCategory] = useState<CounsellingCategory>("INFERTILITY");
  const [treatmentInitiated, setTreatmentInitiated] = useState("NOT_ASKED");
  const [pregnancyAchieved, setPregnancyAchieved] = useState("NOT_ASKED");
  const [printSlip, setPrintSlip] = useState<ReferralSlip | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  const text = language === "en" ? {
    title: "Counselling, referrals and follow-up",
    back: "Back to couple overview",
    backDoctor: "Back to clinical review",
    loading: "Loading care workflow…",
    failed: "Could not load the care workflow.",
    pathway: "Standard couple-care pathway",
    completed: "Completed",
    pending: "Not yet recorded",
    sessions: "Counselling sessions",
    category: "Counselling category",
    sessionDate: "Session date",
    mode: "Mode",
    inPerson: "In person",
    other: "Other",
    participants: "Participants",
    consent: "Consent recorded before session",
    topics: "Topics discussed",
    topicsFreeText: "Other topics",
    assessmentNotes: "Internal assessment notes (staff only)",
    counsellingProvided: "Counselling provided",
    recommendations: "Recommendations",
    summaryForCouple: "Summary for the couple",
    referralRequired: "Referral required",
    followUpRequired: "Follow-up required",
    nextAppointmentDate: "Next appointment date",
    saveSession: "Save counselling session",
    history: "History",
    sessionDetails: "Session details",
    notRecorded: "Not recorded",
    consentRecorded: "Consent recorded before session",
    no: "No",
    sessionHistory: "Session history",
    noSessions: "No counselling sessions recorded.",
    status: "Status",
    updateStatus: "Update status",
    appointments: "Appointments",
    appointmentDate: "Appointment date",
    recordedBy: "Recorded by",
    updatedBy: "Updated by",
    purpose: "Purpose",
    location: "Location",
    scheduleAppointment: "Schedule appointment",
    referrals: "Referrals",
    referralDate: "Referral date",
    referredTo: "Referred to",
    specialistType: "Specialist type",
    hospital: "Hospital or institution",
    reason: "Reason",
    priority: "Staff-selected priority",
    attachTests: "Attach investigations",
    createReferral: "Create referral",
    referralSlip: "Print referral slip / Save as PDF",
    statusHistory: "Status history",
    referralOutcomeInput: "Referral outcome (required for outcome recorded)",
    referralFollowUpInput: "Referral follow-up notes",
    followUp: "Follow-up visit",
    visitDate: "Visit date",
    coupleAttended: "Couple attended",
    investigationsCompleted: "Investigations completed",
    specialistConsultation: "Specialist consultation",
    treatmentInitiated: "Treatment initiated",
    treatmentDate: "Treatment initiation date",
    treatmentType: "Treatment type (not medicine)",
    treatmentFacility: "Treatment facility",
    treatmentHint: "Do not enter medication names, doses or prices.",
    pregnancyAchieved: "Pregnancy achieved",
    pregnancyDate: "Pregnancy date",
    pregnancyConfirmation: "How pregnancy was confirmed",
    pregnancyOutcome: "Pregnancy outcome",
    furtherReferralRequired: "Further referral required",
    overdue: "Overdue follow-ups",
    noOverdue: "No overdue follow-ups.",
    planFollowUp: "Schedule follow-up",
    followUpReason: "Reason",
    followUpType: "Type",
    followUpPriority: "Priority",
    instructions: "Clinical instructions",
    saveFollowUp: "Save follow-up",
    cancelFollowUp: "Cancel follow-up",
    contactStatus: "Contact status",
    progress: "Progress since last visit",
    doctorRemarks: "Doctor's clinical remarks",
    reviewUpdate: "Save review",
    completeVisit: "Record follow-up visit",
    chooseDueFollowUp: "Link to scheduled follow-up (optional)",
    pregnancyRecords: "Pregnancy outcomes (separate records)",
    noPregnancies: "No pregnancy outcomes recorded.",
    notifications: "In-app notifications",
    markRead: "Mark as read",
    noNotifications: "No notifications.",
    saved: "Saved",
    failedSave: "Could not save this information.",
    sessionStatuses: [
      { value: "SCHEDULED", en: "Scheduled", te: "షెడ్యూల్ చేశారు" },
      { value: "COMPLETED", en: "Completed", te: "పూర్తయింది" },
      { value: "MISSED", en: "Missed", te: "హాజరు కాలేదు" },
      { value: "CANCELLED", en: "Cancelled", te: "రద్దు చేశారు" },
    ],
    referralStatuses: [
      { value: "CREATED", en: "Created", te: "సృష్టించారు" },
      { value: "SENT", en: "Sent", te: "పంపారు" },
      { value: "APPOINTMENT_BOOKED", en: "Appointment booked", te: "అపాయింట్‌మెంట్ బుక్ అయింది" },
      { value: "ATTENDED", en: "Attended", te: "హాజరయ్యారు" },
      { value: "OUTCOME_RECORDED", en: "Outcome recorded", te: "ఫలితం నమోదు చేశారు" },
      { value: "NOT_ATTENDED", en: "Not attended", te: "హాజరు కాలేదు" },
      { value: "CANCELLED", en: "Cancelled", te: "రద్దు చేశారు" },
    ],
  } : {
    title: "కౌన్సెలింగ్, రిఫరల్స్ మరియు తదుపరి సందర్శన",
    back: "దంపతుల సారాంశానికి తిరిగి",
    backDoctor: "వైద్య సమీక్షకు తిరిగి",
    loading: "సంరక్షణ వర్క్‌ఫ్లోను లోడ్ చేస్తున్నాం…",
    failed: "సంరక్షణ వర్క్‌ఫ్లోను లోడ్ చేయలేకపోయాం.",
    pathway: "దంపతుల సంరక్షణ ప్రామాణిక మార్గం",
    completed: "పూర్తయింది",
    pending: "ఇంకా నమోదు కాలేదు",
    sessions: "కౌన్సెలింగ్ సెషన్లు",
    category: "కౌన్సెలింగ్ వర్గం",
    sessionDate: "సెషన్ తేదీ",
    mode: "విధానం",
    inPerson: "ప్రత్యక్షంగా",
    other: "ఇతర",
    participants: "పాల్గొన్నవారు",
    consent: "సెషన్‌కు ముందు సమ్మతి నమోదు చేశారు",
    topics: "చర్చించిన అంశాలు",
    topicsFreeText: "ఇతర అంశాలు",
    assessmentNotes: "అంతర్గత మూల్యాంకన గమనికలు (సిబ్బందికి మాత్రమే)",
    counsellingProvided: "అందించిన కౌన్సెలింగ్",
    recommendations: "సిఫార్సులు",
    summaryForCouple: "దంపతుల కోసం సారాంశం",
    referralRequired: "రిఫరల్ అవసరమా",
    followUpRequired: "తదుపరి సందర్శన అవసరమా",
    nextAppointmentDate: "తదుపరి అపాయింట్‌మెంట్ తేదీ",
    saveSession: "కౌన్సెలింగ్ సెషన్ సేవ్ చేయండి",
    history: "చరిత్ర",
    sessionDetails: "సెషన్ వివరాలు",
    notRecorded: "నమోదు కాలేదు",
    consentRecorded: "సెషన్ ముందు సమ్మతి నమోదు చేయబడింది",
    no: "కాదు",
    sessionHistory: "సెషన్ చరిత్ర",
    noSessions: "కౌన్సెలింగ్ సెషన్లు నమోదు కాలేదు.",
    status: "స్థితి",
    updateStatus: "స్థితిని మార్చండి",
    appointments: "అపాయింట్‌మెంట్లు",
    appointmentDate: "అపాయింట్‌మెంట్ తేదీ",
    recordedBy: "నమోదు చేసినవారు",
    updatedBy: "నవీకరించినవారు",
    purpose: "ఉద్దేశ్యం",
    location: "స్థలం",
    scheduleAppointment: "అపాయింట్‌మెంట్ షెడ్యూల్ చేయండి",
    referrals: "రిఫరల్స్",
    referralDate: "రిఫరల్ తేదీ",
    referredTo: "రిఫర్ చేసిన వ్యక్తి/విభాగం",
    specialistType: "నిపుణుల రకం",
    hospital: "ఆసుపత్రి లేదా సంస్థ",
    reason: "కారణం",
    priority: "సిబ్బంది ఎంచుకున్న ప్రాధాన్యత",
    attachTests: "పరీక్షలను జతచేయండి",
    createReferral: "రిఫరల్ సృష్టించండి",
    referralSlip: "రిఫరల్ స్లిప్ ముద్రించండి / PDFగా సేవ్ చేయండి",
    statusHistory: "స్థితి చరిత్ర",
    referralOutcomeInput: "రిఫరల్ ఫలితం (ఫలితం నమోదు స్థితికి తప్పనిసరి)",
    referralFollowUpInput: "రిఫరల్ తదుపరి చర్య గమనికలు",
    followUp: "తదుపరి సందర్శన",
    visitDate: "సందర్శన తేదీ",
    coupleAttended: "దంపతులు హాజరయ్యారా",
    investigationsCompleted: "పరీక్షలు పూర్తయ్యాయా",
    specialistConsultation: "నిపుణుడిని సంప్రదించారా",
    treatmentInitiated: "చికిత్స ప్రారంభించారా",
    treatmentDate: "చికిత్స ప్రారంభ తేదీ",
    treatmentType: "చికిత్స రకం (మందు కాదు)",
    treatmentFacility: "చికిత్స కేంద్రం",
    treatmentHint: "మందుల పేర్లు, మోతాదులు లేదా ధరలు నమోదు చేయకండి.",
    pregnancyAchieved: "గర్భధారణ జరిగిందా",
    pregnancyDate: "గర్భధారణ తేదీ",
    pregnancyConfirmation: "గర్భధారణను ఎలా నిర్ధారించారు",
    pregnancyOutcome: "గర్భధారణ ఫలితం",
    furtherReferralRequired: "మరింత రిఫరల్ అవసరమా",
    overdue: "ఆలస్యమైన తదుపరి సందర్శనలు",
    noOverdue: "ఆలస్యమైన సందర్శనలు లేవు.",
    planFollowUp: "తదుపరి సందర్శన షెడ్యూల్ చేయండి",
    followUpReason: "కారణం",
    followUpType: "రకం",
    followUpPriority: "ప్రాధాన్యత",
    instructions: "వైద్య సూచనలు",
    saveFollowUp: "తదుపరి సందర్శనను సేవ్ చేయండి",
    cancelFollowUp: "రద్దు చేయండి",
    contactStatus: "సంప్రదింపు స్థితి",
    progress: "గత సందర్శన తర్వాత పురోగతి",
    doctorRemarks: "వైద్యుని వ్యాఖ్యలు",
    reviewUpdate: "సమీక్షను సేవ్ చేయండి",
    completeVisit: "తదుపరి సందర్శన నమోదు చేయండి",
    chooseDueFollowUp: "షెడ్యూల్ చేసిన సందర్శనతో లింక్ చేయండి (ఐచ్ఛికం)",
    pregnancyRecords: "గర్భధారణ ఫలితాలు (ప్రత్యేక రికార్డులు)",
    noPregnancies: "గర్భధారణ ఫలితాలు నమోదు కాలేదు.",
    notifications: "యాప్ నోటిఫికేషన్లు",
    markRead: "చదివినట్లు గుర్తించండి",
    noNotifications: "నోటిఫికేషన్లు లేవు.",
    saved: "సేవ్ అయింది",
    failedSave: "ఈ సమాచారాన్ని సేవ్ చేయలేకపోయాం.",
    sessionStatuses: [
      { value: "SCHEDULED", en: "షెడ్యూల్ చేశారు", te: "షెడ్యూల్ చేశారు" },
      { value: "COMPLETED", en: "పూర్తయింది", te: "పూర్తయింది" },
      { value: "MISSED", en: "హాజరు కాలేదు", te: "హాజరు కాలేదు" },
      { value: "CANCELLED", en: "రద్దు చేశారు", te: "రద్దు చేశారు" },
    ],
    referralStatuses: [
      { value: "CREATED", en: "సృష్టించారు", te: "సృష్టించారు" },
      { value: "SENT", en: "పంపారు", te: "పంపారు" },
      { value: "APPOINTMENT_BOOKED", en: "అపాయింట్‌మెంట్ బుక్ అయింది", te: "అపాయింట్‌మెంట్ బుక్ అయింది" },
      { value: "ATTENDED", en: "హాజరయ్యారు", te: "హాజరయ్యారు" },
      { value: "OUTCOME_RECORDED", en: "ఫలితం నమోదు చేశారు", te: "ఫలితం నమోదు చేశారు" },
      { value: "NOT_ATTENDED", en: "హాజరు కాలేదు", te: "హాజరు కాలేదు" },
      { value: "CANCELLED", en: "రద్దు చేశారు", te: "రద్దు చేశారు" },
    ],
  };

  const pathwayLabels: Record<string, { en: string; te: string }> = {
    REGISTRATION: { en: "Registration and welcoming", te: "నమోదు మరియు స్వాగతం" },
    INITIAL_ASSESSMENT: { en: "Initial assessment", te: "ప్రాథమిక మూల్యాంకనం" },
    INFORMATION_AND_EDUCATION: { en: "Information and education", te: "సమాచారం మరియు అవగాహన" },
    INDIVIDUALISED_COUNSELLING: { en: "Individualised counselling", te: "వ్యక్తిగత కౌన్సెలింగ్" },
    REFERRAL: { en: "Referral", te: "రిఫరల్" },
    FOLLOW_UP: { en: "Follow-up", te: "తదుపరి సందర్శన" },
  };

  const specialistOptions = [
    { value: "GYNAECOLOGIST", en: "Gynaecologist", te: "స్త్రీరోగ నిపుణుడు" },
    { value: "INFERTILITY_REPRODUCTIVE_MEDICINE", en: "Infertility specialist / reproductive medicine", te: "సంతానలేమి / పునరుత్పత్తి వైద్య నిపుణుడు" },
    { value: "ANDROLOGIST_UROLOGIST", en: "Andrologist / urologist", te: "ఆండ్రాలజిస్ట్ / యూరాలజిస్ట్" },
    { value: "MENTAL_HEALTH_PROFESSIONAL", en: "Mental health professional", te: "మానసిక ఆరోగ్య నిపుణుడు" },
    { value: "OTHER", en: "Other", te: "ఇతర" },
  ];
  const priorityOptions = [
    { value: "GREEN", en: "GREEN — Routine", te: "GREEN — సాధారణం" },
    { value: "AMBER", en: "AMBER — Priority", te: "AMBER — ప్రాధాన్యత" },
    { value: "RED", en: "RED — Urgent", te: "RED — అత్యవసరం" },
  ];
  const outcomeOptions = [
    { value: "ONGOING", en: "Ongoing", te: "కొనసాగుతోంది" },
    { value: "LIVE_BIRTH", en: "Live birth", te: "జీవ శిశు జననం" },
    { value: "MISCARRIAGE", en: "Miscarriage", te: "గర్భస్రావం" },
    { value: "ECTOPIC", en: "Ectopic", te: "ఎక్టోపిక్" },
    { value: "STILLBIRTH", en: "Stillbirth", te: "మృత శిశు జననం" },
    { value: "MTP", en: "MTP", te: "MTP" },
    { value: "LOST_TO_FOLLOW_UP", en: "Lost to follow-up", te: "తదుపరి సంప్రదింపు లేదు" },
  ];
  const appointmentStatuses = [
    { value: "SCHEDULED", en: "Scheduled", te: "షెడ్యూల్ చేశారు" },
    { value: "COMPLETED", en: "Completed", te: "పూర్తయింది" },
    { value: "MISSED", en: "Missed", te: "హాజరు కాలేదు" },
    { value: "CANCELLED", en: "Cancelled", te: "రద్దు చేశారు" },
  ];

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const [nextWorkflow, nextNotifications] = await Promise.all([
        apiRequest<CareWorkflow>(`/couples/${encodeURIComponent(coupleId)}/care`),
        apiRequest<CareNotification[]>("/care/notifications"),
      ]);
      setWorkflow(nextWorkflow);
      setNotifications(nextNotifications);
      setError("");
    } catch (caught) {
      setError(caughtErrorMessage(caught, text.failed));
    } finally {
      setLoading(false);
    }
  }, [coupleId, text.failed]);

  useEffect(() => {
    void Promise.resolve().then(load);
  }, [load]);

  useEffect(() => {
    if (printSlip) window.print();
  }, [printSlip]);

  async function runSave<T>(
    request: () => Promise<T>,
    successMessage = text.saved,
  ): Promise<boolean> {
    setError("");
    setNotice("");
    try {
      await request();
      await load();
      setNotice(successMessage);
      return true;
    } catch (caught) {
      setError(caughtErrorMessage(caught, text.failedSave));
      return false;
    }
  }

  async function saveSession(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    const values = new FormData(form);
    const saved = await runSave(() => {
      const data = counsellingSessionSchema.parse({
        ...Object.fromEntries(values.entries()),
        topics: values.getAll("topics").map(String),
        consentRecordedBeforeStart: values.get("consentRecordedBeforeStart") === "on",
      });
      return apiRequest(`/couples/${encodeURIComponent(coupleId)}/care/sessions`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(data),
      });
    });
    if (saved) form.reset();
  }

  async function saveAppointment(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    const values = new FormData(form);
    const saved = await runSave(() => {
      const data = appointmentCreateSchema.parse(Object.fromEntries(values.entries()));
      return apiRequest(`/couples/${encodeURIComponent(coupleId)}/care/appointments`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(data),
      });
    });
    if (saved) form.reset();
  }

  async function saveReferral(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    const values = new FormData(form);
    const saved = await runSave(() => {
      const data = referralCreateSchema.parse({
        ...Object.fromEntries(values.entries()),
        investigationsAttached: values.getAll("investigationsAttached").map(String),
      });
      return apiRequest(`/couples/${encodeURIComponent(coupleId)}/care/referrals`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(data),
      });
    });
    if (saved) form.reset();
  }

  async function saveFollowUpVisit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    const values = new FormData(form);
    const saved = await runSave(() => {
      const data = followUpVisitSchema.parse(Object.fromEntries(values.entries()));
      return apiRequest(`/couples/${encodeURIComponent(coupleId)}/care/follow-up-visits`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(data),
      });
    });
    if (saved) {
      form.reset();
      setTreatmentInitiated("NOT_ASKED");
      setPregnancyAchieved("NOT_ASKED");
    }
  }

  async function saveFollowUpPlan(event: FormEvent<HTMLFormElement>, followUpId?: string) {
    event.preventDefault();
    const form = event.currentTarget;
    const values = new FormData(form);
    const saved = await runSave(() => {
      const data = followUpPlanSchema.parse(Object.fromEntries(values.entries()));
      return apiRequest(`/couples/${encodeURIComponent(coupleId)}/care/follow-ups${followUpId ? `/${encodeURIComponent(followUpId)}` : ""}`, {
        method: followUpId ? "PUT" : "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(data),
      });
    });
    if (saved && !followUpId) form.reset();
  }

  async function cancelFollowUp(followUpId: string) {
    await runSave(() => apiRequest(`/couples/${encodeURIComponent(coupleId)}/care/follow-ups/${encodeURIComponent(followUpId)}/cancel`, { method: "PUT" }));
  }

  async function reviewVisit(event: FormEvent<HTMLFormElement>, visitId: string) {
    event.preventDefault();
    const form = event.currentTarget;
    const data = followUpReviewSchema.parse(Object.fromEntries(new FormData(form).entries()));
    await runSave(() => apiRequest(`/couples/${encodeURIComponent(coupleId)}/care/follow-up-visits/${encodeURIComponent(visitId)}/review`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(data),
    }));
  }

  async function updateStatus(
    path: string,
    schema: typeof counsellingSessionStatusSchema | typeof referralStatusUpdateSchema | typeof appointmentStatusSchema,
    event: FormEvent<HTMLFormElement>,
  ) {
    event.preventDefault();
    const form = event.currentTarget;
    const values = new FormData(form);
    await runSave(() => {
      const data = schema.parse(Object.fromEntries(values.entries()));
      return apiRequest(path, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(data),
      });
    });
  }

  async function printReferral(referralId: string) {
    await runSave(async () => {
      const slip = await apiRequest<ReferralSlip>(
        `/couples/${encodeURIComponent(coupleId)}/care/referrals/${encodeURIComponent(referralId)}/slip`,
      );
      setPrintSlip(slip);
    });
  }

  async function markNotificationRead(notificationId: string) {
    await runSave(() =>
      apiRequest(`/care/notifications/${encodeURIComponent(notificationId)}/read`, {
        method: "PUT",
      }),
    );
  }

  const notificationLabel = (code: string) => {
    const translations: Record<string, { en: string; te: string }> = {
      APPOINTMENT_SCHEDULED: { en: "An appointment was scheduled.", te: "అపాయింట్‌మెంట్ షెడ్యూల్ అయింది." },
      REFERRAL_CREATED: { en: "A referral was created.", te: "రిఫరల్ సృష్టించబడింది." },
      FOLLOW_UP_REFERRAL_REQUIRED: { en: "A follow-up visit marked further referral as required.", te: "తదుపరి సందర్శనలో మరింత రిఫరల్ అవసరమని గుర్తించారు." },
    };
    return translations[code]?.[language] ?? code;
  };

  const completedSessions = workflow?.sessions.filter(
    (session) => session.status === "COMPLETED",
  ) ?? [];
  const currentSessions = workflow?.sessions.filter(
    (session) => session.status === "SCHEDULED",
  ) ?? [];
  const sessionHistory = workflow?.sessions.filter(
    (session) => session.status !== "SCHEDULED",
  ) ?? [];
  const completedAppointments = workflow?.appointments.filter(
    (appointment) => appointment.status === "COMPLETED",
  ) ?? [];
  const currentAppointments = workflow?.appointments.filter(
    (appointment) => appointment.status === "SCHEDULED",
  ) ?? [];
  const appointmentHistory = workflow?.appointments.filter(
    (appointment) => appointment.status !== "SCHEDULED",
  ) ?? [];
  const completedReferrals = workflow?.referrals.filter(
    (referral) => referral.status === "OUTCOME_RECORDED",
  ) ?? [];
  const currentReferrals = workflow?.referrals.filter(
    (referral) =>
      referral.status !== "OUTCOME_RECORDED" &&
      referral.status !== "NOT_ATTENDED" &&
      referral.status !== "CANCELLED",
  ) ?? [];
  const referralHistory = workflow?.referrals.filter(
    (referral) =>
      referral.status === "OUTCOME_RECORDED" ||
      referral.status === "NOT_ATTENDED" ||
      referral.status === "CANCELLED",
  ) ?? [];
  const activeFollowUps = workflow?.followUps.filter(
    (item) => item.status !== "COMPLETED" && item.status !== "CANCELLED",
  ) ?? [];
  const followUpHistoryPlans = workflow?.followUps.filter(
    (item) => item.status === "COMPLETED" || item.status === "CANCELLED",
  ) ?? [];
  const hasFollowUpHistory =
    (workflow?.followUpVisits.length ?? 0) > 0 ||
    (workflow?.followUps.some((item) => item.status === "COMPLETED") ?? false);

  return (
    <ManagementLayout
      allowedRoles={["COUNSELLOR", "DOCTOR"]}
      title={{ en: text.title, te: text.title }}
    >
      {({ role }) => (
        <div className="mt-5 space-y-5">
          <div className="noPrint">
            <Link
              href={role === "DOCTOR"
                ? `/app/clinical-cases/${encodeURIComponent(coupleId)}`
                : `/app/my-couples/${encodeURIComponent(coupleId)}`}
              className="inline-flex min-h-11 items-center font-semibold text-[#16724b] hover:underline"
            >
              ← {role === "DOCTOR" ? text.backDoctor : text.back}
            </Link>
            {error && <p role="alert" className="mt-3 rounded-lg bg-red-50 p-3 text-sm text-red-800">{error}</p>}
            {notice && <p role="status" className="mt-3 rounded-lg bg-emerald-50 p-3 text-sm text-emerald-800">{notice}</p>}
          </div>
          {loading && <p role="status">{text.loading}</p>}
          {workflow && (
            <>
              <Card className="noPrint p-5">
                <h2 className="text-xl font-bold text-[#002060]">{text.pathway}</h2>
                <ol className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                  {workflow.pathway.map((step, index) => (
                    <li key={step.code} className="rounded-xl border border-[#002060]/20 p-3">
                      <p className="font-semibold">{index + 1}. {pathwayLabels[step.code]?.[language] ?? step.code}</p>
                      <p className={`mt-1 text-sm ${step.complete ? "text-emerald-800" : "text-slate-600"}`}>
                        {step.complete ? text.completed : text.pending}
                      </p>
                    </li>
                  ))}
                </ol>
              </Card>

              <Card className="noPrint p-5">
                <h2 className="text-xl font-bold text-[#002060]">{text.sessions}</h2>
                {role === "COUNSELLOR" && <form key={workflow.sessions.length} className="mt-4 grid gap-4 sm:grid-cols-2" onSubmit={(event) => void saveSession(event)}>
                  <label className="text-sm font-semibold">{text.category}
                    <select name="category" value={category} onChange={(event) => setCategory(counsellingCategorySchema.parse(event.target.value))} className="mt-1 min-h-11 w-full rounded-lg border border-[#002060]/30 bg-white px-3">
                      {categories.map((item) => <option key={item.value} value={item.value}>{item[language]}</option>)}
                    </select>
                  </label>
                  <label className="text-sm font-semibold">{text.sessionDate}
                    <input name="sessionDate" type="date" required className="mt-1 min-h-11 w-full rounded-lg border border-[#002060]/30 px-3" />
                  </label>
                  <label className="text-sm font-semibold">{text.mode}
                    <select name="mode" className="mt-1 min-h-11 w-full rounded-lg border border-[#002060]/30 bg-white px-3">
                      <option value="IN_PERSON">{text.inPerson}</option><option value="OTHER">{text.other}</option>
                    </select>
                  </label>
                  <label className="text-sm font-semibold">{text.participants}
                    <input name="participants" maxLength={500} className="mt-1 min-h-11 w-full rounded-lg border border-[#002060]/30 px-3" />
                  </label>
                  <label className="flex min-h-11 items-center gap-3 text-sm font-semibold sm:col-span-2">
                    <input name="consentRecordedBeforeStart" type="checkbox" required className="size-5" />
                    {text.consent}
                  </label>
                  <fieldset className="rounded-xl border border-[#002060]/20 p-4 sm:col-span-2">
                    <legend className="px-2 font-semibold">{text.topics}</legend>
                    <div className="grid gap-2 sm:grid-cols-2">
                      {topicCodesByCategory[category].map((code) => (
                        <label key={code} className="flex items-start gap-2 text-sm">
                          <input type="checkbox" name="topics" value={code} className="mt-1 size-4" />
                          {topics[code][language]}
                        </label>
                      ))}
                    </div>
                  </fieldset>
                  <label className="text-sm font-semibold">{text.topicsFreeText}
                    <textarea name="topicsFreeText" rows={2} maxLength={4000} className="mt-1 w-full rounded-lg border border-[#002060]/30 p-3" />
                  </label>
                  <label className="text-sm font-semibold">{text.assessmentNotes}
                    <textarea name="assessmentNotes" rows={2} maxLength={4000} className="mt-1 w-full rounded-lg border border-[#002060]/30 p-3" />
                  </label>
                  <label className="text-sm font-semibold">{text.counsellingProvided}
                    <textarea name="counsellingProvided" rows={2} maxLength={4000} className="mt-1 w-full rounded-lg border border-[#002060]/30 p-3" />
                  </label>
                  <label className="text-sm font-semibold">{text.recommendations}
                    <textarea name="recommendations" rows={2} maxLength={4000} className="mt-1 w-full rounded-lg border border-[#002060]/30 p-3" />
                  </label>
                  <label className="text-sm font-semibold">{text.summaryForCouple}
                    <textarea name="summaryForCouple" rows={2} maxLength={2000} className="mt-1 w-full rounded-lg border border-[#002060]/30 p-3" />
                  </label>
                  <label className="text-sm font-semibold">{text.referralRequired}
                    <select name="referralRequired" defaultValue="NOT_ASKED" className="mt-1 min-h-11 w-full rounded-lg border border-[#002060]/30 bg-white px-3">
                      {yesNoOptions.map((option) => <option key={option.value} value={option.value}>{option[language]}</option>)}
                    </select>
                  </label>
                  <label className="text-sm font-semibold">{text.followUpRequired}
                    <select name="followUpRequired" defaultValue="NOT_ASKED" className="mt-1 min-h-11 w-full rounded-lg border border-[#002060]/30 bg-white px-3">
                      {yesNoOptions.map((option) => <option key={option.value} value={option.value}>{option[language]}</option>)}
                    </select>
                  </label>
                  <label className="text-sm font-semibold">{text.nextAppointmentDate}
                    <input name="nextAppointmentDate" type="date" className="mt-1 min-h-11 w-full rounded-lg border border-[#002060]/30 px-3" />
                  </label>
                  <div className="sm:col-span-2"><Button type="submit">{text.saveSession}</Button></div>
                </form>}
                {currentSessions.length > 0 && (
                  <ul className="mt-6 space-y-3">
                    {currentSessions.map((session) => (
                      <li key={session.id}>
                        <details className="rounded-xl border border-[#002060]/20">
                          <summary className="cursor-pointer list-none p-4">
                            <span className="font-semibold">
                              {optionLabel(categories, session.category, language)} · {dateLabel(session.sessionDate, language)}
                            </span>
                            <span className="mt-1 block text-sm text-slate-600">
                              {text.sessionDetails}
                            </span>
                          </summary>
                          <div className="border-t border-[#002060]/20 p-4">
                            <div className="flex flex-wrap items-center justify-between gap-3">
                              <p className="text-sm text-slate-600">
                                {text.status}: {optionLabel(text.sessionStatuses, session.status, language)}
                              </p>
                              {role === "COUNSELLOR" && (
                                <form className="flex flex-wrap items-center gap-2" onSubmit={(event) => void updateStatus(`/couples/${encodeURIComponent(coupleId)}/care/sessions/${encodeURIComponent(session.id)}/status`, counsellingSessionStatusSchema, event)}>
                                  <label className="sr-only" htmlFor={`session-status-${session.id}`}>{text.status}</label>
                                  <select id={`session-status-${session.id}`} name="status" defaultValue={session.status} className="min-h-10 rounded-lg border border-[#002060]/30 bg-white px-2">
                                    {text.sessionStatuses.map((option) => <option key={option.value} value={option.value}>{option[language]}</option>)}
                                  </select>
                                  <Button type="submit">{text.updateStatus}</Button>
                                </form>
                              )}
                            </div>
                            <dl className="mt-4 grid gap-3 text-sm sm:grid-cols-2">
                              <div><dt className="font-semibold">{text.mode}</dt><dd className="mt-1 text-slate-700">{session.mode === "IN_PERSON" ? text.inPerson : text.other}</dd></div>
                              <div><dt className="font-semibold">{text.participants}</dt><dd className="mt-1 whitespace-pre-wrap text-slate-700">{session.participants ?? text.notRecorded}</dd></div>
                              <div><dt className="font-semibold">{text.consentRecorded}</dt><dd className="mt-1 text-slate-700">{session.consentRecordedBeforeStart ? text.completed : text.no}</dd></div>
                              <div><dt className="font-semibold">{text.nextAppointmentDate}</dt><dd className="mt-1 text-slate-700">{session.nextAppointmentDate ? dateLabel(session.nextAppointmentDate, language) : text.notRecorded}</dd></div>
                            </dl>
                            <div className="mt-4 space-y-3 text-sm">
                              <div><p className="font-semibold">{text.topics}</p><p className="mt-1 whitespace-pre-wrap text-slate-700">{session.topics.map((topic) => topics[topic as CounsellingTopicCode]?.[language] ?? topic).join(", ") || text.notRecorded}</p></div>
                              <div><p className="font-semibold">{text.topicsFreeText}</p><p className="mt-1 whitespace-pre-wrap text-slate-700">{session.topicsFreeText ?? text.notRecorded}</p></div>
                              <div><p className="font-semibold">{text.assessmentNotes}</p><p className="mt-1 whitespace-pre-wrap text-slate-700">{session.assessmentNotes ?? text.notRecorded}</p></div>
                              <div><p className="font-semibold">{text.counsellingProvided}</p><p className="mt-1 whitespace-pre-wrap text-slate-700">{session.counsellingProvided ?? text.notRecorded}</p></div>
                              <div><p className="font-semibold">{text.recommendations}</p><p className="mt-1 whitespace-pre-wrap text-slate-700">{session.recommendations ?? text.notRecorded}</p></div>
                              <div><p className="font-semibold">{text.summaryForCouple}</p><p className="mt-1 whitespace-pre-wrap text-slate-700">{session.summaryForCouple ?? text.notRecorded}</p></div>
                              <div><p className="font-semibold">{text.referralRequired}</p><p className="mt-1 text-slate-700">{optionLabel(yesNoOptions, session.referralRequired, language)}</p></div>
                              <div><p className="font-semibold">{text.followUpRequired}</p><p className="mt-1 text-slate-700">{optionLabel(yesNoOptions, session.followUpRequired, language)}</p></div>
                            </div>
                            <p className="mt-4 text-xs text-slate-500">{new Date(session.createdAt).toLocaleString(language === "en" ? "en" : "te-IN")}</p>
                          </div>
                        </details>
                      </li>
                    ))}
                  </ul>
                )}
                {workflow.sessions.length === 0 && (
                  <p className="mt-6 text-sm text-slate-600">{text.noSessions}</p>
                )}
                {completedSessions.length > 0 && (
                  <HistoryDisclosure label={text.history}>
                    <ul className="space-y-3">
                      {sessionHistory.map((session) => (
                        <li key={session.id}>
                          <details className="rounded-xl border border-[#002060]/20">
                            <summary className="cursor-pointer list-none p-4">
                              <span className="font-semibold">
                                {optionLabel(categories, session.category, language)} · {dateLabel(session.sessionDate, language)}
                              </span>
                              <span className="mt-1 block text-sm text-slate-600">
                                {text.sessionDetails}
                              </span>
                            </summary>
                            <div className="border-t border-[#002060]/20 p-4">
                              <div className="flex flex-wrap items-center justify-between gap-3">
                                <p className="text-sm text-slate-600">
                                  {text.status}: {optionLabel(text.sessionStatuses, session.status, language)}
                                </p>
                                {role === "COUNSELLOR" && (
                                  <form className="flex flex-wrap items-center gap-2" onSubmit={(event) => void updateStatus(`/couples/${encodeURIComponent(coupleId)}/care/sessions/${encodeURIComponent(session.id)}/status`, counsellingSessionStatusSchema, event)}>
                                    <label className="sr-only" htmlFor={`history-session-status-${session.id}`}>{text.status}</label>
                                    <select id={`history-session-status-${session.id}`} name="status" defaultValue={session.status} className="min-h-10 rounded-lg border border-[#002060]/30 bg-white px-2">
                                      {text.sessionStatuses.map((option) => <option key={option.value} value={option.value}>{option[language]}</option>)}
                                    </select>
                                    <Button type="submit">{text.updateStatus}</Button>
                                  </form>
                                )}
                              </div>
                              <dl className="mt-4 grid gap-3 text-sm sm:grid-cols-2">
                                <div><dt className="font-semibold">{text.mode}</dt><dd className="mt-1 text-slate-700">{session.mode === "IN_PERSON" ? text.inPerson : text.other}</dd></div>
                                <div><dt className="font-semibold">{text.participants}</dt><dd className="mt-1 whitespace-pre-wrap text-slate-700">{session.participants ?? text.notRecorded}</dd></div>
                                <div><dt className="font-semibold">{text.consentRecorded}</dt><dd className="mt-1 text-slate-700">{session.consentRecordedBeforeStart ? text.completed : text.no}</dd></div>
                                <div><dt className="font-semibold">{text.nextAppointmentDate}</dt><dd className="mt-1 text-slate-700">{session.nextAppointmentDate ? dateLabel(session.nextAppointmentDate, language) : text.notRecorded}</dd></div>
                              </dl>
                              <div className="mt-4 space-y-3 text-sm">
                                <div><p className="font-semibold">{text.topics}</p><p className="mt-1 whitespace-pre-wrap text-slate-700">{session.topics.map((topic) => topics[topic as CounsellingTopicCode]?.[language] ?? topic).join(", ") || text.notRecorded}</p></div>
                                <div><p className="font-semibold">{text.topicsFreeText}</p><p className="mt-1 whitespace-pre-wrap text-slate-700">{session.topicsFreeText ?? text.notRecorded}</p></div>
                                <div><p className="font-semibold">{text.assessmentNotes}</p><p className="mt-1 whitespace-pre-wrap text-slate-700">{session.assessmentNotes ?? text.notRecorded}</p></div>
                                <div><p className="font-semibold">{text.counsellingProvided}</p><p className="mt-1 whitespace-pre-wrap text-slate-700">{session.counsellingProvided ?? text.notRecorded}</p></div>
                                <div><p className="font-semibold">{text.recommendations}</p><p className="mt-1 whitespace-pre-wrap text-slate-700">{session.recommendations ?? text.notRecorded}</p></div>
                                <div><p className="font-semibold">{text.summaryForCouple}</p><p className="mt-1 whitespace-pre-wrap text-slate-700">{session.summaryForCouple ?? text.notRecorded}</p></div>
                                <div><p className="font-semibold">{text.referralRequired}</p><p className="mt-1 text-slate-700">{optionLabel(yesNoOptions, session.referralRequired, language)}</p></div>
                                <div><p className="font-semibold">{text.followUpRequired}</p><p className="mt-1 text-slate-700">{optionLabel(yesNoOptions, session.followUpRequired, language)}</p></div>
                              </div>
                              <p className="mt-4 text-xs text-slate-500">{new Date(session.createdAt).toLocaleString(language === "en" ? "en" : "te-IN")}</p>
                            </div>
                          </details>
                        </li>
                      ))}
                    </ul>
                  </HistoryDisclosure>
                )}
              </Card>

              <div className="noPrint grid gap-5 lg:grid-cols-2">
                <Card className="p-5">
                  <h2 className="text-xl font-bold text-[#002060]">{text.appointments}</h2>
                  {(role === "COUNSELLOR" || role === "DOCTOR") && <form key={workflow.appointments.length} className="mt-4 grid gap-3" onSubmit={(event) => void saveAppointment(event)}>
                    <label className="text-sm font-semibold">{text.appointmentDate}<input name="appointmentDate" type="date" required className="mt-1 min-h-11 w-full rounded-lg border border-[#002060]/30 px-3" /></label>
                    <label className="text-sm font-semibold">{text.purpose}<input name="purpose" maxLength={500} className="mt-1 min-h-11 w-full rounded-lg border border-[#002060]/30 px-3" /></label>
                    <label className="text-sm font-semibold">{text.location}<input name="location" maxLength={500} className="mt-1 min-h-11 w-full rounded-lg border border-[#002060]/30 px-3" /></label>
                    <Button type="submit">{text.scheduleAppointment}</Button>
                  </form>}
                  {currentAppointments.length > 0 && <ul className="mt-4 space-y-2">
                    {currentAppointments.map((appointment) => (
                      <li key={appointment.id} className="rounded-lg border border-[#002060]/20 p-3">
                        <p className="font-semibold">{dateLabel(appointment.appointmentDate, language)} · {appointment.purpose ?? ""}</p>
                        <p className="text-sm text-slate-600">{appointment.location ?? ""}</p>
                        <p className="mt-1 text-xs text-slate-500">{text.recordedBy}: {appointment.createdBy?.person?.name ?? appointment.createdBy?.username ?? appointment.createdByUserId ?? (language === "en" ? "Not recorded" : "నమోదు కాలేదు")} · {new Date(appointment.createdAt).toLocaleString(language === "en" ? "en" : "te-IN")}</p>
                        {role === "COUNSELLOR" ? (
                          <form className="mt-2 flex gap-2" onSubmit={(event) => void updateStatus(`/couples/${encodeURIComponent(coupleId)}/care/appointments/${encodeURIComponent(appointment.id)}/status`, appointmentStatusSchema, event)}>
                            <select name="status" defaultValue={appointment.status} aria-label={text.status} className="min-h-10 rounded-lg border border-[#002060]/30 bg-white px-2">
                              {appointmentStatuses.map((option) => <option key={option.value} value={option.value}>{option[language]}</option>)}
                            </select>
                            <Button type="submit">{text.updateStatus}</Button>
                          </form>
                        ) : <p className="mt-2 text-sm text-slate-600">{text.status}: {optionLabel(appointmentStatuses, appointment.status, language)}</p>}
                      </li>
                    ))}
                  </ul>}
                  {completedAppointments.length > 0 && (
                    <HistoryDisclosure label={text.history}>
                      <ul className="space-y-2">
                        {appointmentHistory.map((appointment) => (
                          <li key={appointment.id} className="rounded-lg border border-[#002060]/20 p-3">
                            <p className="font-semibold">{dateLabel(appointment.appointmentDate, language)} · {appointment.purpose ?? ""}</p>
                            <p className="text-sm text-slate-600">{appointment.location ?? ""}</p>
                            <p className="mt-1 text-xs text-slate-500">{text.recordedBy}: {appointment.createdBy?.person?.name ?? appointment.createdBy?.username ?? appointment.createdByUserId ?? (language === "en" ? "Not recorded" : "నమోదు కాలేదు")} · {new Date(appointment.createdAt).toLocaleString(language === "en" ? "en" : "te-IN")}</p>
                            {role === "COUNSELLOR" ? (
                              <form className="mt-2 flex gap-2" onSubmit={(event) => void updateStatus(`/couples/${encodeURIComponent(coupleId)}/care/appointments/${encodeURIComponent(appointment.id)}/status`, appointmentStatusSchema, event)}>
                                <select name="status" defaultValue={appointment.status} aria-label={text.status} className="min-h-10 rounded-lg border border-[#002060]/30 bg-white px-2">
                                  {appointmentStatuses.map((option) => <option key={option.value} value={option.value}>{option[language]}</option>)}
                                </select>
                                <Button type="submit">{text.updateStatus}</Button>
                              </form>
                            ) : <p className="mt-2 text-sm text-slate-600">{text.status}: {optionLabel(appointmentStatuses, appointment.status, language)}</p>}
                          </li>
                        ))}
                      </ul>
                    </HistoryDisclosure>
                  )}
                </Card>

                <Card className="p-5">
                  <h2 className="text-xl font-bold text-[#002060]">{text.referrals}</h2>
                  <form key={workflow.referrals.length} className="mt-4 grid gap-3" onSubmit={(event) => void saveReferral(event)}>
                    <label className="text-sm font-semibold">{text.referralDate}<input name="referralDate" type="date" required className="mt-1 min-h-11 w-full rounded-lg border border-[#002060]/30 px-3" /></label>
                    <label className="text-sm font-semibold">{text.referredTo}<input name="referredTo" maxLength={256} className="mt-1 min-h-11 w-full rounded-lg border border-[#002060]/30 px-3" /></label>
                    <label className="text-sm font-semibold">{text.specialistType}
                      <select name="specialistType" className="mt-1 min-h-11 w-full rounded-lg border border-[#002060]/30 bg-white px-3">
                        {specialistOptions.map((option) => <option key={option.value} value={option.value}>{option[language]}</option>)}
                      </select>
                    </label>
                    <label className="text-sm font-semibold">{text.hospital}<input name="hospitalInstitution" required minLength={2} maxLength={256} className="mt-1 min-h-11 w-full rounded-lg border border-[#002060]/30 px-3" /></label>
                    <label className="text-sm font-semibold">{text.reason}<textarea name="reason" required minLength={2} maxLength={2000} rows={2} className="mt-1 w-full rounded-lg border border-[#002060]/30 p-3" /></label>
                    <label className="text-sm font-semibold">{text.priority}
                      <select name="priority" className="mt-1 min-h-11 w-full rounded-lg border border-[#002060]/30 bg-white px-3">
                        {priorityOptions.map((option) => <option key={option.value} value={option.value}>{option[language]}</option>)}
                      </select>
                    </label>
                    <label className="text-sm font-semibold">{text.appointmentDate}<input name="appointmentDate" type="date" className="mt-1 min-h-11 w-full rounded-lg border border-[#002060]/30 px-3" /></label>
                    {workflow.investigations.length > 0 && (
                      <fieldset className="rounded-lg border border-[#002060]/20 p-3">
                        <legend className="px-1 text-sm font-semibold">{text.attachTests}</legend>
                        {workflow.investigations.map((investigation) => (
                          <label key={investigation.id} className="flex items-start gap-2 py-1 text-sm">
                            <input type="checkbox" name="investigationsAttached" value={investigation.id} className="mt-1 size-4" />
                            {investigation.testName} · {investigation.status.replaceAll("_", " ")}
                          </label>
                        ))}
                      </fieldset>
                    )}
                    <Button type="submit">{text.createReferral}</Button>
                  </form>
                  {currentReferrals.length > 0 && <ul className="mt-4 space-y-4">
                    {currentReferrals.map((referral) => (
                      <li key={referral.id} className="rounded-xl border border-[#002060]/20 p-4">
                        <p className="font-semibold">{referral.referralId} · {dateLabel(referral.referralDate, language)}</p>
                        <p className="mt-1 text-sm">{referral.hospitalInstitution} · {optionLabel(priorityOptions, referral.priority, language)}</p>
                        <p className="mt-1 text-sm text-slate-600">{referral.reason}</p>
                        <div className="mt-3 flex flex-wrap gap-2">
                          <Button type="button" onClick={() => void printReferral(referral.id)}>{text.referralSlip}</Button>
                          <form className="flex flex-wrap gap-2" onSubmit={(event) => void updateStatus(`/couples/${encodeURIComponent(coupleId)}/care/referrals/${encodeURIComponent(referral.id)}/status`, referralStatusUpdateSchema, event)}>
                            <select name="status" defaultValue={referral.status} aria-label={text.status} className="min-h-10 rounded-lg border border-[#002060]/30 bg-white px-2">
                              {text.referralStatuses.map((option) => <option key={option.value} value={option.value}>{option[language]}</option>)}
                            </select>
                            <input name="outcome" maxLength={2000} aria-label={text.referralOutcomeInput} placeholder={text.referralOutcomeInput} className="min-h-10 min-w-36 rounded-lg border border-[#002060]/30 px-2" />
                            <input name="followUpNotes" maxLength={2000} aria-label={text.referralFollowUpInput} placeholder={text.referralFollowUpInput} className="min-h-10 min-w-36 rounded-lg border border-[#002060]/30 px-2" />
                            <Button type="submit">{text.updateStatus}</Button>
                          </form>
                        </div>
                        <ol className="mt-3 space-y-1 text-xs text-slate-600">
                          {referral.statusHistory.map((item, index) => <li key={`${referral.id}-${index}`}>{optionLabel(text.referralStatuses, item.status, language)} · {new Date(item.changedAt).toLocaleString(language === "en" ? "en" : "te-IN")}{item.note ? ` · ${item.note}` : ""}</li>)}
                        </ol>
                      </li>
                    ))}
                  </ul>}
                  {completedReferrals.length > 0 && (
                    <HistoryDisclosure label={text.history}>
                      <ul className="space-y-4">
                        {referralHistory.map((referral) => (
                          <li key={referral.id} className="rounded-xl border border-[#002060]/20 p-4">
                            <p className="font-semibold">{referral.referralId} · {dateLabel(referral.referralDate, language)}</p>
                            <p className="mt-1 text-sm">{referral.hospitalInstitution} · {optionLabel(priorityOptions, referral.priority, language)}</p>
                            <p className="mt-1 text-sm text-slate-600">{referral.reason}</p>
                            <div className="mt-3 flex flex-wrap gap-2">
                              <Button type="button" onClick={() => void printReferral(referral.id)}>{text.referralSlip}</Button>
                              <form className="flex flex-wrap gap-2" onSubmit={(event) => void updateStatus(`/couples/${encodeURIComponent(coupleId)}/care/referrals/${encodeURIComponent(referral.id)}/status`, referralStatusUpdateSchema, event)}>
                                <select name="status" defaultValue={referral.status} aria-label={text.status} className="min-h-10 rounded-lg border border-[#002060]/30 bg-white px-2">
                                  {text.referralStatuses.map((option) => <option key={option.value} value={option.value}>{option[language]}</option>)}
                                </select>
                                <input name="outcome" maxLength={2000} aria-label={text.referralOutcomeInput} placeholder={text.referralOutcomeInput} className="min-h-10 min-w-36 rounded-lg border border-[#002060]/30 px-2" />
                                <input name="followUpNotes" maxLength={2000} aria-label={text.referralFollowUpInput} placeholder={text.referralFollowUpInput} className="min-h-10 min-w-36 rounded-lg border border-[#002060]/30 px-2" />
                                <Button type="submit">{text.updateStatus}</Button>
                              </form>
                            </div>
                            <ol className="mt-3 space-y-1 text-xs text-slate-600">
                              {referral.statusHistory.map((item, index) => <li key={`${referral.id}-${index}`}>{optionLabel(text.referralStatuses, item.status, language)} · {new Date(item.changedAt).toLocaleString(language === "en" ? "en" : "te-IN")}{item.note ? ` · ${item.note}` : ""}</li>)}
                            </ol>
                          </li>
                        ))}
                      </ul>
                    </HistoryDisclosure>
                  )}
                </Card>
              </div>

              <Card className="noPrint p-5">
                <h2 className="text-xl font-bold text-[#002060]">{text.followUp}</h2>
                {role === "DOCTOR" && (
                  <>
                    <form className="mt-4 grid gap-3 sm:grid-cols-2" onSubmit={(event) => void saveFollowUpPlan(event)}>
                      <label className="text-sm font-semibold">{text.visitDate}<input name="dueDate" type="date" required className="mt-1 min-h-11 w-full rounded-lg border border-[#002060]/30 px-3" /></label>
                      <label className="text-sm font-semibold">{text.followUpReason}<input name="reason" required maxLength={1000} className="mt-1 min-h-11 w-full rounded-lg border border-[#002060]/30 px-3" /></label>
                      <label className="text-sm font-semibold">{text.followUpType}<select name="type" defaultValue="CLINICAL" className="mt-1 min-h-11 w-full rounded-lg border border-[#002060]/30 bg-white px-3">
                        <option value="CLINICAL">{language === "en" ? "Clinical" : "వైద్య"}</option><option value="COUNSELLING">{language === "en" ? "Counselling" : "కౌన్సెలింగ్"}</option><option value="INVESTIGATION">{language === "en" ? "Investigation" : "పరీక్షలు"}</option><option value="REFERRAL">{language === "en" ? "Referral" : "రిఫరల్"}</option>
                      </select></label>
                      <label className="text-sm font-semibold">{text.followUpPriority}<select name="priority" defaultValue="ROUTINE" className="mt-1 min-h-11 w-full rounded-lg border border-[#002060]/30 bg-white px-3">
                        <option value="ROUTINE">{language === "en" ? "Routine" : "సాధారణం"}</option><option value="SOON">{language === "en" ? "Soon" : "త్వరలో"}</option><option value="URGENT">{language === "en" ? "Urgent" : "అత్యవసరం"}</option>
                      </select></label>
                      <label className="text-sm font-semibold sm:col-span-2">{text.instructions}<textarea name="instructions" maxLength={2000} className="mt-1 min-h-20 w-full rounded-lg border border-[#002060]/30 p-3" /></label>
                      <div><Button type="submit">{text.saveFollowUp}</Button></div>
                    </form>
                    <ul className="mt-5 space-y-3">
                      {activeFollowUps.map((item) => <li key={item.id} className="rounded-lg border border-[#002060]/20 p-3">
                        <p className="text-sm font-semibold">{dateLabel(item.dueDate, language)} · {item.type} · {item.priority} · {item.status}</p>
                        <p className="mt-1 text-sm">{item.reason ?? "—"}</p>
                        {item.instructions && <p className="mt-1 text-sm text-slate-600">{item.instructions}</p>}
                        <p className="mt-1 text-xs text-slate-500">{text.recordedBy}: {item.createdBy?.person?.name ?? item.createdBy?.username ?? item.createdByUserId ?? "—"}{item.updatedBy ? ` · ${text.updatedBy}: ${item.updatedBy.person?.name ?? item.updatedBy.username}` : ""}</p>
                        {item.status !== "CANCELLED" && item.status !== "COMPLETED" && <div className="mt-2 flex flex-wrap gap-2">
                          <form className="grid flex-1 gap-2 sm:grid-cols-2" onSubmit={(event) => void saveFollowUpPlan(event, item.id)}>
                            <input name="dueDate" type="date" aria-label={text.visitDate} defaultValue={item.dueDate} className="min-h-10 rounded-lg border border-[#002060]/30 px-2" />
                            <input name="reason" aria-label={text.followUpReason} defaultValue={item.reason ?? ""} className="min-h-10 rounded-lg border border-[#002060]/30 px-2" />
                            <select name="type" aria-label={text.followUpType} defaultValue={item.type} className="min-h-10 rounded-lg border border-[#002060]/30 bg-white px-2"><option value="CLINICAL">Clinical</option><option value="COUNSELLING">Counselling</option><option value="INVESTIGATION">Investigation</option><option value="REFERRAL">Referral</option></select>
                            <select name="priority" aria-label={text.followUpPriority} defaultValue={item.priority} className="min-h-10 rounded-lg border border-[#002060]/30 bg-white px-2"><option value="ROUTINE">Routine</option><option value="SOON">Soon</option><option value="URGENT">Urgent</option></select>
                            <input name="instructions" aria-label={text.instructions} defaultValue={item.instructions ?? ""} className="min-h-10 rounded-lg border border-[#002060]/30 px-2 sm:col-span-2" />
                            <Button type="submit">{text.saveFollowUp}</Button>
                          </form>
                          <Button type="button" onClick={() => void cancelFollowUp(item.id)}>{text.cancelFollowUp}</Button>
                        </div>}
                      </li>)}
                    </ul>
                  </>
                )}
                {role === "COUNSELLOR" && <ol className="mt-4 space-y-2" aria-label={language === "en" ? "Active follow-ups" : "సక్రియ తదుపరి సందర్శనలు"}>
                  {activeFollowUps.map((item) => <li key={item.id} className="rounded-lg border border-[#002060]/20 p-3 text-sm">
                    <p className="font-semibold">{dateLabel(item.dueDate, language)} · {item.type} · {item.priority} · {item.status}</p>
                    {item.reason && <p className="mt-1">{item.reason}</p>}
                    {item.instructions && <p className="mt-1 text-slate-600">{text.instructions}: {item.instructions}</p>}
                    <p className="mt-1 text-xs text-slate-500">{text.recordedBy}: {item.createdBy?.person?.name ?? item.createdBy?.username ?? item.createdByUserId ?? "—"}{item.updatedBy ? ` · ${text.updatedBy}: ${item.updatedBy.person?.name ?? item.updatedBy.username}` : ""}</p>
                  </li>)}
                </ol>}
                {workflow.overdueFollowUps.length > 0 && (
                  <div className="mt-3 rounded-lg border border-amber-300 bg-amber-50 p-3">
                    <h3 className="font-semibold">{text.overdue}</h3>
                    <ul className="mt-2 list-inside list-disc text-sm">
                      {workflow.overdueFollowUps.map((item) => <li key={item.id}>{dateLabel(item.dueDate, language)} · {item.status}</li>)}
                    </ul>
                  </div>
                )}
                {workflow.overdueFollowUps.length === 0 && <p className="mt-3 text-sm text-slate-600">{text.noOverdue}</p>}
                {role === "COUNSELLOR" && (
                  <form key={workflow.followUpVisits.length} className="mt-4 grid gap-3 sm:grid-cols-2" onSubmit={(event) => void saveFollowUpVisit(event)}>
                    <label className="text-sm font-semibold">{text.visitDate}<input name="visitDate" type="date" required className="mt-1 min-h-11 w-full rounded-lg border border-[#002060]/30 px-3" /></label>
                    <label className="text-sm font-semibold">{text.contactStatus}<select name="contactStatus" defaultValue="" className="mt-1 min-h-11 w-full rounded-lg border border-[#002060]/30 bg-white px-3"><option value="">{language === "en" ? "Not recorded" : "నమోదు కాలేదు"}</option><option value="REACHED">{language === "en" ? "Reached" : "సంప్రదించారు"}</option><option value="UNREACHABLE">{language === "en" ? "Unreachable" : "సంప్రదించలేకపోయారు"}</option><option value="CALL_BACK_REQUESTED">{language === "en" ? "Callback requested" : "తిరిగి కాల్ చేయమన్నారు"}</option></select></label>
                    <label className="text-sm font-semibold">{text.chooseDueFollowUp}
                      <select name="followUpId" className="mt-1 min-h-11 w-full rounded-lg border border-[#002060]/30 bg-white px-3">
                        <option value="">{language === "en" ? "No scheduled visit" : "షెడ్యూల్ చేసిన సందర్శన లేదు"}</option>
                        {workflow.followUps.filter((item) => !item.completedAt && item.status !== "CANCELLED").map((item) => <option key={item.id} value={item.id}>{dateLabel(item.dueDate, language)} · {item.status}</option>)}
                      </select>
                    </label>
                    {[
                      ["coupleAttended", text.coupleAttended],
                      ["investigationsCompleted", text.investigationsCompleted],
                      ["specialistConsultation", text.specialistConsultation],
                      ["treatmentInitiated", text.treatmentInitiated],
                      ["pregnancyAchieved", text.pregnancyAchieved],
                      ["furtherReferralRequired", text.furtherReferralRequired],
                    ].map(([name, label]) => (
                      <label key={name} className="text-sm font-semibold">{label}
                        <select
                          name={name}
                          defaultValue="NOT_ASKED"
                          onChange={(event) => {
                            if (name === "treatmentInitiated") setTreatmentInitiated(event.target.value);
                            if (name === "pregnancyAchieved") setPregnancyAchieved(event.target.value);
                          }}
                          className="mt-1 min-h-11 w-full rounded-lg border border-[#002060]/30 bg-white px-3"
                        >
                          {yesNoOptions.map((option) => <option key={option.value} value={option.value}>{option[language]}</option>)}
                        </select>
                      </label>
                    ))}
                    <label className="text-sm font-semibold sm:col-span-2">{text.progress}<textarea name="progress" maxLength={2000} className="mt-1 min-h-20 w-full rounded-lg border border-[#002060]/30 p-3" /></label>
                    <label className="text-sm font-semibold">{text.treatmentDate}<input name="treatmentInitiationDate" type="date" required={treatmentInitiated === "YES"} className="mt-1 min-h-11 w-full rounded-lg border border-[#002060]/30 px-3" /></label>
                    <label className="text-sm font-semibold">{text.treatmentType}<input name="treatmentTypeText" maxLength={500} required={treatmentInitiated === "YES"} aria-describedby="treatment-guidance" className="mt-1 min-h-11 w-full rounded-lg border border-[#002060]/30 px-3" /><span id="treatment-guidance" className="mt-1 block text-xs font-normal text-slate-600">{text.treatmentHint}</span></label>
                    <label className="text-sm font-semibold">{text.treatmentFacility}<input name="treatmentFacility" maxLength={256} className="mt-1 min-h-11 w-full rounded-lg border border-[#002060]/30 px-3" /></label>
                    <label className="text-sm font-semibold">{text.pregnancyDate}<input name="pregnancyAchievedDate" type="date" required={pregnancyAchieved === "YES"} className="mt-1 min-h-11 w-full rounded-lg border border-[#002060]/30 px-3" /></label>
                    <label className="text-sm font-semibold">{text.pregnancyConfirmation}<input name="pregnancyConfirmation" maxLength={500} required={pregnancyAchieved === "YES"} className="mt-1 min-h-11 w-full rounded-lg border border-[#002060]/30 px-3" /></label>
                    <label className="text-sm font-semibold">{text.pregnancyOutcome}
                      <select name="pregnancyOutcome" defaultValue="" className="mt-1 min-h-11 w-full rounded-lg border border-[#002060]/30 bg-white px-3">
                        <option value="">{language === "en" ? "Not recorded" : "నమోదు కాలేదు"}</option>
                        {outcomeOptions.map((option) => <option key={option.value} value={option.value}>{option[language]}</option>)}
                      </select>
                    </label>
                    <div className="sm:col-span-2"><Button type="submit">{text.completeVisit}</Button></div>
                  </form>
                )}
                {hasFollowUpHistory && (
                  <HistoryDisclosure label={text.history}>
                    {role === "DOCTOR" && (
                      <ul className="space-y-3">
                        {followUpHistoryPlans.map((item) => <li key={item.id} className="rounded-lg border border-[#002060]/20 p-3">
                          <p className="text-sm font-semibold">{dateLabel(item.dueDate, language)} · {item.type} · {item.priority} · {item.status}</p>
                          <p className="mt-1 text-sm">{item.reason ?? "—"}</p>
                          {item.instructions && <p className="mt-1 text-sm text-slate-600">{item.instructions}</p>}
                          <p className="mt-1 text-xs text-slate-500">{text.recordedBy}: {item.createdBy?.person?.name ?? item.createdBy?.username ?? item.createdByUserId ?? "—"}{item.updatedBy ? ` · ${text.updatedBy}: ${item.updatedBy.person?.name ?? item.updatedBy.username}` : ""}</p>
                        </li>)}
                      </ul>
                    )}
                    {role === "COUNSELLOR" && (
                      <ol className="space-y-2" aria-label={language === "en" ? "Follow-up history" : "తదుపరి సందర్శన చరిత్ర"}>
                        {followUpHistoryPlans.map((item) => <li key={item.id} className="rounded-lg border border-[#002060]/20 p-3 text-sm">
                          <p className="font-semibold">{dateLabel(item.dueDate, language)} · {item.type} · {item.priority} · {item.status}</p>
                          {item.reason && <p className="mt-1">{item.reason}</p>}
                          {item.instructions && <p className="mt-1 text-slate-600">{text.instructions}: {item.instructions}</p>}
                          <p className="mt-1 text-xs text-slate-500">{text.recordedBy}: {item.createdBy?.person?.name ?? item.createdBy?.username ?? item.createdByUserId ?? "—"}{item.updatedBy ? ` · ${text.updatedBy}: ${item.updatedBy.person?.name ?? item.updatedBy.username}` : ""}</p>
                        </li>)}
                      </ol>
                    )}
                    <ol className="mt-3 space-y-2">
                      {workflow.followUpVisits.map((visit) => (
                        <li key={visit.id} className="rounded-lg border border-[#002060]/20 p-3 text-sm">
                          {dateLabel(visit.visitDate, language)} · {text.coupleAttended}: {optionLabel(yesNoOptions, visit.coupleAttended, language)}
                          {visit.contactStatus && <span className="ml-2">· {text.contactStatus}: {visit.contactStatus}</span>}
                          <p className="mt-1 text-xs text-slate-500">
                            {text.recordedBy}: {visit.createdBy?.person?.name ?? visit.createdBy?.username ?? visit.createdByUserId ?? (language === "en" ? "Not recorded" : "నమోదు కాలేదు")} · {new Date(visit.createdAt).toLocaleString(language === "en" ? "en" : "te-IN")}
                          </p>
                          {visit.pregnancyAchieved === "YES" && <span className="ml-2 font-semibold text-emerald-800">{text.pregnancyAchieved}: {optionLabel(outcomeOptions, visit.pregnancyOutcome ?? "ONGOING", language)}</span>}
                          {visit.progress && <p className="mt-1">{text.progress}: {visit.progress}</p>}
                          {visit.clinicalRemarks && <p className="mt-1">{text.doctorRemarks}: {visit.clinicalRemarks}</p>}
                          {role === "DOCTOR" && <form className="mt-3 flex flex-wrap gap-2" onSubmit={(event) => void reviewVisit(event, visit.id)}><input name="clinicalRemarks" aria-label={text.doctorRemarks} defaultValue={visit.clinicalRemarks ?? ""} maxLength={2000} className="min-h-10 min-w-56 flex-1 rounded-lg border border-[#002060]/30 px-3" /><Button type="submit">{text.reviewUpdate}</Button></form>}
                        </li>
                      ))}
                    </ol>
                  </HistoryDisclosure>
                )}
                <h3 className="mt-6 font-semibold">{text.pregnancyRecords}</h3>
                {workflow.pregnancyOutcomes.length === 0 ? <p className="mt-2 text-sm text-slate-600">{text.noPregnancies}</p> : (
                  <ul className="mt-2 space-y-2">
                    {workflow.pregnancyOutcomes.map((pregnancy) => <li key={pregnancy.id} className="rounded-lg border border-emerald-200 bg-emerald-50 p-3 text-sm">{optionLabel(outcomeOptions, pregnancy.outcome, language)} · {pregnancy.achievedDate ? dateLabel(pregnancy.achievedDate, language) : ""}</li>)}
                  </ul>
                )}
              </Card>

              <Card className="noPrint p-5">
                <h2 className="text-xl font-bold text-[#002060]">{text.notifications}</h2>
                {notifications.length === 0 ? <p className="mt-2 text-sm text-slate-600">{text.noNotifications}</p> : (
                  <ul className="mt-3 space-y-2">
                    {notifications.map((notification) => (
                      <li key={notification.id} className={`flex flex-wrap items-center justify-between gap-3 rounded-lg border p-3 ${notification.readAt ? "border-[#002060]/20" : "border-teal-300 bg-teal-50"}`}>
                        <span className="text-sm">{notificationLabel(notification.bodyCode)}</span>
                        {!notification.readAt && <Button type="button" onClick={() => void markNotificationRead(notification.id)}>{text.markRead}</Button>}
                      </li>
                    ))}
                  </ul>
                )}
              </Card>
            </>
          )}

          {printSlip && (
            <section className={`${styles.printArea} ${styles.printOnly}`}>
              <h1>{language === "en" ? "Referral slip" : "రిఫరల్ స్లిప్"}</h1>
              <p>{language === "en" ? "Couple ID" : "దంపతుల ఐడీ"}: {printSlip.couple.coupleId}</p>
              <p>{language === "en" ? "Referral ID" : "రిఫరల్ ఐడీ"}: {printSlip.referralId}</p>
              <p>{language === "en" ? "PHC" : "పీహెచ్‌సీ"}: {printSlip.couple.phc.code} — {printSlip.couple.phc.name}</p>
              <p>{text.referralDate}: {dateLabel(printSlip.referralDate, language)}</p>
              <p>{text.referredTo}: {printSlip.referredTo ?? "—"}</p>
              <p>{text.specialistType}: {optionLabel(specialistOptions, printSlip.specialistType, language)}</p>
              <p>{text.hospital}: {printSlip.hospitalInstitution}</p>
              <p>{text.reason}: {printSlip.reason}</p>
              <p>{text.priority}: {optionLabel(priorityOptions, printSlip.priority, language)}</p>
              <p>{text.appointmentDate}: {printSlip.appointmentDate ? dateLabel(printSlip.appointmentDate, language) : "—"}</p>
            </section>
          )}
        </div>
      )}
    </ManagementLayout>
  );
}

export default function CareWorkflowPage() {
  return (
    <Suspense fallback={<div aria-hidden="true" className="min-h-32" />}>
      <CareWorkflowContent />
    </Suspense>
  );
}
