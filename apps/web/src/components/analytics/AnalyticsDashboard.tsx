"use client";

import { useEffect, useMemo, useState, type FormEvent } from "react";
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Line,
  LineChart,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import {
  type AnalyticsDashboard as DashboardData,
  type AnalyticsFilterOptions,
  type AnalyticsFilter,
  type AnalyticsRegisterPage,
  type AnnouncementResponse,
  type AnnouncementCreate,
} from "@santhana/validation";
import { useLanguage } from "@/components/LanguageProvider";
import { ChartsWrapper } from "@/components/ChartsWrapper";
import { apiDownload, apiRequest } from "@/lib/api-client";

type Role = "ADMIN" | "DOCTOR" | "COUNSELLOR";
type ExportFormat = "csv" | "xlsx" | "pdf";

const colors = ["#002060", "#900040", "#d59619", "#16724b", "#00184a"];

const text = {
  en: {
    title: "Programme dashboard",
    subtitle: "Aggregated programme information within your authorised scope.",
    period: "Quick date range",
    thisMonth: "This month",
    thisQuarter: "This quarter",
    thisYear: "This year",
    kpiNote: "Some KPI rules are still awaiting programme approval. Figures marked provisional are not final official results.",
    notStarted: "Treatment not started",
    from: "From",
    to: "To",
    phc: "PHC / UPHC",
    village: "Village",
    doctor: "Doctor",
    counsellor: "Counsellor",
    status: "Registration status",
    all: "All",
    registrations: "Monthly registrations",
    byPhc: "Registrations by PHC",
    infertility: "Recorded infertility type",
    visitors: "Public website visits",
    totalVisits: "Page visits",
    uniqueVisits: "Daily unique browsers (summed)",
    register: "PHC infertility register",
    registerPages: "Register pagination",
    export: "Export",
    download: "Download",
    previous: "Previous",
    next: "Next",
    page: "Page",
    of: "of",
    noRows: "No register rows match these filters.",
    noData: "No data for this period.",
    loading: "Loading programme data…",
    failed: "Could not load dashboard data.",
    csv: "CSV",
    xlsx: "Excel",
    pdf: "PDF",
    provisional: "Provisional",
    unavailable: "Not available",
    activity: {
      registeredUsers: "Registered users",
      activeDoctors: "Active doctors",
      activeCounsellors: "Active counsellors",
      assignedCounsellors: "Assigned counsellors",
      assignedCases: "Assigned couples",
      sessions: "Counselling sessions",
      completedSessions: "Completed sessions",
      pendingSessions: "Scheduled sessions",
      referrals: "Referrals",
      reportsUploaded: "Reports uploaded",
      pendingReportReviews: "Reports awaiting review",
      followUpAppointments: "Follow-up appointments",
      followUpsDue: "Follow-ups due",
      pendingInvestigations: "Investigations awaiting review",
      casesAwaitingReferral: "Cases awaiting referral",
      casesRequiringAttention: "Cases needing assessment or referral",
    },
    createAnnouncement: "Create announcement",
    titleEnglish: "Title (English)",
    titleTelugu: "Title (Telugu)",
    bodyEnglish: "Message (English)",
    bodyTelugu: "Message (Telugu)",
    publishNow: "Publish now",
    saveAnnouncement: "Save announcement",
    announcements: "Announcements",
    publish: "Publish",
    unpublish: "Unpublish",
    noAnnouncements: "No announcements have been published.",
    saving: "Saving…",
    changeFailed: "The announcement could not be saved.",
    announcementScope: "Post general programme or service notices only. Do not include names, couple IDs, health details or case information.",
    kpis: {
      REGISTERED: "Couples registered",
      PRIMARY_PERCENT: "Primary infertility",
      SECONDARY_PERCENT: "Secondary infertility",
      MALE_EVALUATION: "Male evaluation coverage",
      FEMALE_EVALUATION: "Female evaluation coverage",
      INVESTIGATION_COMPLETION: "Investigation completion",
      SPECIALIST_REFERRAL: "Specialist referral rate",
      TREATMENT_INITIATION: "Treatment initiation",
      CONCEPTION: "Conception within 12 months",
      LIVE_BIRTH: "Live birth within 21 months",
    },
    columns: [
      "Couple ID",
      "Registration date",
      "PHC",
      "Infertility type",
      "Male assessment",
      "Female assessment",
      "Investigation",
      "Referral",
      "Follow-up",
    ],
  },
  te: {
    title: "కార్యక్రమ డాష్‌బోర్డ్",
    subtitle: "మీకు అనుమతించిన పరిధిలోని సమగ్ర కార్యక్రమ సమాచారం.",
    period: "త్వరిత తేదీ పరిధి",
    thisMonth: "ఈ నెల",
    thisQuarter: "ఈ త్రైమాసికం",
    thisYear: "ఈ సంవత్సరం",
    kpiNote: "కొన్ని KPI లెక్కల నియమాలకు కార్యక్రమ ఆమోదం ఇంకా రావాల్సి ఉంది. తాత్కాలికంగా గుర్తించిన సంఖ్యలు అధికారిక తుది ఫలితాలు కావు.",
    notStarted: "చికిత్స ఇంకా ప్రారంభం కాలేదు",
    from: "తేదీ నుండి",
    to: "తేదీ వరకు",
    phc: "పీహెచ్‌సీ / యూపీహెచ్‌సీ",
    village: "గ్రామం",
    doctor: "వైద్యుడు",
    counsellor: "కౌన్సెలర్",
    status: "నమోదు స్థితి",
    all: "అన్నీ",
    registrations: "నెలవారీ నమోదులు",
    byPhc: "పీహెచ్‌సీ వారీ నమోదులు",
    infertility: "నమోదైన సంతానలేమి రకం",
    visitors: "ప్రజా వెబ్‌సైట్ సందర్శనలు",
    totalVisits: "పేజీ సందర్శనలు",
    uniqueVisits: "రోజువారీ ప్రత్యేక బ్రౌజర్ల మొత్తం",
    register: "పీహెచ్‌సీ సంతానలేమి నమోదు పుస్తకం",
    registerPages: "నమోదు పేజీలు",
    export: "ఎగుమతి",
    download: "డౌన్‌లోడ్",
    previous: "మునుపటి",
    next: "తదుపరి",
    page: "పేజీ",
    of: "లో",
    noRows: "ఈ ఫిల్టర్‌లకు సరిపోయే నమోదు వరుసలు లేవు.",
    noData: "ఈ కాలానికి సమాచారం లేదు.",
    loading: "కార్యక్రమ సమాచారాన్ని లోడ్ చేస్తోంది…",
    failed: "డాష్‌బోర్డ్ సమాచారాన్ని లోడ్ చేయలేకపోయాం.",
    csv: "CSV",
    xlsx: "ఎక్సెల్",
    pdf: "PDF",
    provisional: "తాత్కాలికం",
    unavailable: "అందుబాటులో లేదు",
    activity: {
      registeredUsers: "నమోదైన వినియోగదారులు",
      activeDoctors: "క్రియాశీల వైద్యులు",
      activeCounsellors: "క్రియాశీల కౌన్సెలర్లు",
      assignedCounsellors: "కేటాయించిన కౌన్సెలర్లు",
      assignedCases: "కేటాయించిన దంపతులు",
      sessions: "కౌన్సెలింగ్ సెషన్లు",
      completedSessions: "పూర్తయిన సెషన్లు",
      pendingSessions: "షెడ్యూల్ చేసిన సెషన్లు",
      referrals: "రిఫరల్స్",
      reportsUploaded: "అప్‌లోడ్ చేసిన నివేదికలు",
      pendingReportReviews: "సమీక్ష కోసం పెండింగ్ నివేదికలు",
      followUpAppointments: "ఫాలో-అప్ అపాయింట్‌మెంట్లు",
      followUpsDue: "గడువు వచ్చిన ఫాలో-అప్‌లు",
      pendingInvestigations: "సమీక్ష కోసం పెండింగ్ పరీక్షలు",
      casesAwaitingReferral: "రిఫరల్ కోసం వేచి ఉన్న కేసులు",
      casesRequiringAttention: "మూల్యాంకనం లేదా రిఫరల్ అవసరమైన కేసులు",
    },
    createAnnouncement: "ప్రకటనను సృష్టించండి",
    titleEnglish: "శీర్షిక (ఆంగ్లం)",
    titleTelugu: "శీర్షిక (తెలుగు)",
    bodyEnglish: "సందేశం (ఆంగ్లం)",
    bodyTelugu: "సందేశం (తెలుగు)",
    publishNow: "ఇప్పుడే ప్రచురించండి",
    saveAnnouncement: "ప్రకటనను భద్రపరచండి",
    announcements: "ప్రకటనలు",
    publish: "ప్రచురించండి",
    unpublish: "ప్రచురణ నిలిపివేయండి",
    noAnnouncements: "ప్రచురించిన ప్రకటనలు లేవు.",
    saving: "భద్రపరుస్తోంది…",
    changeFailed: "ప్రకటనను భద్రపరచలేకపోయాం.",
    announcementScope: "సాధారణ కార్యక్రమ లేదా సేవా ప్రకటనలనే నమోదు చేయండి. పేర్లు, దంపతుల ఐడీలు, ఆరోగ్య వివరాలు లేదా కేసు సమాచారాన్ని చేర్చవద్దు.",
    kpis: {
      REGISTERED: "నమోదైన దంపతులు",
      PRIMARY_PERCENT: "ప్రాథమిక సంతానలేమి",
      SECONDARY_PERCENT: "ద్వితీయ సంతానలేమి",
      MALE_EVALUATION: "పురుష మూల్యాంకన కవరేజ్",
      FEMALE_EVALUATION: "స్త్రీ మూల్యాంకన కవరేజ్",
      INVESTIGATION_COMPLETION: "పరీక్షల పూర్తి శాతం",
      SPECIALIST_REFERRAL: "నిపుణుల రిఫరల్ శాతం",
      TREATMENT_INITIATION: "చికిత్స ప్రారంభం",
      CONCEPTION: "12 నెలల్లో గర్భధారణ",
      LIVE_BIRTH: "21 నెలల్లో సజీవ జననం",
    },
    columns: [
      "దంపతుల ఐడీ",
      "నమోదు తేదీ",
      "పీహెచ్‌సీ",
      "సంతానలేమి రకం",
      "పురుష మూల్యాంకనం",
      "స్త్రీ మూల్యాంకనం",
      "పరీక్షలు",
      "రిఫరల్",
      "ఫాలో-అప్",
    ],
  },
};

