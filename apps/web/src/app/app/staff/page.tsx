"use client";

import { Fragment, useCallback, useEffect, useMemo, useState, type FormEvent } from "react";
import { Button, Card, Input } from "@/components/ui";
import { Dialog } from "@/components/Dialog";
import { Toast } from "@/components/Toast";
import { ManagementLayout } from "@/components/ManagementLayout";
import { useLanguage } from "@/components/LanguageProvider";
import { apiRequest } from "@/lib/api-client";

type Phc = { id: string; code: string; name: string; type: string };
type Doctor = {
  id: string;
  designation: string | null;
  user: { id: string; username: string; active: boolean; person: { name: string } | null };
  phcAssignments: { phc: Phc }[];
};
type CounsellorRosterRow = {
  id: string;
  counsellorId: string;
  user: { username: string; active: boolean; person: { name: string } | null };
  phcAssignments: { phc: { id: string; code: string } }[];
  assignments: { couple: { id: string; coupleId: string; status: string; phc: { code: string } } }[];
};
type DoctorCaseload = {
  phcs: { code: string; name: string }[];
  cases: {
    id: string;
    coupleId: string;
    status: string;
    phc: { code: string; name: string };
    assignments: { counsellor: { counsellorId: string; user: { username: string } } }[];
  }[];
  total: number;
  page: number;
  pageSize: number;
};

const pageSize = 8;

