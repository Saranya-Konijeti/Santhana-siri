"use client";

import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import { Card } from "@/components/ui";
import { ManagementLayout } from "@/components/ManagementLayout";
import { useLanguage } from "@/components/LanguageProvider";
import { apiRequest } from "@/lib/api-client";

type PatientPortal = {
  profile: {
    username: string | null;
    personId: string;
    name: string;
    age: number | null;
    sex: "FEMALE" | "MALE";
  };
  registration: {
    coupleId: string;
    status: string;
    registrationDate: string | null;
    historyStatus: string | null;
    phc: { code: string; name: string } | null;
  };
  recordsSummary: {
    programmeStatus: string;
    caseSummarySignedAt: string | null;
    nextFollowUpDate: string | null;
  };
  appointments: Array<{
    id: string;
    appointmentDate: string | null;
    purpose: string | null;
    location: string | null;
    status: string;
    counsellorId: string | null;
    upcoming: boolean;
  }>;
  counsellingHistory: Array<{
    sessionId: string;
    sessionDate: string | null;
    category: string;
  }>;
  referrals: Array<{
    referralId: string;
    referralDate: string | null;
    appointmentDate: string | null;
    status: string;
  }>;
  followUps: Array<{
    id: string;
    dueDate: string | null;
    completed: boolean;
    status: string;
  }>;
  reports: Array<{
    id: string;
    documentName: string;
    category: string;
    uploadedAt: string;
    releasedAt: string | null;
    allowPartnerSharing: boolean;
    partnerSharingEnabled: boolean;
  }>;
  notifications: Array<{
    id: string;
    messageCode: string;
    readAt: string | null;
    createdAt: string;
  }>;
};