function dateInput(value: Date): string {
  return value.toISOString().slice(0, 10);
}

function localDateInput(year: number, month: number, day: number): string {
  return `${year}-${String(month).padStart(2, "0")}-${String(day).padStart(2, "0")}`;
}

function periodRange(period: "month" | "quarter" | "year", now = new Date()) {
  const year = now.getFullYear();
  const month = now.getMonth();
  const startMonth = period === "year" ? 0 : period === "quarter" ? Math.floor(month / 3) * 3 : month;
  return {
    from: localDateInput(year, startMonth + 1, 1),
    to: localDateInput(year, month + 1, now.getDate()),
  };
}

function filterQuery(filter: AnalyticsFilter): string {
  const query = new URLSearchParams({ from: filter.from, to: filter.to });
  for (const key of [
    "phcId",
    "villageId",
    "doctorId",
    "counsellorId",
    "status",
  ] as const) {
    const value = filter[key];
    if (value) query.set(key, value);
  }
  return query.toString();
}

function formatNumber(value: number, language: "en" | "te"): string {
  return new Intl.NumberFormat(language === "en" ? "en-IN" : "te-IN").format(value);
}

export function AnalyticsDashboard({ role }: { role: Role }) {
  const { language } = useLanguage();
  const t = text[language];
  const [filter, setFilter] = useState<AnalyticsFilter>(() => {
    const now = new Date();
    return { from: `${now.getFullYear()}-01-01`, to: dateInput(now) };
  });
  const [dashboard, setDashboard] = useState<DashboardData | null>(null);
  const [registerPage, setRegisterPage] = useState(1);
  const [registerResult, setRegisterResult] = useState<AnalyticsRegisterPage>({
    rows: [],
    total: 0,
    page: 1,
    pageSize: 25,
  });
  const [options, setOptions] = useState<AnalyticsFilterOptions | null>(null);
  const [announcements, setAnnouncements] = useState<AnnouncementResponse[]>([]);
  const [managedAnnouncements, setManagedAnnouncements] = useState<AnnouncementResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [announcementError, setAnnouncementError] = useState("");
  const [exportError, setExportError] = useState("");
  const [exporting, setExporting] = useState<ExportFormat | null>(null);
  const [publishNow, setPublishNow] = useState(false);
  const [draft, setDraft] = useState<AnnouncementCreate>({
    titleEnglish: "",
    titleTelugu: "",
    bodyEnglish: "",
    bodyTelugu: "",
    published: false,
  });
  const filterKey = useMemo(() => filterQuery(filter), [filter]);

  useEffect(() => {
    let active = true;
    void (async () => {
      try {
        const [optionsResult, announcementsResult, managedResult] =
          await Promise.allSettled([
            apiRequest<AnalyticsFilterOptions>("/analytics/filters"),
            apiRequest<AnnouncementResponse[]>("/analytics/announcements"),
            role === "ADMIN"
              ? apiRequest<AnnouncementResponse[]>("/analytics/announcements/manage")
              : Promise.resolve([]),
          ]);
        if (active) {
          if (optionsResult.status === "fulfilled") setOptions(optionsResult.value);
          if (announcementsResult.status === "fulfilled") {
            setAnnouncements(announcementsResult.value);
          }
          if (managedResult.status === "fulfilled") {
            setManagedAnnouncements(managedResult.value);
          }
        }
      } catch {
        // Optional filters and announcements must not hide the dashboard.
      }
    })();
    return () => {
      active = false;
    };
  }, [role, t.failed]);

  useEffect(() => {
    let active = true;
    void (async () => {
      setLoading(true);
      setError("");
      try {
        const suffix = `?${filterKey}`;
        const [nextDashboard, nextRegister] = await Promise.all([
          apiRequest<DashboardData>(`/analytics/dashboard${suffix}`),
          apiRequest<AnalyticsRegisterPage>(
            `/analytics/register${suffix}&page=${registerPage}`,
          ),
        ]);
        if (active) {
          setDashboard(nextDashboard);
          setRegisterResult(nextRegister);
        }
      } catch (cause) {
        if (active) {
          setError(cause instanceof Error ? cause.message : t.failed);
        }
      } finally {
        if (active) setLoading(false);
      }
    })();
    return () => {
      active = false;
    };
  }, [filterKey, registerPage, t.failed]);

  function setFilterValue(
    key: keyof AnalyticsFilter,
    value: string,
  ) {
    setRegisterPage(1);
    setFilter((current) => ({
      ...current,
      [key]: value || undefined,
      ...(key === "phcId" ? { villageId: undefined } : {}),
    }));
  }

  async function download(format: ExportFormat) {
    setExporting(format);
    setExportError("");
    try {
      const { blob, filename } = await apiDownload(
        `/analytics/register/export?${filterKey}&format=${format}&language=${language}`,
      );
      const url = URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = url;
      link.download = filename ?? `phc-register.${format}`;
      link.click();
      URL.revokeObjectURL(url);
    } catch (cause) {
      setExportError(cause instanceof Error ? cause.message : t.failed);
    } finally {
      setExporting(null);
    }
  }

  async function saveAnnouncement(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy(true);
    setAnnouncementError("");
    try {
      await apiRequest<AnnouncementResponse>("/analytics/announcements", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...draft, published: publishNow }),
      });
      const [nextPublished, nextManaged] = await Promise.all([
        apiRequest<AnnouncementResponse[]>("/analytics/announcements"),
        apiRequest<AnnouncementResponse[]>("/analytics/announcements/manage"),
      ]);
      setAnnouncements(nextPublished);
      setManagedAnnouncements(nextManaged);
      setDraft({
        titleEnglish: "",
        titleTelugu: "",
        bodyEnglish: "",
        bodyTelugu: "",
        published: false,
      });
      setPublishNow(false);
    } catch (cause) {
      setAnnouncementError(
        cause instanceof Error ? cause.message : t.changeFailed,
      );
    } finally {
      setBusy(false);
    }
  }

  async function toggleAnnouncement(item: AnnouncementResponse) {
    setBusy(true);
    setAnnouncementError("");
    try {
      await apiRequest<AnnouncementResponse>(
        `/analytics/announcements/${item.id}`,
        {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ published: !item.published }),
        },
      );
      const [nextPublished, nextManaged] = await Promise.all([
        apiRequest<AnnouncementResponse[]>("/analytics/announcements"),
        apiRequest<AnnouncementResponse[]>("/analytics/announcements/manage"),
      ]);
      setAnnouncements(nextPublished);
      setManagedAnnouncements(nextManaged);
    } catch (cause) {
      setAnnouncementError(
        cause instanceof Error ? cause.message : t.changeFailed,
      );
    } finally {
      setBusy(false);
    }
  }

  const primary = dashboard?.kpis.find((item) => item.code === "PRIMARY_PERCENT");
  const secondary = dashboard?.kpis.find((item) => item.code === "SECONDARY_PERCENT");
  const infertilityData = [
    { name: t.kpis.PRIMARY_PERCENT, value: primary?.numerator ?? 0 },
    { name: t.kpis.SECONDARY_PERCENT, value: secondary?.numerator ?? 0 },
  ];
  const statusLabel: Record<string, string> = language === "en"
    ? {
        PRIMARY: "Primary",
        SECONDARY: "Secondary",
        UNKNOWN: "Unknown",
        COMPLETE: "Complete",
        INCOMPLETE: "Incomplete",
        NOT_STARTED: "Not started",
        NOT_INDICATED: "Not indicated",
        NONE: "None",
        COMPLETED: "Completed",
        SCHEDULED: "Scheduled",
        NOT_SCHEDULED: "Not scheduled",
        REGISTERED: "Registered",
        ASSESSMENT_PENDING: "Assessment pending",
        ACTIVE: "Active",
        REFERRAL_PENDING: "Referral pending",
        FOLLOW_UP: "Follow-up",
        CLOSED: "Closed",
        PENDING: "Pending",
        CREATED: "Created",
        SENT: "Sent",
        APPOINTMENT_BOOKED: "Appointment booked",
        ATTENDED: "Attended",
        OUTCOME_RECORDED: "Outcome recorded",
        NOT_ATTENDED: "Not attended",
        CANCELLED: "Cancelled",
      }
    : {
        PRIMARY: "ప్రాథమికం",
        SECONDARY: "ద్వితీయం",
        UNKNOWN: "తెలియదు",
        COMPLETE: "పూర్తి",
        INCOMPLETE: "అసంపూర్ణం",
        NOT_STARTED: "ప్రారంభం కాలేదు",
        NOT_INDICATED: "సూచించలేదు",
        NONE: "ఏదీ లేదు",
        COMPLETED: "పూర్తయింది",
        SCHEDULED: "షెడ్యూల్ చేయబడింది",
        NOT_SCHEDULED: "షెడ్యూల్ చేయలేదు",
        REGISTERED: "నమోదైంది",
        ASSESSMENT_PENDING: "మూల్యాంకనం పెండింగ్",
        ACTIVE: "క్రియాశీలం",
        REFERRAL_PENDING: "రిఫరల్ పెండింగ్",
        FOLLOW_UP: "ఫాలో-అప్",
        CLOSED: "ముగిసింది",
        PENDING: "పెండింగ్",
        CREATED: "సృష్టించబడింది",
        SENT: "పంపబడింది",
        APPOINTMENT_BOOKED: "అపాయింట్‌మెంట్ బుక్ అయింది",
        ATTENDED: "హాజరయ్యారు",
        OUTCOME_RECORDED: "ఫలితం నమోదు",
        NOT_ATTENDED: "హాజరు కాలేదు",
        CANCELLED: "రద్దు",
      };
  const activityItems = dashboard
    ? role === "ADMIN"
      ? [
          ["registeredUsers", dashboard.activity.registeredUsers],
          ["activeDoctors", dashboard.activity.activeDoctors],
          ["activeCounsellors", dashboard.activity.activeCounsellors],
          ["sessions", dashboard.activity.counsellingSessions],
          ["completedSessions", dashboard.activity.completedSessions],
          ["pendingSessions", dashboard.activity.pendingSessions],
          ["referrals", dashboard.activity.referrals],
          ["reportsUploaded", dashboard.activity.reportsUploaded],
          ["pendingReportReviews", dashboard.activity.pendingReportReviews],
          ["followUpAppointments", dashboard.activity.followUpAppointments],
        ] as const
      : role === "DOCTOR"
        ? [
            ["assignedCounsellors", dashboard.activity.assignedCounsellors],
            ["casesRequiringAttention", dashboard.activity.casesRequiringAttention],
            ["pendingInvestigations", dashboard.activity.pendingInvestigations],
            ["casesAwaitingReferral", dashboard.activity.casesAwaitingReferral],
            ["followUpsDue", dashboard.activity.followUpsDue],
            ["sessions", dashboard.activity.counsellingSessions],
            ["completedSessions", dashboard.activity.completedSessions],
            ["pendingSessions", dashboard.activity.pendingSessions],
          ] as const
        : [
            ["assignedCases", dashboard.activity.assignedCases],
            ["sessions", dashboard.activity.counsellingSessions],
            ["completedSessions", dashboard.activity.completedSessions],
            ["pendingSessions", dashboard.activity.pendingSessions],
            ["pendingInvestigations", dashboard.activity.pendingInvestigations],
            ["referrals", dashboard.activity.referrals],
            ["followUpsDue", dashboard.activity.followUpsDue],
          ] as const
    : [];
  const registerPageCount = Math.max(
    1,
    Math.ceil(registerResult.total / registerResult.pageSize),
  );

  return (
    <div className="mt-7 space-y-7">
      <section className="rounded-2xl border border-[#002060]/20 border-t-[#900040]/40 bg-white p-5 sm:p-6">
        <h2 className="border-l-4 border-[#d59619] pl-3 text-xl font-bold text-[#002060]">{t.title}</h2>
        <p className="mt-1 text-sm text-slate-600">{t.subtitle}</p>
        <div className="mt-4 flex flex-wrap items-center gap-2" aria-label={t.period}>
          <span className="mr-1 text-sm font-medium text-slate-700">{t.period}</span>
          {([["month", t.thisMonth], ["quarter", t.thisQuarter], ["year", t.thisYear]] as const).map(([period, label]) => <button key={period} type="button" onClick={() => { setRegisterPage(1); setFilter((current) => ({ ...current, ...periodRange(period) })); }} className="min-h-10 rounded-lg border border-slate-300 px-3 text-sm font-medium text-[#002060] hover:bg-slate-50">{label}</button>)}
        </div>
        <div className="mt-5 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <label className="text-sm font-medium text-slate-700">{t.from}
            <input type="date" value={filter.from} onChange={(event) => setFilterValue("from", event.target.value)} className="mt-1 min-h-11 w-full rounded-lg border border-[#002060]/30 px-3" />
          </label>
          <label className="text-sm font-medium text-slate-700">{t.to}
            <input type="date" value={filter.to} onChange={(event) => setFilterValue("to", event.target.value)} className="mt-1 min-h-11 w-full rounded-lg border border-[#002060]/30 px-3" />
          </label>
          <label className="text-sm font-medium text-slate-700">{t.phc}
            <select value={filter.phcId ?? ""} onChange={(event) => setFilterValue("phcId", event.target.value)} className="mt-1 min-h-11 w-full rounded-lg border border-[#002060]/30 bg-white px-3">
              <option value="">{t.all}</option>
              {options?.phcs.map((item) => <option key={item.id} value={item.id}>{item.code} — {item.name}</option>)}
            </select>
          </label>
          <label className="text-sm font-medium text-slate-700">{t.village}
            <select value={filter.villageId ?? ""} onChange={(event) => setFilterValue("villageId", event.target.value)} className="mt-1 min-h-11 w-full rounded-lg border border-[#002060]/30 bg-white px-3">
              <option value="">{t.all}</option>
              {options?.villages.filter((item) => !filter.phcId || item.phcId === filter.phcId).map((item) => <option key={item.id} value={item.id}>{item.name}</option>)}
            </select>
          </label>
          {options?.doctors.length ? <label className="text-sm font-medium text-slate-700">{t.doctor}
            <select value={filter.doctorId ?? ""} onChange={(event) => setFilterValue("doctorId", event.target.value)} className="mt-1 min-h-11 w-full rounded-lg border border-[#002060]/30 bg-white px-3">
              <option value="">{t.all}</option>
              {options.doctors.map((item) => <option key={item.id} value={item.id}>{item.label}</option>)}
            </select>
          </label> : null}
          {options?.counsellors.length ? <label className="text-sm font-medium text-slate-700">{t.counsellor}
            <select value={filter.counsellorId ?? ""} onChange={(event) => setFilterValue("counsellorId", event.target.value)} className="mt-1 min-h-11 w-full rounded-lg border border-[#002060]/30 bg-white px-3">
              <option value="">{t.all}</option>
              {options.counsellors.map((item) => <option key={item.id} value={item.id}>{item.label}</option>)}
            </select>
          </label> : null}
          <label className="text-sm font-medium text-slate-700">{t.status}
            <select value={filter.status ?? ""} onChange={(event) => setFilterValue("status", event.target.value)} className="mt-1 min-h-11 w-full rounded-lg border border-[#002060]/30 bg-white px-3">
              <option value="">{t.all}</option>
              {options?.statuses.map((status) => <option key={status} value={status}>{statusLabel[status] ?? status}</option>)}
            </select>
          </label>
        </div>
      </section>

      {error && <p role="alert" className="rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-800">{error}</p>}
      {loading ? <p className="rounded-xl bg-white p-6 text-slate-600" role="status">{t.loading}</p> : dashboard ? (
        <>
          <section className="grid gap-3 sm:grid-cols-2 xl:grid-cols-5">
            <p className="sm:col-span-2 xl:col-span-5 text-sm text-slate-600">{t.kpiNote}</p>
            {dashboard.kpis.map((kpi, index) => (
              <article key={kpi.code} className={`rounded-2xl border bg-white p-4 shadow-sm ${index % 2 === 0 ? "border-[#900040]/25" : "border-[#d59619]/45"}`}>
                <h3 className="text-sm font-semibold leading-5 text-slate-700">{t.kpis[kpi.code]}</h3>
                <p className="mt-3 text-2xl font-bold text-[#002060]">
                  {kpi.code === "REGISTERED"
                    ? formatNumber(kpi.numerator, language)
                    : kpi.rate === null
                      ? t.unavailable
                      : `${kpi.rate}%`}
                </p>
                {kpi.denominator !== null && <p className="mt-1 text-xs text-slate-500">{formatNumber(kpi.numerator, language)} / {formatNumber(kpi.denominator, language)}</p>}
                {kpi.code === "TREATMENT_INITIATION" && kpi.denominator !== null && <p className="mt-1 text-xs text-slate-600">{t.notStarted}: {formatNumber(Math.max(0, kpi.denominator - kpi.numerator), language)}</p>}
                {kpi.provisional && <span className="mt-2 inline-block rounded-full bg-amber-100 px-2 py-1 text-xs font-medium text-amber-900">{t.provisional}</span>}
              </article>
            ))}
          </section>

          <section className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5">
            {activityItems.map(([key, value], index) => value !== null && (
              <article key={key} className={`rounded-xl border bg-white p-4 ${index % 2 === 0 ? "border-[#900040]/20" : "border-[#d59619]/35"}`}>
                <h3 className="text-sm font-medium leading-5 text-slate-600">{t.activity[key]}</h3>
                <p className={`mt-2 text-xl font-bold ${index % 2 === 0 ? "text-[#900040]" : "text-[#94620e]"}`}>{formatNumber(value, language)}</p>
              </article>
            ))}
          </section>

          <section className="grid gap-5 xl:grid-cols-2">
            <ChartsWrapper title={t.registrations}>
              {dashboard.registrationsByMonth.length ? <ResponsiveContainer width="100%" height={270}>
                <LineChart data={dashboard.registrationsByMonth} margin={{ top: 8, right: 12, left: -18, bottom: 4 }}>
                  <CartesianGrid strokeDasharray="3 3" />
                  <XAxis dataKey="month" />
                  <YAxis allowDecimals={false} />
                  <Tooltip position={{ x: 0 }} />
                  <Line type="monotone" dataKey="count" name={t.register} stroke="#16724b" strokeWidth={3} dot />
                </LineChart>
              </ResponsiveContainer> : <p className="py-16 text-center text-sm text-slate-500">{t.noData}</p>}
            </ChartsWrapper>
            <ChartsWrapper title={t.byPhc}>
              {dashboard.phcBreakdown.length ? <ResponsiveContainer width="100%" height={270}>
                <BarChart data={dashboard.phcBreakdown} margin={{ top: 8, right: 12, left: -18, bottom: 48 }}>
                  <CartesianGrid strokeDasharray="3 3" />
                  <XAxis dataKey="label" angle={-25} textAnchor="end" interval={0} />
                  <YAxis allowDecimals={false} />
                  <Tooltip position={{ x: 0 }} />
                  <Bar dataKey="count" name={t.registrations} fill="#00184a" radius={[5, 5, 0, 0]} />
                </BarChart>
              </ResponsiveContainer> : <p className="py-16 text-center text-sm text-slate-500">{t.noData}</p>}
            </ChartsWrapper>
            <ChartsWrapper title={t.infertility}>
              {primary?.denominator ? <ResponsiveContainer width="100%" height={270}>
                <PieChart>
                  <Pie data={infertilityData} dataKey="value" nameKey="name" innerRadius={62} outerRadius={96} paddingAngle={3} label>
                    {infertilityData.map((item, index) => <Cell key={item.name} fill={colors[index]} />)}
                  </Pie>
                  <Tooltip position={{ x: 0 }} />
                </PieChart>
              </ResponsiveContainer> : <p className="py-16 text-center text-sm text-slate-500">{t.unavailable}</p>}
            </ChartsWrapper>
            {dashboard.visitors && <ChartsWrapper title={t.visitors}>
              <div className="mb-3 flex flex-wrap gap-5 text-sm">
                <p>{t.totalVisits}: <strong>{formatNumber(dashboard.visitors.total, language)}</strong></p>
                <p>{t.uniqueVisits}: <strong>{formatNumber(dashboard.visitors.unique, language)}</strong></p>
              </div>
              {dashboard.visitors.daily.length ? <ResponsiveContainer width="100%" height={230}>
                <LineChart data={dashboard.visitors.daily}>
                  <CartesianGrid strokeDasharray="3 3" />
                  <XAxis dataKey="day" />
                  <YAxis allowDecimals={false} />
                  <Tooltip position={{ x: 0 }} />
                  <Line type="monotone" dataKey="visits" name={t.totalVisits} stroke="#16724b" />
                  <Line type="monotone" dataKey="unique" name={t.uniqueVisits} stroke="#d59619" />
                </LineChart>
              </ResponsiveContainer> : <p className="py-10 text-center text-sm text-slate-500">{t.noData}</p>}
            </ChartsWrapper>}
          </section>
        </>
      ) : null}

      <section className="overflow-hidden rounded-2xl border border-[#002060]/20 bg-white">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#002060]/20 p-4 sm:p-5">
          <h2 className="text-lg font-bold text-[#002060]">{t.register}</h2>
          <div className="flex flex-wrap gap-2" aria-label={t.export}>
            {(["csv", "xlsx", "pdf"] as const).map((format) => (
              <button key={format} type="button" disabled={exporting !== null} onClick={() => void download(format)} className="min-h-10 rounded-lg border border-[#16724b] px-3 text-sm font-semibold text-[#16724b] disabled:opacity-50">
                {exporting === format ? t.download : t[format]}
              </button>
            ))}
          </div>
        </div>
        {exportError && <p role="alert" className="px-5 pt-3 text-sm text-red-700">{exportError}</p>}
        <div className="overflow-x-auto">
          <table className="min-w-[1050px] w-full text-left text-sm">
            <thead className="bg-slate-50 text-xs uppercase text-slate-600">
              <tr>{t.columns.map((column) => <th key={column} scope="col" className="px-3 py-3">{column}</th>)}</tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {registerResult.rows.map((row) => (
                <tr key={row.coupleId}>
                  <td className="px-3 py-3 font-medium">{row.coupleId}</td>
                  <td className="px-3 py-3">{row.registrationDate}</td>
                  <td className="px-3 py-3">{row.phc}</td>
                  <td className="px-3 py-3">{statusLabel[row.infertilityType] ?? row.infertilityType}</td>
                  <td className="px-3 py-3">{statusLabel[row.maleAssessmentStatus] ?? row.maleAssessmentStatus}</td>
                  <td className="px-3 py-3">{statusLabel[row.femaleAssessmentStatus] ?? row.femaleAssessmentStatus}</td>
                  <td className="px-3 py-3">{statusLabel[row.investigationStatus] ?? row.investigationStatus}</td>
                  <td className="px-3 py-3">{row.referralStatus.split(", ").map((status) => statusLabel[status] ?? status).join(", ")}</td>
                  <td className="px-3 py-3">{statusLabel[row.followUpStatus] ?? row.followUpStatus}</td>
                </tr>
              ))}
            </tbody>
          </table>
          {!registerResult.rows.length && !loading && <p className="p-6 text-center text-sm text-slate-500">{t.noRows}</p>}
        </div>
        {registerResult.total > registerResult.pageSize && (
          <nav aria-label={t.registerPages} className="flex items-center justify-center gap-3 border-t border-[#002060]/10 p-3">
            <button type="button" disabled={loading || registerPage <= 1} onClick={() => setRegisterPage((page) => Math.max(1, page - 1))} className="min-h-10 rounded-lg border border-[#002060]/20 px-3 text-sm font-medium text-[#002060] disabled:opacity-50">
              {t.previous}
            </button>
            <p aria-live="polite" className="text-sm text-slate-600">
              {t.page} {registerResult.page} {t.of} {registerPageCount}
            </p>
            <button type="button" disabled={loading || registerPage >= registerPageCount} onClick={() => setRegisterPage((page) => Math.min(registerPageCount, page + 1))} className="min-h-10 rounded-lg border border-[#002060]/20 px-3 text-sm font-medium text-[#002060] disabled:opacity-50">
              {t.next}
            </button>
          </nav>
        )}
      </section>

      {role === "ADMIN" && <section className="grid gap-5 xl:grid-cols-2">
        <form onSubmit={(event) => void saveAnnouncement(event)} className="space-y-3 rounded-2xl border border-[#002060]/20 bg-white p-5">
          <h2 className="text-lg font-bold text-[#002060]">{t.createAnnouncement}</h2>
          <p className="text-sm text-slate-600">{t.announcementScope}</p>
          {([
            ["titleEnglish", t.titleEnglish],
            ["titleTelugu", t.titleTelugu],
            ["bodyEnglish", t.bodyEnglish],
            ["bodyTelugu", t.bodyTelugu],
          ] as const).map(([key, label]) => (
            <label key={key} className="block text-sm font-medium text-slate-700">{label}
              {key.startsWith("body") ? <textarea required maxLength={2000} rows={3} value={draft[key]} onChange={(event) => setDraft((current) => ({ ...current, [key]: event.target.value }))} className="mt-1 w-full rounded-lg border border-[#002060]/30 p-3" /> : <input required maxLength={160} value={draft[key]} onChange={(event) => setDraft((current) => ({ ...current, [key]: event.target.value }))} className="mt-1 min-h-11 w-full rounded-lg border border-[#002060]/30 px-3" />}
            </label>
          ))}
          <label className="flex min-h-11 items-center gap-2 text-sm text-slate-700"><input type="checkbox" checked={publishNow} onChange={(event) => setPublishNow(event.target.checked)} />{t.publishNow}</label>
          <button type="submit" disabled={busy} className="min-h-11 rounded-lg bg-[#002060] px-4 font-semibold text-white disabled:opacity-50">{busy ? t.saving : t.saveAnnouncement}</button>
          {announcementError && <p role="alert" className="text-sm text-red-700">{announcementError}</p>}
        </form>
        <div className="space-y-3 rounded-2xl border border-[#002060]/20 bg-white p-5">
          <h2 className="text-lg font-bold text-[#002060]">{t.announcements}</h2>
          {managedAnnouncements.map((item) => (
            <article key={item.id} className="rounded-xl border border-[#002060]/20 p-4">
              <h3 className="font-semibold text-[#002060]">{language === "en" ? item.titleEnglish : item.titleTelugu}</h3>
              <p className="mt-1 text-sm text-slate-600">{language === "en" ? item.bodyEnglish : item.bodyTelugu}</p>
              <button type="button" disabled={busy} onClick={() => void toggleAnnouncement(item)} className="mt-3 min-h-9 rounded-lg border border-[#002060]/30 px-3 text-sm font-semibold disabled:opacity-50">{item.published ? t.unpublish : t.publish}</button>
            </article>
          ))}
          {!managedAnnouncements.length && <p className="text-sm text-slate-500">{t.noAnnouncements}</p>}
        </div>
      </section>}

      {role !== "ADMIN" && <section className="rounded-2xl border border-[#002060]/20 bg-white p-5">
        <h2 className="text-lg font-bold text-[#002060]">{t.announcements}</h2>
        {announcements.map((item) => <article key={item.id} className="mt-3 rounded-xl border border-[#002060]/20 p-4"><h3 className="font-semibold">{language === "en" ? item.titleEnglish : item.titleTelugu}</h3><p className="mt-1 text-sm text-slate-600">{language === "en" ? item.bodyEnglish : item.bodyTelugu}</p></article>)}
        {!announcements.length && <p className="mt-2 text-sm text-slate-500">{t.noAnnouncements}</p>}
      </section>}
    </div>
  );
}
