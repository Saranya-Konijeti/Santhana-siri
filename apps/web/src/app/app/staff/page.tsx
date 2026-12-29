"use client";

import { useCallback, useEffect, useMemo, useState, type FormEvent } from "react";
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
type Team = { id: string; name: string; active: boolean; members: { counsellorId: string }[] };

const pageSize = 8;

export default function StaffManagementPage() {
  const { language } = useLanguage();
  const [doctors, setDoctors] = useState<Doctor[]>([]);
  const [phcs, setPhcs] = useState<Phc[]>([]);
  const [teams, setTeams] = useState<Team[]>([]);
  const [query, setQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [page, setPage] = useState(1);
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);
  const [temporaryPassword, setTemporaryPassword] = useState("");
  const [success, setSuccess] = useState("");
  const [teamName, setTeamName] = useState("");
  const [editing, setEditing] = useState<Doctor | null>(null);
  const [confirming, setConfirming] = useState<Doctor | null>(null);
  const [assigning, setAssigning] = useState<Doctor | null>(null);
  const [assignmentPhcId, setAssignmentPhcId] = useState("");
  const [editName, setEditName] = useState("");
  const [editDesignation, setEditDesignation] = useState("");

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
    actions: "Actions",
    edit: "Edit",
    assignPhc: "Assign PHC",
    activate: "Activate",
    deactivate: "Deactivate",
    teams: "Counselling teams",
    teamName: "Team name",
    addTeam: "Create team",
    temporaryPassword: "One-time temporary password",
    sharePassword: "Share this once through the programme's approved secure channel. It will not be shown again.",
    previous: "Previous",
    next: "Next",
    page: "Page",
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
    actions: "చర్యలు",
    edit: "సవరించండి",
    assignPhc: "పీహెచ్‌సీ కేటాయించండి",
    activate: "సక్రియం చేయండి",
    deactivate: "నిష్క్రియం చేయండి",
    teams: "కౌన్సెలింగ్ బృందాలు",
    teamName: "బృందం పేరు",
    addTeam: "బృందాన్ని సృష్టించండి",
    temporaryPassword: "ఒక్కసారి చూపించే తాత్కాలిక పాస్‌వర్డ్",
    sharePassword: "కార్యక్రమం ఆమోదించిన సురక్షిత మార్గంలో మాత్రమే పంచుకోండి. మళ్లీ చూపించబడదు.",
    previous: "మునుపటి",
    next: "తదుపరి",
    page: "పేజీ",
    confirmTitle: "వైద్యుడి ఖాతా స్థితిని మార్చాలా?",
    confirm: "నిర్ధారించండి",
    cancel: "రద్దు చేయండి",
    save: "మార్పులను భద్రపరచండి",
    loading: "సిబ్బంది వివరాలను లోడ్ చేస్తున్నాం…",
    none: "ఈ వడపోతలకు వైద్యులు లేరు.",
  };

  const loadData = useCallback(async () => {
    try {
      const [doctorRows, phcRows, teamRows] = await Promise.all([
        apiRequest<Doctor[]>("/organisation/doctors"),
        apiRequest<Phc[]>("/organisation/phcs"),
        apiRequest<Team[]>("/organisation/teams"),
      ]);
      setDoctors(doctorRows);
      setPhcs(phcRows);
      setTeams(teamRows);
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

  async function createTeam(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSaving(true);
    try {
      await apiRequest("/organisation/teams", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name: teamName, active: true }),
      });
      setTeamName("");
      setSuccess(language === "en" ? "Counselling team created." : "కౌన్సెలింగ్ బృందం సృష్టించబడింది.");
      await loadData();
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "Could not create team");
    } finally {
      setSaving(false);
    }
  }

  return (
    <ManagementLayout allowedRoles={["ADMIN"]} title={{ en: "Staff management", te: "సిబ్బంది నిర్వహణ" }}>
      {() => (
        <div className="mt-6 space-y-6">
          {error && <p role="alert" className="rounded-lg bg-red-50 px-4 py-3 text-sm text-red-800">{error}</p>}
          <Card className="p-5 sm:p-6">
            <h2 className="text-xl font-bold text-[#173f93]">{text.newDoctor}</h2>
            <form className="mt-5 grid gap-4 sm:grid-cols-2 lg:grid-cols-3" onSubmit={createDoctor}>
              <label className="text-sm font-semibold">{text.name}<Input name="doctor-name" className="mt-2" required minLength={2} maxLength={128} /></label>
              <label className="text-sm font-semibold">{text.username}<Input name="doctor-username" className="mt-2" required minLength={3} maxLength={128} /></label>
              <label className="text-sm font-semibold">{text.designation}<Input name="doctor-designation" className="mt-2" minLength={2} maxLength={128} /></label>
              <label className="text-sm font-semibold">{text.phc}
                <select name="doctor-phc" className="mt-2 min-h-11 w-full rounded-lg border border-[#173f93]/30 bg-white px-3 text-[#26324a]">
                  <option value="">{text.noPhc}</option>
                  {phcs.map((phc) => <option key={phc.id} value={phc.id}>{phc.code} — {phc.name}</option>)}
                </select>
                <span className="mt-1 block text-xs font-normal text-slate-600">{text.doctorPhcHint}</span>
              </label>
              <div className="flex items-end"><Button type="submit" disabled={saving} className="w-full bg-[#2f8752] text-white">{saving ? "…" : text.createDoctor}</Button></div>
            </form>
            {temporaryPassword && (
              <div className="mt-5 rounded-xl border border-amber-300 bg-amber-50 p-4" aria-live="polite">
                <p className="font-semibold text-[#173f93]">{text.temporaryPassword}</p>
                <code data-testid="temporary-password" className="mt-2 block break-all text-lg">{temporaryPassword}</code>
                <p className="mt-2 text-sm text-slate-700">{text.sharePassword}</p>
              </div>
            )}
          </Card>

          <Card className="p-5 sm:p-6">
            <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
              <h2 className="text-xl font-bold text-[#173f93]">{text.doctors}</h2>
              <div className="grid gap-3 sm:grid-cols-[minmax(16rem,1fr)_12rem]">
                <label className="sr-only" htmlFor="doctor-search">{text.search}</label>
                <Input id="doctor-search" value={query} onChange={(event) => { setQuery(event.target.value); setPage(1); }} placeholder={text.search} />
                <label className="sr-only" htmlFor="doctor-status">{text.status}</label>
                <select id="doctor-status" value={statusFilter} onChange={(event) => { setStatusFilter(event.target.value); setPage(1); }} className="min-h-11 rounded-lg border border-[#173f93]/30 bg-white px-3">
                  <option value="all">{text.all}</option>
                  <option value="true">{text.active}</option>
                  <option value="false">{text.inactive}</option>
                </select>
              </div>
            </div>
            <div className="mt-5 overflow-x-auto">
              <table className="w-full min-w-[760px] border-collapse text-left text-sm">
                <thead><tr className="border-b border-[#173f93]/20 text-slate-600"><th className="p-3">{text.doctor}</th><th className="p-3">{text.account}</th><th className="p-3">{text.designation}</th><th className="p-3">{text.assignedPhcs}</th><th className="p-3">{text.actions}</th></tr></thead>
                <tbody>
                  {visibleDoctors.map((doctor) => (
                    <tr key={doctor.id} className="border-b border-slate-100 align-top">
                      <td className="p-3"><span className="font-semibold text-[#173f93]">{doctor.user.person?.name ?? "—"}</span><span className="block text-xs text-slate-500">{doctor.user.username}</span></td>
                      <td className="p-3"><span className={`rounded-full px-2.5 py-1 text-xs font-semibold ${doctor.user.active ? "bg-emerald-50 text-emerald-800" : "bg-slate-100 text-slate-700"}`}>{doctor.user.active ? text.active : text.inactive}</span></td>
                      <td className="p-3">{doctor.designation ?? "—"}</td>
                      <td className="p-3">{doctor.phcAssignments.map(({ phc }) => phc.code).join(", ") || "—"}</td>
                      <td className="p-3"><div className="flex flex-wrap gap-2">
                        <Button onClick={() => { setEditing(doctor); setEditName(doctor.user.person?.name ?? ""); setEditDesignation(doctor.designation ?? ""); }} className="border border-[#173f93]/30 px-3">{text.edit}</Button>
                        <Button onClick={() => { setAssigning(doctor); setAssignmentPhcId(""); }} className="border border-[#173f93]/30 px-3">{text.assignPhc}</Button>
                        <Button onClick={() => setConfirming(doctor)} className="border border-[#173f93]/30 px-3">{doctor.user.active ? text.deactivate : text.activate}</Button>
                      </div></td>
                    </tr>
                  ))}
                  {visibleDoctors.length === 0 && <tr><td colSpan={5} className="p-8 text-center text-slate-600">{text.none}</td></tr>}
                </tbody>
              </table>
            </div>
            <div className="mt-4 flex items-center justify-between gap-3">
              <Button disabled={page <= 1} onClick={() => setPage((value) => Math.max(1, value - 1))} className="border border-[#173f93]/30 px-3">{text.previous}</Button>
              <p aria-live="polite" className="text-sm text-slate-600">{text.page} {page} / {pageCount} · {filteredDoctors.length}</p>
              <Button disabled={page >= pageCount} onClick={() => setPage((value) => Math.min(pageCount, value + 1))} className="border border-[#173f93]/30 px-3">{text.next}</Button>
            </div>
          </Card>

          <Card className="p-5 sm:p-6">
            <h2 className="text-xl font-bold text-[#173f93]">{text.teams}</h2>
            <form onSubmit={createTeam} className="mt-4 flex flex-col gap-3 sm:flex-row">
              <label htmlFor="team-name" className="sr-only">{text.teamName}</label>
              <Input id="team-name" value={teamName} onChange={(event) => setTeamName(event.target.value)} placeholder={text.teamName} required minLength={2} maxLength={128} />
              <Button type="submit" disabled={saving} className="shrink-0 bg-[#2f8752] text-white">{text.addTeam}</Button>
            </form>
            <ul className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {teams.map((team) => <li key={team.id} className="rounded-xl border border-[#173f93]/20 p-4"><p className="font-semibold text-[#173f93]">{team.name}</p><p className="mt-1 text-sm text-slate-600">{team.members.length} {language === "en" ? "members" : "సభ్యులు"}</p></li>)}
            </ul>
          </Card>

          <Dialog open={Boolean(editing)} title={text.edit} onClose={() => setEditing(null)}>
            <form onSubmit={saveDoctor} className="space-y-4">
              <label className="block text-sm font-semibold">{text.name}<Input className="mt-2" value={editName} onChange={(event) => setEditName(event.target.value)} required minLength={2} /></label>
              <label className="block text-sm font-semibold">{text.designation}<Input className="mt-2" value={editDesignation} onChange={(event) => setEditDesignation(event.target.value)} /></label>
              <div className="flex justify-end gap-2"><Button onClick={() => setEditing(null)} className="border border-[#173f93]/30">{text.cancel}</Button><Button type="submit" disabled={saving} className="bg-[#2f8752] text-white">{text.save}</Button></div>
            </form>
          </Dialog>

          <Dialog open={Boolean(confirming)} title={text.confirmTitle} onClose={() => setConfirming(null)}>
            <p className="text-sm text-slate-700">{confirming?.user.username} — {confirming?.user.active ? text.deactivate : text.activate}</p>
            <div className="mt-5 flex justify-end gap-2"><Button onClick={() => setConfirming(null)} className="border border-[#173f93]/30">{text.cancel}</Button><Button disabled={saving} onClick={() => void changeStatus()} className="bg-[#2f8752] text-white">{text.confirm}</Button></div>
          </Dialog>
          <Dialog open={Boolean(assigning)} title={text.assignPhc} onClose={() => setAssigning(null)}>
            <p className="text-sm text-slate-700">{assigning?.user.username}</p>
            <label className="mt-4 block text-sm font-semibold">{text.phc}
              <select value={assignmentPhcId} onChange={(event) => setAssignmentPhcId(event.target.value)} className="mt-2 min-h-11 w-full rounded-lg border border-[#173f93]/30 bg-white px-3">
                <option value="">{text.noPhc}</option>
                {phcs.map((phc) => <option key={phc.id} value={phc.id}>{phc.code} — {phc.name}</option>)}
              </select>
            </label>
            <div className="mt-5 flex justify-end gap-2"><Button onClick={() => setAssigning(null)} className="border border-[#173f93]/30">{text.cancel}</Button><Button disabled={saving || !assignmentPhcId} onClick={() => void assignPhc()} className="bg-[#2f8752] text-white">{text.confirm}</Button></div>
          </Dialog>
          <Toast message={success} />
        </div>
      )}
    </ManagementLayout>
  );
}