export default function PatientPortalPage() {
  const { language } = useLanguage();
  const [portal, setPortal] = useState<PatientPortal | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [busyId, setBusyId] = useState("");

  const text = language === "en"
    ? {
        title: "Patient portal",
        welcome: "Welcome",
        intro: "Your private programme information and released documents.",
        profile: "My profile",
        personId: "Person ID",
        account: "Account",
        changePassword: "Change password",
        coupleId: "Couple ID",
        registration: "Registration",
        registered: "Registered",
        phc: "Primary health centre",
        counsellor: "Counsellor ID",
        status: "Programme status",
        records: "My records summary",
        currentCase: "Case progress",
        signed: "Case summary signed",
        followUp: "Next follow-up",
        appointments: "My appointments",
        upcoming: "Upcoming",
        previous: "Previous",
        counselling: "Counselling history",
        referrals: "Referrals",
        followUps: "Follow-up reminders",
        reports: "My released reports",
        uploaded: "Uploaded",
        released: "Released",
        view: "View",
        download: "Download",
        sharing: "Allow my partner to access this report",
        notifications: "Notifications",
        markRead: "Mark as read",
        read: "Read",
        genericUpdate: "You have a new update.",
        loading: "Loading your private portal…",
        empty: "Nothing to show yet.",
        success: "Your preference was saved.",
      }
    : {
        title: "రోగి పోర్టల్",
        welcome: "స్వాగతం",
        intro: "మీ వ్యక్తిగత కార్యక్రమ సమాచారం మరియు విడుదల చేసిన పత్రాలు.",
        profile: "నా ప్రొఫైల్",
        personId: "వ్యక్తిగత ఐడీ",
        account: "ఖాతా",
        changePassword: "పాస్వర్డ్ మార్చండి",
        coupleId: "దంపతుల ఐడీ",
        registration: "నమోదు",
        registered: "నమోదు తేదీ",
        phc: "ప్రాథమిక ఆరోగ్య కేంద్రం",
        counsellor: "కౌన్సెలర్ ఐడీ",
        status: "కార్యక్రమ స్థితి",
        records: "నా రికార్డుల సారాంశం",
        currentCase: "కేసు పురోగతి",
        signed: "కేసు సారాంశంపై సంతకం చేశారు",
        followUp: "తదుపరి ఫాలో-అప్",
        appointments: "నా అపాయింట్‌మెంట్లు",
        upcoming: "రాబోయేవి",
        previous: "గతవి",
        counselling: "కౌన్సెలింగ్ చరిత్ర",
        referrals: "రిఫరల్స్",
        followUps: "ఫాలో-అప్ గుర్తింపులు",
        reports: "విడుదల చేసిన నా నివేదికలు",
        uploaded: "అప్‌లోడ్",
        released: "విడుదల",
        view: "చూడండి",
        download: "డౌన్‌లోడ్",
        sharing: "ఈ నివేదికను నా భాగస్వామి చూడటానికి అనుమతించండి",
        notifications: "నోటిఫికేషన్లు",
        markRead: "చదివినట్లు గుర్తించండి",
        read: "చదివారు",
        genericUpdate: "మీకు కొత్త సమాచారం ఉంది.",
        loading: "మీ వ్యక్తిగత పోర్టల్‌ను లోడ్ చేస్తున్నాం…",
        empty: "ఇంకా చూపించడానికి ఏమీ లేదు.",
        success: "మీ ఎంపిక సేవ్ చేయబడింది.",
      };

  const load = useCallback(async () => {
    setLoading(true);
    try {
      setPortal(await apiRequest<PatientPortal>("/patient/portal"));
      setError("");
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "Could not load the patient portal.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void Promise.resolve().then(load);
  }, [load]);

  async function openReport(reportId: string, view: boolean) {
    const popup = window.open("about:blank", "_blank");
    if (!popup) {
      setError(language === "en" ? "Allow pop-ups to open a report." : "నివేదికను తెరవడానికి పాప్-అప్‌లను అనుమతించండి.");
      return;
    }
    popup.opener = null;
    setBusyId(reportId);
    setError("");
    try {
      const signed = await apiRequest<{ downloadUrl: string }>(
        `/documents/${encodeURIComponent(reportId)}/download-url`,
      );
      popup.location.href = view
        ? `${signed.downloadUrl}&view=true`
        : signed.downloadUrl;
    } catch (caught) {
      popup.close();
      setError(caught instanceof Error ? caught.message : "Could not open report.");
    } finally {
      setBusyId("");
    }
  }

  async function updateSharing(reportId: string, enabled: boolean) {
    setBusyId(reportId);
    setError("");
    setNotice("");
    try {
      await apiRequest(`/patient/reports/${encodeURIComponent(reportId)}/sharing-consent`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ enabled, language }),
      });
      setNotice(text.success);
      await load();
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "Could not save sharing preference.");
    } finally {
      setBusyId("");
    }
  }

  async function markRead(notificationId: string) {
    setBusyId(notificationId);
    setError("");
    try {
      await apiRequest(`/patient/notifications/${encodeURIComponent(notificationId)}/read`, {
        method: "PUT",
      });
      await load();
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "Could not update notification.");
    } finally {
      setBusyId("");
    }
  }

  return (
    <ManagementLayout allowedRoles={["COUPLE"]} title={{ en: text.title, te: text.title }}>
      {() => (
        <div className="mt-5 space-y-5">
          {error && <p role="alert" className="rounded-lg bg-red-50 p-3 text-sm text-red-900">{error}</p>}
          {notice && <p role="status" className="rounded-lg bg-[#fdf6ec] p-3 text-sm text-[#16724b]">{notice}</p>}
          {loading && <p role="status">{text.loading}</p>}
          {portal && (
            <>
              <Card className="!bg-[#002060] p-6 !text-white sm:p-8">
                <p className="text-sm text-white/75">{text.welcome}, {portal.profile.name}</p>
                <h2 className="mt-2 text-2xl font-bold">{portal.registration.coupleId}</h2>
                <p className="mt-2 text-sm text-white/80">{text.intro}</p>
              </Card>

              <div className="grid gap-4 md:grid-cols-2">
                <Card className="p-5">
                  <h2 className="text-lg font-bold text-[#002060]">{text.profile}</h2>
                  <dl className="mt-3 space-y-2 text-sm">
                    <div><dt className="text-slate-500">{text.personId}</dt><dd className="font-semibold">{portal.profile.personId}</dd></div>
                    <div><dt className="text-slate-500">{text.account}</dt><dd className="font-semibold">{portal.profile.username ?? "—"}</dd></div>
                  </dl>
                  <Link href="/change-password" className="mt-4 inline-flex min-h-11 items-center rounded-lg border border-[#16724b] px-4 text-sm font-semibold text-[#16724b]">
                    {text.changePassword}
                  </Link>
                </Card>
                <Card className="p-5">
                  <h2 className="text-lg font-bold text-[#002060]">{text.registration}</h2>
                  <dl className="mt-3 space-y-2 text-sm">
                    <div><dt className="text-slate-500">{text.coupleId}</dt><dd className="font-semibold">{portal.registration.coupleId}</dd></div>
                    <div><dt className="text-slate-500">{text.status}</dt><dd className="font-semibold">{portal.registration.status.replaceAll("_", " ")}</dd></div>
                    <div><dt className="text-slate-500">{text.registered}</dt><dd className="font-semibold">{portal.registration.registrationDate ?? "—"}</dd></div>
                    <div><dt className="text-slate-500">{text.phc}</dt><dd className="font-semibold">{portal.registration.phc ? `${portal.registration.phc.code} — ${portal.registration.phc.name}` : "—"}</dd></div>
                  </dl>
                </Card>
              </div>

              <Card className="p-5">
                <h2 className="text-lg font-bold text-[#002060]">{text.records}</h2>
                <dl className="mt-3 grid gap-4 sm:grid-cols-3">
                  <div><dt className="text-xs text-slate-500">{text.currentCase}</dt><dd className="font-semibold">{portal.recordsSummary.caseSummarySignedAt ? text.signed : portal.recordsSummary.programmeStatus.replaceAll("_", " ")}</dd></div>
                  <div><dt className="text-xs text-slate-500">{text.followUp}</dt><dd className="font-semibold">{portal.recordsSummary.nextFollowUpDate ?? "—"}</dd></div>
                  <div><dt className="text-xs text-slate-500">{text.status}</dt><dd className="font-semibold">{portal.registration.historyStatus?.replaceAll("_", " ") ?? "—"}</dd></div>
                </dl>
              </Card>

              <div className="grid gap-4 lg:grid-cols-2">
                <Card className="p-5">
                  <h2 className="text-lg font-bold text-[#002060]">{text.appointments}</h2>
                  {portal.appointments.length === 0 ? <p className="mt-3 text-sm text-slate-600">{text.empty}</p> : (
                    <ul className="mt-3 divide-y divide-slate-100">
                      {portal.appointments.map((appointment) => (
                        <li key={appointment.id} className="py-3 text-sm">
                          <p className="font-semibold">{appointment.appointmentDate ?? "—"} · {appointment.upcoming ? text.upcoming : text.previous}</p>
                          <p className="mt-1 text-slate-600">{appointment.purpose ?? "—"} · {appointment.location ?? portal.registration.phc?.name ?? "—"}</p>
                          {appointment.counsellorId && <p className="mt-1 text-xs text-slate-500">{text.counsellor}: {appointment.counsellorId}</p>}
                          <p className="mt-1 text-xs text-slate-500">{appointment.status.replaceAll("_", " ")}</p>
                        </li>
                      ))}
                    </ul>
                  )}
                </Card>
                <Card className="p-5">
                  <h2 className="text-lg font-bold text-[#002060]">{text.counselling}</h2>
                  {portal.counsellingHistory.length === 0 ? <p className="mt-3 text-sm text-slate-600">{text.empty}</p> : (
                    <ul className="mt-3 divide-y divide-slate-100">
                      {portal.counsellingHistory.map((session) => <li key={session.sessionId} className="py-3 text-sm"><span className="font-semibold">{session.sessionDate ?? "—"}</span><span className="ml-3 text-slate-600">{session.category.replaceAll("_", " ")}</span></li>)}
                    </ul>
                  )}
                </Card>
              </div>

              <div className="grid gap-4 lg:grid-cols-2">
                <Card className="p-5">
                  <h2 className="text-lg font-bold text-[#002060]">{text.referrals}</h2>
                  {portal.referrals.length === 0 ? <p className="mt-3 text-sm text-slate-600">{text.empty}</p> : (
                    <ul className="mt-3 divide-y divide-slate-100">
                      {portal.referrals.map((referral) => <li key={referral.referralId} className="py-3 text-sm"><span className="font-semibold">{referral.referralDate ?? "—"}</span><span className="ml-3 text-slate-600">{referral.status.replaceAll("_", " ")}</span><p className="mt-1 text-slate-600">{referral.appointmentDate ? `${text.upcoming}: ${referral.appointmentDate}` : ""}</p></li>)}
                    </ul>
                  )}
                </Card>
                <Card className="p-5">
                  <h2 className="text-lg font-bold text-[#002060]">{text.followUps}</h2>
                  {portal.followUps.length === 0 ? <p className="mt-3 text-sm text-slate-600">{text.empty}</p> : (
                    <ul className="mt-3 divide-y divide-slate-100">
                      {portal.followUps.map((followUp) => <li key={followUp.id} className="py-3 text-sm"><span className="font-semibold">{followUp.dueDate ?? "—"}</span><span className="ml-3 text-slate-600">{followUp.completed ? text.previous : followUp.status.replaceAll("_", " ")}</span></li>)}
                    </ul>
                  )}
                </Card>
              </div>

              <Card className="p-5">
                <h2 className="text-lg font-bold text-[#002060]">{text.reports}</h2>
                {portal.reports.length === 0 ? <p className="mt-3 text-sm text-slate-600">{text.empty}</p> : (
                  <ul className="mt-3 divide-y divide-slate-100">
                    {portal.reports.map((report) => (
                      <li key={report.id} className="py-4">
                        <div className="flex flex-wrap items-start justify-between gap-3">
                          <div>
                            <h3 className="font-semibold text-[#002060]">{report.documentName}</h3>
                            <p className="mt-1 text-sm text-slate-600">{report.category.replaceAll("_", " ")}</p>
                            <p className="mt-1 text-xs text-slate-500">{text.uploaded}: {report.uploadedAt.slice(0, 10)} · {text.released}: {report.releasedAt?.slice(0, 10) ?? "—"}</p>
                          </div>
                          <div className="flex flex-wrap gap-2">
                            <button type="button" disabled={busyId === report.id} onClick={() => void openReport(report.id, true)} className="min-h-11 rounded-lg border border-[#16724b] px-4 text-sm font-semibold text-[#16724b] disabled:opacity-60">{text.view}</button>
                            <button type="button" disabled={busyId === report.id} onClick={() => void openReport(report.id, false)} className="min-h-11 rounded-lg bg-[#16724b] px-4 text-sm font-semibold text-white disabled:opacity-60">{text.download}</button>
                          </div>
                        </div>
                        {report.allowPartnerSharing && (
                          <label className="mt-3 inline-flex min-h-11 items-center gap-2 text-sm text-slate-700">
                            <input type="checkbox" checked={report.partnerSharingEnabled} disabled={busyId === report.id} onChange={(event) => void updateSharing(report.id, event.target.checked)} />
                            {text.sharing}
                          </label>
                        )}
                      </li>
                    ))}
                  </ul>
                )}
              </Card>

              <Card className="p-5">
                <h2 className="text-lg font-bold text-[#002060]">{text.notifications}</h2>
                {portal.notifications.length === 0 ? <p className="mt-3 text-sm text-slate-600">{text.empty}</p> : (
                  <ul className="mt-3 divide-y divide-slate-100">
                    {portal.notifications.map((notification) => (
                      <li key={notification.id} className="flex flex-wrap items-center justify-between gap-3 py-3 text-sm">
                        <div>
                          <p className="font-semibold">{text.genericUpdate}</p>
                          <p className="mt-1 text-xs text-slate-500">{notification.createdAt.slice(0, 10)}</p>
                        </div>
                        {notification.readAt
                          ? <span className="text-xs text-slate-500">{text.read}</span>
                          : <button type="button" disabled={busyId === notification.id} onClick={() => void markRead(notification.id)} className="min-h-11 rounded-lg border border-[#002060]/30 px-3 text-xs font-semibold disabled:opacity-60">{text.markRead}</button>}
                      </li>
                    ))}
                  </ul>
                )}
              </Card>
            </>
          )}
        </div>
      )}
    </ManagementLayout>
  );
}