export default function StaffManagementPage() {
  const { language } = useLanguage();
  const [doctors, setDoctors] = useState<Doctor[]>([]);
  const [counsellors, setCounsellors] = useState<CounsellorRosterRow[]>([]);
  const [phcs, setPhcs] = useState<Phc[]>([]);
  const [query, setQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [page, setPage] = useState(1);
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);
  const [temporaryPassword, setTemporaryPassword] = useState("");
  const [success, setSuccess] = useState("");
  const [editing, setEditing] = useState<Doctor | null>(null);
  const [confirming, setConfirming] = useState<Doctor | null>(null);
  const [assigning, setAssigning] = useState<Doctor | null>(null);
  const [assignmentPhcId, setAssignmentPhcId] = useState("");
  const [editName, setEditName] = useState("");
  const [editDesignation, setEditDesignation] = useState("");
  const [caseloadDoctorId, setCaseloadDoctorId] = useState<string | null>(null);
  const [caseload, setCaseload] = useState<DoctorCaseload | null>(null);
  const [caseloadPage, setCaseloadPage] = useState(1);
  const [caseloadLoading, setCaseloadLoading] = useState(false);
  const [caseloadError, setCaseloadError] = useState("");

  const text = language === "en" ? {
    doctors: "Doctors",
    newDoctor: "Add a doctor",
    name: "Full name",
    username: "Username",
    designation: "Designation",
    phc: "Assigned PHC (optional)",
    doctorPhcHint: "Doctors need a PHC assignment to see it and create counsellors. You can assign one later from the doctor list.",
    noPhc: "No PHC assignment",
    createDoctor: "Create doctor",
    search: "Search name, username or designation",
    status: "Account status",
    all: "All accounts",
    active: "Active",
    inactive: "Inactive",
    doctor: "Doctor",
    account: "Account",
    assignedPhcs: "Assigned PHCs",
    caseload: "View doctor caseload",
    closeCaseload: "Hide caseload",
    casesUnderDoctor: "Cases in this doctor's PHCs",
    counsellorsUnderDoctor: "Counsellors linked to this doctor's PHCs and cases",
    cases: "Cases",
    coupleId: "Couple ID",
    phcName: "PHC",
    caseStatus: "Status",
    assignedCounsellor: "Assigned counsellor",
    noCases: "No couples are registered at this doctor's assigned PHCs.",
    noCounsellors: "No counsellors are assigned to this doctor's PHCs.",
    noPhcAssigned: "No active PHC assignment. Assign a PHC to view its caseload.",
    loadingCaseload: "Loading caseload…",
    caseloadFailed: "Could not load doctor caseload.",
    previous: "Previous",
    next: "Next",
    page: "Page",
    actions: "Actions",
    edit: "Edit",
    assignPhc: "Assign PHC",
    activate: "Activate",
    deactivate: "Deactivate",
    temporaryPassword: "One-time temporary password",
    sharePassword: "Share this once through the programme's approved secure channel. It will not be shown again.",
    confirmTitle: "Change doctor account status?",
    confirm: "Confirm",
    cancel: "Cancel",
    save: "Save changes",
    loading: "Loading staff records…",
    none: "No doctors match these filters.",
  } : {
    doctors: "వైద్యులు",
    newDoctor: "వైద్యుడిని చేర్చండి",
    name: "పూర్తి పేరు",
    username: "వినియోగదారు పేరు",
    designation: "హోదా",
    phc: "కేటాయించిన పీహెచ్‌సీ (ఐచ్ఛికం)",
    doctorPhcHint: "పీహెచ్‌సీని చూడటానికి, కౌన్సెలర్లను సృష్టించడానికి వైద్యుడికి పీహెచ్‌సీ కేటాయింపు అవసరం. వైద్యుల జాబితా నుంచి తర్వాత కూడా కేటాయించవచ్చు.",
    noPhc: "పీహెచ్‌సీ కేటాయించలేదు",
    createDoctor: "వైద్యుడిని సృష్టించండి",
    search: "పేరు, వినియోగదారు పేరు లేదా హోదాతో వెతకండి",
    status: "ఖాతా స్థితి",
    all: "అన్ని ఖాతాలు",
    active: "క్రియాశీలం",
    inactive: "నిష్క్రియం",
    doctor: "వైద్యుడు",
    account: "ఖాతా",
    assignedPhcs: "కేటాయించిన పీహెచ్‌సీలు",
    caseload: "వైద్యుడి కేసులను చూడండి",
    closeCaseload: "కేసుల వివరాలను దాచండి",
    casesUnderDoctor: "ఈ వైద్యుడి పీహెచ్‌సీలలోని కేసులు",
    counsellorsUnderDoctor: "ఈ వైద్యుడి పీహెచ్‌సీలు మరియు కేసులకు సంబంధించిన కౌన్సెలర్లు",
    cases: "కేసులు",
    coupleId: "దంపతుల ఐడీ",
    phcName: "పీహెచ్‌సీ",
    caseStatus: "స్థితి",
    assignedCounsellor: "కేటాయించిన కౌన్సెలర్",
    noCases: "ఈ వైద్యుడి పీహెచ్‌సీలలో దంపతుల నమోదు లేదు.",
    noCounsellors: "ఈ వైద్యుడి పీహెచ్‌సీలకు కౌన్సెలర్లు కేటాయించలేదు.",
    noPhcAssigned: "క్రియాశీల పీహెచ్‌సీ కేటాయింపు లేదు. కేసులు చూడటానికి పీహెచ్‌సీ కేటాయించండి.",
    loadingCaseload: "కేసుల వివరాలు లోడ్ అవుతున్నాయి…",
    caseloadFailed: "వైద్యుడి కేసుల వివరాలు లోడ్ కాలేదు.",
    previous: "మునుపటి",
    next: "తదుపరి",
    page: "పేజీ",
    actions: "చర్యలు",
    edit: "సవరించండి",
    assignPhc: "పీహెచ్‌సీ కేటాయించండి",
    activate: "సక్రియం చేయండి",
    deactivate: "నిష్క్రియం చేయండి",
    temporaryPassword: "ఒక్కసారి చూపించే తాత్కాలిక పాస్‌వర్డ్",
    sharePassword: "కార్యక్రమం ఆమోదించిన సురక్షిత మార్గంలో మాత్రమే పంచుకోండి. మళ్లీ చూపించబడదు.",
    confirmTitle: "వైద్యుడి ఖాతా స్థితిని మార్చాలా?",
    confirm: "నిర్ధారించండి",
    cancel: "రద్దు చేయండి",
    save: "మార్పులను భద్రపరచండి",
    loading: "సిబ్బంది వివరాలను లోడ్ చేస్తున్నాం…",
    none: "ఈ వడపోతలకు వైద్యులు లేరు.",
  };

  const loadData = useCallback(async () => {
    try {
      const [doctorRows, phcRows, counsellorRows] = await Promise.all([
        apiRequest<Doctor[]>("/organisation/doctors"),
        apiRequest<Phc[]>("/organisation/phcs"),
        apiRequest<CounsellorRosterRow[]>("/organisation/counsellors"),
      ]);
      setDoctors(doctorRows);
      setPhcs(phcRows);
      setCounsellors(counsellorRows);
      setError("");
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "Could not load staff records");
    }
  }, []);

  useEffect(() => {
    void Promise.resolve().then(loadData);
  }, [loadData]);

  const filteredDoctors = useMemo(() => doctors.filter((doctor) => {
    const textToSearch = `${doctor.user.person?.name ?? ""} ${doctor.user.username} ${doctor.designation ?? ""}`.toLowerCase();
    return textToSearch.includes(query.toLowerCase()) &&
      (statusFilter === "all" || String(doctor.user.active) === statusFilter);
  }), [doctors, query, statusFilter]);
  const pageCount = Math.max(1, Math.ceil(filteredDoctors.length / pageSize));
  const visibleDoctors = filteredDoctors.slice((page - 1) * pageSize, page * pageSize);

  async function createDoctor(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSaving(true);
    setError("");
    setSuccess("");
    setTemporaryPassword("");
    const formElement = event.currentTarget;
    const form = new FormData(formElement);
    try {
      const created = await apiRequest<{ temporaryPassword: string }>("/organisation/doctors", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: form.get("doctor-name"),
          username: form.get("doctor-username"),
          designation: form.get("doctor-designation") || undefined,
          phcId: form.get("doctor-phc") || undefined,
        }),
      });
      setTemporaryPassword(created.temporaryPassword);
      setSuccess(language === "en" ? "Doctor account created." : "వైద్యుడి ఖాతా సృష్టించబడింది.");
      formElement.reset();
      await loadData();
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "Could not create doctor");
    } finally {
      setSaving(false);
    }
  }

  async function saveDoctor(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!editing) return;
    setSaving(true);
    try {
      await apiRequest(`/organisation/doctors/${editing.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name: editName, designation: editDesignation.trim() || undefined }),
      });
      setEditing(null);
      setSuccess(language === "en" ? "Doctor profile updated." : "వైద్యుడి వివరాలు నవీకరించబడ్డాయి.");
      await loadData();
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "Could not update doctor");
    } finally {
      setSaving(false);
    }
  }

  async function changeStatus() {
    if (!confirming) return;
    setSaving(true);
    const endpoint = `/auth/admin/users/${confirming.user.id}/${confirming.user.active ? "deactivate" : "activate"}`;
    try {
      await apiRequest(endpoint, { method: "POST" });
      setConfirming(null);
      setSuccess(language === "en" ? "Doctor account status updated." : "వైద్యుడి ఖాతా స్థితి నవీకరించబడింది.");
      await loadData();
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "Could not change account status");
    } finally {
      setSaving(false);
    }
  }

  async function assignPhc() {
    if (!assigning || !assignmentPhcId) return;
    setSaving(true);
    try {
      await apiRequest(`/organisation/doctors/${assigning.id}/phc-assignments`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ phcId: assignmentPhcId }),
      });
      setAssigning(null);
      setSuccess(language === "en" ? "PHC assignment saved." : "పీహెచ్‌సీ కేటాయింపు భద్రపరచబడింది.");
      await loadData();
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "Could not assign PHC");
    } finally {
      setSaving(false);
    }
  }

  async function loadDoctorCaseload(doctorId: string, pageNumber: number) {
    setCaseloadLoading(true);
    setCaseloadError("");
    try {
      const result = await apiRequest<DoctorCaseload>(
        `/organisation/doctors/${doctorId}/caseload?page=${pageNumber}`,
      );
      setCaseload(result);
      setCaseloadPage(pageNumber);
    } catch (caught) {
      setCaseloadError(caught instanceof Error ? caught.message : text.caseloadFailed);
    } finally {
      setCaseloadLoading(false);
    }
  }

  function toggleDoctorCaseload(doctor: Doctor) {
    if (caseloadDoctorId === doctor.id) {
      setCaseloadDoctorId(null);
      setCaseload(null);
      setCaseloadError("");
      return;
    }
    setCaseloadDoctorId(doctor.id);
    setCaseload(null);
    setCaseloadPage(1);
    void loadDoctorCaseload(doctor.id, 1);
  }

  return (
    <ManagementLayout allowedRoles={["ADMIN"]} title={{ en: "Staff management", te: "సిబ్బంది నిర్వహణ" }}>
      {() => (
        <div className="mt-6 space-y-6">
          {error && <p role="alert" className="rounded-lg bg-red-50 px-4 py-3 text-sm text-red-800">{error}</p>}
          <Card className="p-5 sm:p-6">
            <h2 className="text-xl font-bold text-[#002060]">{text.newDoctor}</h2>
            <form className="mt-5 grid gap-4 sm:grid-cols-2 lg:grid-cols-3" onSubmit={createDoctor}>
              <label className="text-sm font-semibold">{text.name}<Input name="doctor-name" className="mt-2" required minLength={2} maxLength={128} /></label>
              <label className="text-sm font-semibold">{text.username}<Input name="doctor-username" className="mt-2" required minLength={3} maxLength={128} /></label>
              <label className="text-sm font-semibold">{text.designation}<Input name="doctor-designation" className="mt-2" minLength={2} maxLength={128} /></label>
              <label className="text-sm font-semibold">{text.phc}
                <select name="doctor-phc" className="mt-2 min-h-11 w-full rounded-lg border border-slate-300 bg-white px-3 text-[#1e293b]">
                  <option value="">{text.noPhc}</option>
                  {phcs.map((phc) => <option key={phc.id} value={phc.id}>{phc.code} — {phc.name}</option>)}
                </select>
                <span className="mt-1 block text-xs font-normal text-slate-600">{text.doctorPhcHint}</span>
              </label>
              <div className="flex items-end"><Button type="submit" disabled={saving} className="w-full bg-[#16724b] text-white">{saving ? "…" : text.createDoctor}</Button></div>
            </form>
            {temporaryPassword && (
              <div className="mt-5 rounded-xl border border-amber-300 bg-amber-50 p-4" aria-live="polite">
                <p className="font-semibold text-[#002060]">{text.temporaryPassword}</p>
                <code data-testid="temporary-password" className="mt-2 block break-all text-lg">{temporaryPassword}</code>
                <p className="mt-2 text-sm text-slate-700">{text.sharePassword}</p>
              </div>
            )}
          </Card>

          <Card className="p-5 sm:p-6">
            <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
              <h2 className="text-xl font-bold text-[#002060]">{text.doctors}</h2>
              <div className="grid gap-3 sm:grid-cols-[minmax(16rem,1fr)_12rem]">
                <label className="sr-only" htmlFor="doctor-search">{text.search}</label>
                <Input id="doctor-search" value={query} onChange={(event) => { setQuery(event.target.value); setPage(1); }} placeholder={text.search} />
                <label className="sr-only" htmlFor="doctor-status">{text.status}</label>
                <select id="doctor-status" value={statusFilter} onChange={(event) => { setStatusFilter(event.target.value); setPage(1); }} className="min-h-11 rounded-lg border border-slate-300 bg-white px-3">
                  <option value="all">{text.all}</option>
                  <option value="true">{text.active}</option>
                  <option value="false">{text.inactive}</option>
                </select>
              </div>
            </div>
            <div className="mt-5 overflow-x-auto">
              <table className="w-full min-w-[900px] border-collapse text-left text-sm">
                <thead><tr className="border-b border-slate-200 text-slate-600"><th className="p-3">{text.doctor}</th><th className="p-3">{text.account}</th><th className="p-3">{text.designation}</th><th className="p-3">{text.assignedPhcs}</th><th className="p-3">{text.actions}</th></tr></thead>
                <tbody>
                  {visibleDoctors.map((doctor) => (
                    <Fragment key={doctor.id}>
                    <tr key={doctor.id} className="border-b border-slate-100 align-top">
                      <td className="p-3"><span className="font-semibold text-[#002060]">{doctor.user.person?.name ?? "—"}</span><span className="block text-xs text-slate-500">{doctor.user.username}</span></td>
                      <td className="p-3"><span className={`rounded-full px-2.5 py-1 text-xs font-semibold ${doctor.user.active ? "bg-emerald-50 text-emerald-800" : "bg-slate-100 text-slate-700"}`}>{doctor.user.active ? text.active : text.inactive}</span></td>
                      <td className="p-3">{doctor.designation ?? "—"}</td>
                      <td className="p-3">{doctor.phcAssignments.map(({ phc }) => phc.code).join(", ") || "—"}</td>
                      <td className="p-3"><div className="flex flex-wrap gap-2">
                        <Button onClick={() => { setEditing(doctor); setEditName(doctor.user.person?.name ?? ""); setEditDesignation(doctor.designation ?? ""); }} className="border border-slate-300 px-3">{text.edit}</Button>
                        <Button onClick={() => { setAssigning(doctor); setAssignmentPhcId(""); }} className="border border-slate-300 px-3">{text.assignPhc}</Button>
                        <Button aria-expanded={caseloadDoctorId === doctor.id} onClick={() => toggleDoctorCaseload(doctor)} className="border border-slate-300 px-3">{caseloadDoctorId === doctor.id ? text.closeCaseload : text.caseload}</Button>
                        <Button onClick={() => setConfirming(doctor)} className="border border-slate-300 px-3">{doctor.user.active ? text.deactivate : text.activate}</Button>
                      </div></td>
                    </tr>
                    {caseloadDoctorId === doctor.id && <tr key={`${doctor.id}-caseload`} className="border-b border-slate-200 bg-slate-50">
                      <td colSpan={5} className="p-4 sm:p-5">
                        {caseloadLoading && <p role="status" className="text-sm text-slate-600">{text.loadingCaseload}</p>}
                        {caseloadError && <p role="alert" className="text-sm text-red-700">{caseloadError}</p>}
                        {!caseloadLoading && caseload && <>
                          <p className="font-semibold text-[#002060]">{text.casesUnderDoctor}: {caseload.phcs.map((item) => item.code).join(", ") || text.noPhcAssigned}</p>
                          <section className="mt-4">
                            <h3 className="font-semibold text-[#002060]">{text.counsellorsUnderDoctor}</h3>
                            {(() => {
                              const phcCodes = new Set(caseload.phcs.map((item) => item.code));
                              const scopedCounsellors = counsellors.filter((row) =>
                                row.phcAssignments.some(({ phc }) => phcCodes.has(phc.code)) ||
                                row.assignments.some(({ couple }) => phcCodes.has(couple.phc.code)),
                              );
                              return scopedCounsellors.length ? (
                                <ul className="mt-2 grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
                                  {scopedCounsellors.map((row) => {
                                    const assignedCount = row.assignments.filter(({ couple }) => phcCodes.has(couple.phc.code)).length;
                                    return <li key={row.id} className="rounded-lg border border-slate-200 bg-white p-3 text-sm">
                                      <span className="block font-semibold text-[#002060]">{row.user.person?.name ?? row.counsellorId}</span>
                                      <span className="text-slate-600">{row.counsellorId} · {row.user.username} · {assignedCount} {text.cases.toLowerCase()}</span>
                                    </li>;
                                  })}
                                </ul>
                              ) : <p className="mt-2 text-sm text-slate-600">{text.noCounsellors}</p>;
                            })()}
                          </section>
                          <section className="mt-5">
                            <h3 className="font-semibold text-[#002060]">{text.casesUnderDoctor} ({caseload.total})</h3>
                            {caseload.cases.length ? <div className="mt-2 overflow-x-auto rounded-lg border border-slate-200 bg-white">
                              <table className="w-full min-w-[620px] border-collapse text-left text-sm">
                                <thead className="bg-[#fff8eb] text-slate-700"><tr>
                                  <th className="p-3">{text.coupleId}</th><th className="p-3">{text.phcName}</th><th className="p-3">{text.caseStatus}</th><th className="p-3">{text.assignedCounsellor}</th>
                                </tr></thead>
                                <tbody>{caseload.cases.map((item) => <tr key={item.id} className="border-t border-slate-100">
                                  <td className="p-3 font-semibold text-[#002060]">{item.coupleId}</td>
                                  <td className="p-3">{item.phc.code}</td>
                                  <td className="p-3">{item.status}</td>
                                  <td className="p-3">{item.assignments[0] ? `${item.assignments[0].counsellor.counsellorId} (${item.assignments[0].counsellor.user.username})` : "—"}</td>
                                </tr>)}</tbody>
                              </table>
                            </div> : <p className="mt-2 text-sm text-slate-600">{text.noCases}</p>}
                            {caseload.total > caseload.pageSize && <div className="mt-3 flex items-center justify-between gap-3">
                              <Button disabled={caseloadPage <= 1 || caseloadLoading} onClick={() => void loadDoctorCaseload(doctor.id, caseloadPage - 1)} className="border border-slate-300 px-3">{text.previous}</Button>
                              <p aria-live="polite" className="text-sm text-slate-600">{text.page} {caseloadPage}/{Math.ceil(caseload.total / caseload.pageSize)}</p>
                              <Button disabled={caseloadPage >= Math.ceil(caseload.total / caseload.pageSize) || caseloadLoading} onClick={() => void loadDoctorCaseload(doctor.id, caseloadPage + 1)} className="border border-slate-300 px-3">{text.next}</Button>
                            </div>}
                          </section>
                        </>}
                      </td>
                    </tr>}
                    </Fragment>
                  ))}
                  {visibleDoctors.length === 0 && <tr><td colSpan={5} className="p-8 text-center text-slate-600">{text.none}</td></tr>}
                </tbody>
              </table>
            </div>
            <div className="mt-4 flex items-center justify-between gap-3">
              <Button disabled={page <= 1} onClick={() => setPage((value) => Math.max(1, value - 1))} className="border border-slate-300 px-3">{text.previous}</Button>
              <p aria-live="polite" className="text-sm text-slate-600">{text.page} {page} / {pageCount} · {filteredDoctors.length}</p>
              <Button disabled={page >= pageCount} onClick={() => setPage((value) => Math.min(pageCount, value + 1))} className="border border-slate-300 px-3">{text.next}</Button>
            </div>
          </Card>

          <Dialog open={Boolean(editing)} title={text.edit} onClose={() => setEditing(null)}>
            <form onSubmit={saveDoctor} className="space-y-4">
              <label className="block text-sm font-semibold">{text.name}<Input className="mt-2" value={editName} onChange={(event) => setEditName(event.target.value)} required minLength={2} /></label>
              <label className="block text-sm font-semibold">{text.designation}<Input className="mt-2" value={editDesignation} onChange={(event) => setEditDesignation(event.target.value)} /></label>
              <div className="flex justify-end gap-2"><Button onClick={() => setEditing(null)} className="border border-slate-300">{text.cancel}</Button><Button type="submit" disabled={saving} className="bg-[#16724b] text-white">{text.save}</Button></div>
            </form>
          </Dialog>

          <Dialog open={Boolean(confirming)} title={text.confirmTitle} onClose={() => setConfirming(null)}>
            <p className="text-sm text-slate-700">{confirming?.user.username} — {confirming?.user.active ? text.deactivate : text.activate}</p>
            <div className="mt-5 flex justify-end gap-2"><Button onClick={() => setConfirming(null)} className="border border-slate-300">{text.cancel}</Button><Button disabled={saving} onClick={() => void changeStatus()} className="bg-[#16724b] text-white">{text.confirm}</Button></div>
          </Dialog>
          <Dialog open={Boolean(assigning)} title={text.assignPhc} onClose={() => setAssigning(null)}>
            <p className="text-sm text-slate-700">{assigning?.user.username}</p>
            <label className="mt-4 block text-sm font-semibold">{text.phc}
              <select value={assignmentPhcId} onChange={(event) => setAssignmentPhcId(event.target.value)} className="mt-2 min-h-11 w-full rounded-lg border border-slate-300 bg-white px-3">
                <option value="">{text.noPhc}</option>
                {phcs.map((phc) => <option key={phc.id} value={phc.id}>{phc.code} — {phc.name}</option>)}
              </select>
            </label>
            <div className="mt-5 flex justify-end gap-2"><Button onClick={() => setAssigning(null)} className="border border-slate-300">{text.cancel}</Button><Button disabled={saving || !assignmentPhcId} onClick={() => void assignPhc()} className="bg-[#16724b] text-white">{text.confirm}</Button></div>
          </Dialog>
          <Toast message={success} />
        </div>
      )}
    </ManagementLayout>
  );
}
