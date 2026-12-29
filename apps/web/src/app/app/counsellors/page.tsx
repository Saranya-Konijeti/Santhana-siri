"use client";

import { useCallback, useEffect, useMemo, useState, type FormEvent } from "react";
import { Button, Card, Input } from "@/components/ui";
import { Dialog } from "@/components/Dialog";
import { Toast } from "@/components/Toast";
import { ManagementLayout } from "@/components/ManagementLayout";
import { useLanguage } from "@/components/LanguageProvider";
import { apiRequest } from "@/lib/api-client";

type Phc = { id: string; code: string; name: string };
type Counsellor = {
  id: string;
  counsellorId: string;
  designation: string | null;
  user: { id: string; username: string; active: boolean; person: { name: string; sex: "MALE" | "FEMALE" | "OTHER" | "UNKNOWN" } | null };
  phcAssignments: { phc: Phc }[];
  assignments: { couple: { id: string; coupleId: string; status: string; phc: { code: string; name: string } } }[];
};
type Team = { id: string; name: string; active: boolean; members: { counsellorId: string }[] };
type CoupleSearchResult = {
  id: string;
  coupleId: string;
  status: string;
  phc: { code: string; name: string };
  assignments: { counsellorId: string; counsellor: { counsellorId: string; user: { username: string } } }[];
};
type AssignmentHistory = {
  action: string;
  reason: string | null;
  changedAt: string;
  counsellor: { counsellorId: string; user: { username: string } };
};
const pageSize = 8;

export default function CounsellorManagementPage() {
  const { language } = useLanguage();
  const [phcs, setPhcs] = useState<Phc[]>([]);
  const [counsellors, setCounsellors] = useState<Counsellor[]>([]);
  const [teams, setTeams] = useState<Team[]>([]);
  const [query, setQuery] = useState("");
  const [phcFilter, setPhcFilter] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [page, setPage] = useState(1);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [saving, setSaving] = useState(false);
  const [temporaryPassword, setTemporaryPassword] = useState("");
  const [selectedCounsellor, setSelectedCounsellor] = useState<Counsellor | null>(null);
  const [confirming, setConfirming] = useState<Counsellor | null>(null);
  const [designation, setDesignation] = useState("");
  const [selectedTeam, setSelectedTeam] = useState("");
  const [teamName, setTeamName] = useState("");
  const [teamMember, setTeamMember] = useState("");
  const [coupleQuery, setCoupleQuery] = useState("");
  const [coupleResults, setCoupleResults] = useState<CoupleSearchResult[]>([]);
  const [couple, setCouple] = useState<CoupleSearchResult | null>(null);
  const [assignmentCounsellorId, setAssignmentCounsellorId] = useState("");
  const [assignmentReason, setAssignmentReason] = useState("");
  const [history, setHistory] = useState<AssignmentHistory[]>([]);
  const [confirmAssignment, setConfirmAssignment] = useState(false);

  const text = language === "en" ? {
    addCounsellor: "Create a counsellor account",
    name: "Full name",
    username: "Username",
    designation: "Designation",
    sex: "Counsellor sex",
    male: "Male",
    female: "Female",
    other: "Other",
    unknown: "Not specified",
    phc: "Assigned PHC",
    noAssignedPhcs: "No PHCs are assigned to your doctor account. Ask an administrator to assign one in Staff management, then refresh this page.",
    create: "Create counsellor",
    oneTimePassword: "One-time temporary password",
    secureShare: "Share once through the programme's approved secure channel. It will not be shown again.",
    search: "Search name, username or counsellor ID",
    filterPhc: "All assigned PHCs",
    status: "Account status",
    all: "All accounts",
    active: "Active",
    inactive: "Inactive",
    counsellor: "Counsellor",
    assignedPhcs: "Assigned PHCs",
    activeCases: "Assigned cases",
    viewCases: "View cases",
    noAssignedCases: "No active cases are assigned.",
    actions: "Actions",
    edit: "Edit designation",
    save: "Save changes",
    activate: "Activate",
    deactivate: "Deactivate",
    previous: "Previous",
    next: "Next",
    page: "Page",
    noRows: "No counsellors match these filters.",
    team: "Counselling teams",
    teamName: "Team name",
    createTeam: "Create team",
    chooseTeam: "Choose team",
    chooseCounsellor: "Choose counsellor",
    addMember: "Add team member",
    noTeams: "No team is assigned to your PHCs. Ask an administrator to configure the team first.",
    assignment: "Couple assignment",
    coupleSearch: "Search by Santhana Siri ID or sequence number",
    findCouple: "Search",
    noCouples: "No in-scope couple matched this ID or sequence number.",
    statusLabel: "Programme status",
    current: "Current assignment",
    chooseCaseOwner: "Choose counsellor",
    reason: "Assignment or reassignment reason",
    assign: "Assign counsellor",
    reassign: "Reassign counsellor",
    confirmTitle: "Confirm case assignment",
    confirm: "Confirm assignment",
    cancel: "Cancel",
    history: "Assignment history",
    noneHistory: "No assignment history.",
    loading: "Loading counsellors…",
    profileStatus: "Change counsellor account status?",
  } : {
    addCounsellor: "కౌన్సెలర్ ఖాతాను సృష్టించండి",
    name: "పూర్తి పేరు",
    username: "వినియోగదారు పేరు",
    designation: "హోదా",
    sex: "కౌన్సెలర్ లింగం",
    male: "పురుషుడు",
    female: "మహిళ",
    other: "ఇతరులు",
    unknown: "పేర్కొనలేదు",
    phc: "కేటాయించిన పీహెచ్‌సీ",
    noAssignedPhcs: "మీ వైద్య ఖాతాకు పీహెచ్‌సీలు కేటాయించబడలేదు. సిబ్బంది నిర్వహణలో ఒక పీహెచ్‌సీని కేటాయించమని నిర్వాహకుడిని అడిగి, ఈ పేజీని మళ్లీ లోడ్ చేయండి.",
    create: "కౌన్సెలర్‌ను సృష్టించండి",
    oneTimePassword: "ఒక్కసారి చూపించే తాత్కాలిక పాస్‌వర్డ్",
    secureShare: "కార్యక్రమం ఆమోదించిన సురక్షిత మార్గంలో మాత్రమే పంచుకోండి. మళ్లీ చూపించబడదు.",
    search: "పేరు, వినియోగదారు పేరు లేదా కౌన్సెలర్ ఐడీతో వెతకండి",
    filterPhc: "అన్ని కేటాయించిన పీహెచ్‌సీలు",
    status: "ఖాతా స్థితి",
    all: "అన్ని ఖాతాలు",
    active: "క్రియాశీలం",
    inactive: "నిష్క్రియం",
    counsellor: "కౌన్సెలర్",
    assignedPhcs: "కేటాయించిన పీహెచ్‌సీలు",
    activeCases: "కేటాయించిన కేసులు",
    viewCases: "కేసులను చూడండి",
    noAssignedCases: "క్రియాశీల కేసులు కేటాయించలేదు.",
    actions: "చర్యలు",
    edit: "హోదాను సవరించండి",
    save: "మార్పులను భద్రపరచండి",
    activate: "సక్రియం చేయండి",
    deactivate: "నిష్క్రియం చేయండి",
    previous: "మునుపటి",
    next: "తదుపరి",
    page: "పేజీ",
    noRows: "ఈ వడపోతలకు కౌన్సెలర్లు లేరు.",
    team: "కౌన్సెలింగ్ బృందాలు",
    teamName: "బృందం పేరు",
    createTeam: "బృందాన్ని సృష్టించండి",
    chooseTeam: "బృందాన్ని ఎంచుకోండి",
    chooseCounsellor: "కౌన్సెలర్‌ను ఎంచుకోండి",
    addMember: "బృంద సభ్యుడిని చేర్చండి",
    noTeams: "మీ పీహెచ్‌సీలకు బృందం కేటాయించలేదు. నిర్వాహకుడిని సంప్రదించండి.",
    assignment: "దంపతుల కేటాయింపు",
    coupleSearch: "సంతాన సిరి ఐడీ లేదా సీరియల్ నంబర్‌తో వెతకండి",
    findCouple: "వెతకండి",
    noCouples: "ఈ ఐడీ లేదా సీరియల్ నంబర్‌కు పరిధిలోని దంపతులు లేరు.",
    statusLabel: "కార్యక్రమ స్థితి",
    current: "ప్రస్తుత కేటాయింపు",
    chooseCaseOwner: "కౌన్సెలర్‌ను ఎంచుకోండి",
    reason: "కేటాయింపు లేదా బదిలీ కారణం",
    assign: "కౌన్సెలర్‌ను కేటాయించండి",
    reassign: "కౌన్సెలర్‌ను మార్చండి",
    confirmTitle: "కేసు కేటాయింపును నిర్ధారించండి",
    confirm: "కేటాయింపును నిర్ధారించండి",
    cancel: "రద్దు చేయండి",
    history: "కేటాయింపు చరిత్ర",
    noneHistory: "కేటాయింపు చరిత్ర లేదు.",
    loading: "కౌన్సెలర్లను లోడ్ చేస్తున్నాం…",
    profileStatus: "కౌన్సెలర్ ఖాతా స్థితిని మార్చాలా?",
  };

  const loadData = useCallback(async () => {
    try {
      const [phcRows, counsellorRows, teamRows] = await Promise.all([
        apiRequest<Phc[]>("/organisation/phcs"),
        apiRequest<Counsellor[]>("/organisation/counsellors"),
        apiRequest<Team[]>("/organisation/teams"),
      ]);
      setPhcs(phcRows);
      setCounsellors(counsellorRows);
      setTeams(teamRows);
      setSelectedTeam((current) => current || teamRows[0]?.id || "");
      setTeamMember((current) => current || counsellorRows[0]?.id || "");
      setError("");
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "Could not load counsellors");
    }
  }, []);

  useEffect(() => {
    void Promise.resolve().then(loadData);
  }, [loadData]);

  const filtered = useMemo(() => counsellors.filter((row) => {
    const searchText = `${row.user.person?.name ?? ""} ${row.user.username} ${row.counsellorId}`.toLowerCase();
    return searchText.includes(query.toLowerCase()) &&
      (!phcFilter || row.phcAssignments.some(({ phc }) => phc.id === phcFilter)) &&
      (statusFilter === "all" || String(row.user.active) === statusFilter);
  }), [counsellors, query, phcFilter, statusFilter]);
  const pageCount = Math.max(1, Math.ceil(filtered.length / pageSize));
  const visibleRows = filtered.slice((page - 1) * pageSize, page * pageSize);

  async function createCounsellor(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const formElement = event.currentTarget;
    const form = new FormData(formElement);
    setSaving(true);
    setError("");
    setTemporaryPassword("");
    try {
      const created = await apiRequest<{ temporaryPassword: string }>("/organisation/counsellors", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: form.get("counsellor-name"),
          username: form.get("counsellor-username"),
          designation: form.get("counsellor-designation") || undefined,
          sex: form.get("counsellor-sex"),
          phcId: form.get("counsellor-phc"),
        }),
      });
      formElement.reset();
      setTemporaryPassword(created.temporaryPassword);
      setSuccess(language === "en" ? "Counsellor account created." : "కౌన్సెలర్ ఖాతా సృష్టించబడింది.");
      await loadData();
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "Could not create counsellor");
    } finally {
      setSaving(false);
    }
  }

  async function saveDesignation(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!selectedCounsellor) return;
    setSaving(true);
    try {
      await apiRequest(`/organisation/counsellors/${selectedCounsellor.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ designation: designation.trim() || undefined }),
      });
      setSelectedCounsellor(null);
      setSuccess(language === "en" ? "Designation updated." : "హోదా నవీకరించబడింది.");
      await loadData();
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "Could not update counsellor");
    } finally {
      setSaving(false);
    }
  }

  async function changeStatus() {
    if (!confirming) return;
    setSaving(true);
    try {
      await apiRequest(`/organisation/counsellors/${confirming.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ active: !confirming.user.active }),
      });
      setConfirming(null);
      setSuccess(language === "en" ? "Counsellor account status updated." : "కౌన్సెలర్ ఖాతా స్థితి నవీకరించబడింది.");
      await loadData();
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "Could not change account status");
    } finally {
      setSaving(false);
    }
  }

  async function addTeamMember(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!selectedTeam || !teamMember) return;
    setSaving(true);
    try {
      await apiRequest(`/organisation/teams/${selectedTeam}/members/${teamMember}`, { method: "POST" });
      setSuccess(language === "en" ? "Team member added." : "బృంద సభ్యుడిని చేర్చారు.");
      await loadData();
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "Could not add team member");
    } finally {
      setSaving(false);
    }
  }

  async function createTeam(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSaving(true);
    setError("");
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

  async function searchCouples(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    setCouple(null);
    setHistory([]);
    try {
      const normalizedQuery = coupleQuery.trim();
      setCoupleResults(await apiRequest<CoupleSearchResult[]>(`/organisation/couples/search?q=${encodeURIComponent(normalizedQuery)}`));
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "Could not search couples");
    }
  }

  async function selectCouple(result: CoupleSearchResult) {
    setCouple(result);
    setCoupleResults([]);
    setAssignmentCounsellorId(result.assignments[0]?.counsellorId ?? "");
    try {
      setHistory(await apiRequest<AssignmentHistory[]>(`/organisation/couples/${result.id}/assignment/history`));
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "Could not load assignment history");
    }
  }

  async function submitAssignment() {
    if (!couple || !assignmentCounsellorId) return;
    setSaving(true);
    try {
      await apiRequest(`/organisation/couples/${couple.id}/assignment`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ counsellorId: assignmentCounsellorId, reason: assignmentReason }),
      });
      setConfirmAssignment(false);
      setSuccess(language === "en" ? "Case assignment saved." : "కేసు కేటాయింపు భద్రపరచబడింది.");
      setAssignmentReason("");
      await loadData();
      await searchSelectedCouple(couple.coupleId);
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "Could not save assignment");
    } finally {
      setSaving(false);
    }
  }

  async function searchSelectedCouple(id: string) {
    const matches = await apiRequest<CoupleSearchResult[]>(`/organisation/couples/search?q=${encodeURIComponent(id)}`);
    const match = matches.find((item) => item.id === couple?.id);
    if (match) await selectCouple(match);
  }

  return (
    <ManagementLayout allowedRoles={["ADMIN", "DOCTOR"]} title={{ en: "Counsellors & teams", te: "కౌన్సెలర్లు & బృందాలు" }}>
      {(principal) => (
        <div className="mt-6 space-y-6">
          {error && <p role="alert" className="rounded-lg bg-red-50 px-4 py-3 text-sm text-red-800">{error}</p>}
          {principal.role === "DOCTOR" && <Card className="p-5 sm:p-6">
            <h2 className="text-xl font-bold text-[#002060]">{text.addCounsellor}</h2>
            <form onSubmit={createCounsellor} className="mt-5 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              <label className="text-sm font-semibold">{text.name}<Input name="counsellor-name" className="mt-2" required minLength={2} maxLength={128} /></label>
              <label className="text-sm font-semibold">{text.username}<Input name="counsellor-username" className="mt-2" required minLength={3} maxLength={128} /></label>
              <label className="text-sm font-semibold">{text.designation}<Input name="counsellor-designation" className="mt-2" minLength={2} maxLength={128} /></label>
                      <label className="text-sm font-semibold">{text.sex}
                        <select name="counsellor-sex" className="mt-2 min-h-11 w-full rounded-lg border border-slate-300 bg-white px-3">
                          <option value="UNKNOWN">{text.unknown}</option><option value="MALE">{text.male}</option><option value="FEMALE">{text.female}</option><option value="OTHER">{text.other}</option>
                        </select>
                      </label>
              <label className="text-sm font-semibold">{text.phc}
                <select name="counsellor-phc" required className="mt-2 min-h-11 w-full rounded-lg border border-slate-300 bg-white px-3">
                  <option value="">{text.phc}</option>
                  {phcs.map((phc) => <option key={phc.id} value={phc.id}>{phc.code} — {phc.name}</option>)}
                </select>
              </label>
              {!error && phcs.length === 0 && <p role="status" className="text-sm text-amber-800 sm:col-span-2 lg:col-span-4">{text.noAssignedPhcs}</p>}
              <div className="sm:col-span-2 lg:col-span-4"><Button type="submit" disabled={saving || phcs.length === 0} className="bg-[#16724b] text-white">{saving ? "…" : text.create}</Button></div>
            </form>
            {temporaryPassword && <div className="mt-5 rounded-xl border border-amber-300 bg-amber-50 p-4" aria-live="polite">
              <p className="font-semibold text-[#002060]">{text.oneTimePassword}</p><code data-testid="temporary-password" className="mt-2 block break-all text-lg">{temporaryPassword}</code><p className="mt-2 text-sm text-slate-700">{text.secureShare}</p>
            </div>}
          </Card>}

          <Card className="p-5 sm:p-6">
            <div className="flex flex-col gap-3 lg:flex-row lg:items-end lg:justify-between">
              <h2 className="text-xl font-bold text-[#002060]">{text.counsellor}</h2>
              <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                <label className="sr-only" htmlFor="counsellor-search">{text.search}</label>
                <Input id="counsellor-search" value={query} onChange={(event) => { setQuery(event.target.value); setPage(1); }} placeholder={text.search} />
                <label className="sr-only" htmlFor="counsellor-phc-filter">{text.filterPhc}</label>
                <select id="counsellor-phc-filter" value={phcFilter} onChange={(event) => { setPhcFilter(event.target.value); setPage(1); }} className="min-h-11 rounded-lg border border-slate-300 bg-white px-3">
                  <option value="">{text.filterPhc}</option>{phcs.map((phc) => <option key={phc.id} value={phc.id}>{phc.code}</option>)}
                </select>
                <label className="sr-only" htmlFor="counsellor-status">{text.status}</label>
                <select id="counsellor-status" value={statusFilter} onChange={(event) => { setStatusFilter(event.target.value); setPage(1); }} className="min-h-11 rounded-lg border border-slate-300 bg-white px-3">
                  <option value="all">{text.all}</option><option value="true">{text.active}</option><option value="false">{text.inactive}</option>
                </select>
              </div>
            </div>
            <div className="mt-5 overflow-x-auto">
              <table className="w-full min-w-[850px] text-left text-sm">
                <thead><tr className="border-b border-slate-200 text-slate-600"><th className="p-3">{text.counsellor}</th><th className="p-3">{text.designation}</th><th className="p-3">{text.assignedPhcs}</th><th className="p-3">{text.activeCases}</th><th className="p-3">{text.status}</th><th className="p-3">{text.actions}</th></tr></thead>
                <tbody>
                  {visibleRows.map((row) => <tr key={row.id} className="border-b border-slate-100 align-top">
                    <td className="p-3"><span className="font-semibold text-[#002060]">{row.user.person?.name ?? row.counsellorId}</span><span className="block text-xs text-slate-500">{row.counsellorId} · {row.user.username} · {row.user.person?.sex === "MALE" ? text.male : row.user.person?.sex === "FEMALE" ? text.female : row.user.person?.sex === "OTHER" ? text.other : text.unknown}</span></td>
                    <td className="p-3">{row.designation ?? "—"}</td>
                    <td className="p-3">{row.phcAssignments.map(({ phc }) => phc.code).join(", ")}</td>
                    <td className="p-3">
                      <span className="font-semibold">{row.assignments.length}</span>
                      {row.assignments.length > 0 && <details className="mt-2 min-w-44">
                        <summary className="min-h-8 cursor-pointer text-xs font-semibold text-[#002060]">{text.viewCases}</summary>
                        <ul className="mt-2 space-y-2">
                          {row.assignments.map(({ couple: assignedCouple }) => <li key={assignedCouple.id} className="rounded-lg bg-slate-50 p-2 text-xs">
                            <span className="block font-semibold text-[#002060]">{assignedCouple.coupleId}</span>
                            <span className="text-slate-600">{assignedCouple.phc.code} · {assignedCouple.status}</span>
                          </li>)}
                        </ul>
                      </details>}
                      {row.assignments.length === 0 && <p className="mt-1 text-xs text-slate-500">{text.noAssignedCases}</p>}
                    </td>
                    <td className="p-3"><span className={`rounded-full px-2.5 py-1 text-xs font-semibold ${row.user.active ? "bg-emerald-50 text-emerald-800" : "bg-slate-100 text-slate-700"}`}>{row.user.active ? text.active : text.inactive}</span></td>
                    <td className="p-3"><div className="flex flex-wrap gap-2">
                      <Button onClick={() => { setSelectedCounsellor(row); setDesignation(row.designation ?? ""); }} className="border border-slate-300 px-3">{text.edit}</Button>
                      <Button onClick={() => setConfirming(row)} className="border border-slate-300 px-3">{row.user.active ? text.deactivate : text.activate}</Button>
                    </div></td>
                  </tr>)}
                  {visibleRows.length === 0 && <tr><td colSpan={6} className="p-8 text-center text-slate-600">{text.noRows}</td></tr>}
                </tbody>
              </table>
            </div>
            <div className="mt-4 flex items-center justify-between gap-3">
              <Button disabled={page <= 1} onClick={() => setPage((value) => Math.max(1, value - 1))} className="border border-slate-300 px-3">{text.previous}</Button>
              <span aria-live="polite" className="text-sm text-slate-600">{text.page} {page}/{pageCount} · {filtered.length}</span>
              <Button disabled={page >= pageCount} onClick={() => setPage((value) => Math.min(pageCount, value + 1))} className="border border-slate-300 px-3">{text.next}</Button>
            </div>
          </Card>

          <div className="grid gap-6 xl:grid-cols-2">
            <Card className="p-5 sm:p-6">
              <h2 className="text-xl font-bold text-[#002060]">{text.team}</h2>
              {principal.role === "ADMIN" && <form onSubmit={createTeam} className="mt-4 flex flex-col gap-3 sm:flex-row">
                <label htmlFor="team-name" className="sr-only">{text.teamName}</label>
                <Input id="team-name" value={teamName} onChange={(event) => setTeamName(event.target.value)} placeholder={text.teamName} required minLength={2} maxLength={128} />
                <Button type="submit" disabled={saving} className="shrink-0 bg-[#16724b] text-white">{text.createTeam}</Button>
              </form>}
              {teams.length ? <form onSubmit={addTeamMember} className="mt-4 grid gap-3 sm:grid-cols-3">
                <label className="sr-only" htmlFor="team-select">{text.chooseTeam}</label>
                <select id="team-select" value={selectedTeam} onChange={(event) => setSelectedTeam(event.target.value)} className="min-h-11 rounded-lg border border-slate-300 bg-white px-3">
                  {teams.map((team) => <option key={team.id} value={team.id}>{team.name}</option>)}
                </select>
                <label className="sr-only" htmlFor="team-counsellor">{text.chooseCounsellor}</label>
                <select id="team-counsellor" value={teamMember} onChange={(event) => setTeamMember(event.target.value)} className="min-h-11 rounded-lg border border-slate-300 bg-white px-3">
                  {counsellors.map((row) => <option key={row.id} value={row.id}>{row.counsellorId} — {row.user.username} · {row.user.person?.sex === "MALE" ? text.male : row.user.person?.sex === "FEMALE" ? text.female : row.user.person?.sex === "OTHER" ? text.other : text.unknown}</option>)}
                </select>
                <Button type="submit" disabled={saving} className="bg-[#16724b] text-white">{text.addMember}</Button>
              </form> : <p className="mt-4 rounded-lg bg-slate-50 p-4 text-sm text-slate-600">{text.noTeams}</p>}
              <ul className="mt-4 grid gap-3 sm:grid-cols-2">
                {teams.map((team) => <li key={team.id} className="rounded-xl border border-slate-200 p-4"><p className="font-semibold text-[#002060]">{team.name}</p><p className="mt-1 text-sm text-slate-600">{team.members.length} {language === "en" ? "members" : "సభ్యులు"}</p></li>)}
              </ul>
            </Card>

            <Card className="p-5 sm:p-6">
              <h2 className="text-xl font-bold text-[#002060]">{text.assignment}</h2>
              <form onSubmit={searchCouples} className="mt-4 flex flex-col gap-3 sm:flex-row">
                <label className="sr-only" htmlFor="couple-search">{text.coupleSearch}</label>
                <Input id="couple-search" value={coupleQuery} onChange={(event) => setCoupleQuery(event.target.value)} placeholder={text.coupleSearch} required minLength={2} maxLength={64} />
                <Button type="submit" className="bg-[#16724b] text-white">{text.findCouple}</Button>
              </form>
              {coupleResults.length > 0 && <ul className="mt-3 divide-y divide-slate-100 rounded-lg border border-slate-200">
                {coupleResults.map((result) => <li key={result.id}><button type="button" onClick={() => void selectCouple(result)} className="w-full p-3 text-left hover:bg-slate-50"><span className="font-semibold text-[#002060]">{result.coupleId}</span><span className="ml-2 text-sm text-slate-600">{result.phc.code} · {result.status}</span></button></li>)}
              </ul>}
              {coupleQuery && !couple && coupleResults.length === 0 && <p className="mt-3 text-sm text-slate-600">{text.noCouples}</p>}
              {couple && <div className="mt-4 rounded-xl border border-slate-200 p-4">
                <p className="font-semibold text-[#002060]">{couple.coupleId} · {couple.phc.code}</p>
                <p className="mt-1 text-sm text-slate-600">{text.statusLabel}: {couple.status}</p>
                <p className="mt-3 text-sm font-semibold">{text.current}: {couple.assignments[0] ? `${couple.assignments[0].counsellor.counsellorId} (${couple.assignments[0].counsellor.user.username})` : "—"}</p>
                <label className="mt-4 block text-sm font-semibold">{text.chooseCaseOwner}
                  <select id="couple-assignment-counsellor" value={assignmentCounsellorId} onChange={(event) => setAssignmentCounsellorId(event.target.value)} className="mt-2 min-h-11 w-full rounded-lg border border-slate-300 bg-white px-3">
                    <option value="">{text.chooseCaseOwner}</option>
                    {counsellors.filter((row) => row.user.active).map((row) => <option key={row.id} value={row.id}>{row.counsellorId} — {row.user.username}</option>)}
                  </select>
                </label>
                <label className="mt-4 block text-sm font-semibold">{text.reason}
                  <textarea value={assignmentReason} onChange={(event) => setAssignmentReason(event.target.value)} required minLength={5} maxLength={500} className="mt-2 min-h-24 w-full rounded-lg border border-slate-300 bg-white p-3" />
                </label>
                <Button disabled={!assignmentCounsellorId || assignmentReason.trim().length < 5} onClick={() => setConfirmAssignment(true)} className="mt-4 bg-[#16724b] text-white">
                  {couple.assignments.length ? text.reassign : text.assign}
                </Button>
                <h3 className="mt-5 font-semibold text-[#002060]">{text.history}</h3>
                <ol className="mt-2 space-y-2 text-sm">
                  {history.map((item, index) => <li key={`${item.changedAt}-${index}`} className="rounded-lg bg-slate-50 p-3">
                    <span className="font-semibold">{item.action}</span> · {item.counsellor.counsellorId} · {new Date(item.changedAt).toLocaleString(language === "en" ? "en" : "te-IN")}
                    {item.reason && <span className="block text-slate-600">{item.reason}</span>}
                  </li>)}
                  {history.length === 0 && <li className="text-slate-600">{text.noneHistory}</li>}
                </ol>
              </div>}
            </Card>
          </div>

          <Dialog open={Boolean(selectedCounsellor)} title={text.edit} onClose={() => setSelectedCounsellor(null)}>
            <form onSubmit={saveDesignation} className="space-y-4">
              <label className="block text-sm font-semibold">{text.designation}<Input className="mt-2" value={designation} onChange={(event) => setDesignation(event.target.value)} minLength={2} /></label>
              <div className="flex justify-end gap-2"><Button onClick={() => setSelectedCounsellor(null)} className="border border-slate-300">{text.cancel}</Button><Button type="submit" disabled={saving} className="bg-[#16724b] text-white">{text.save}</Button></div>
            </form>
          </Dialog>
          <Dialog open={Boolean(confirming)} title={text.profileStatus} onClose={() => setConfirming(null)}>
            <p className="text-sm text-slate-700">{confirming?.user.username} — {confirming?.user.active ? text.deactivate : text.activate}</p>
            <div className="mt-5 flex justify-end gap-2"><Button onClick={() => setConfirming(null)} className="border border-slate-300">{text.cancel}</Button><Button disabled={saving} onClick={() => void changeStatus()} className="bg-[#16724b] text-white">{text.confirmTitle}</Button></div>
          </Dialog>
          <Dialog open={confirmAssignment} title={text.confirmTitle} onClose={() => setConfirmAssignment(false)}>
            <p className="text-sm text-slate-700">{couple?.coupleId} — {assignmentReason}</p>
            <div className="mt-5 flex justify-end gap-2"><Button onClick={() => setConfirmAssignment(false)} className="border border-slate-300">{text.cancel}</Button><Button disabled={saving} onClick={() => void submitAssignment()} className="bg-[#16724b] text-white">{text.confirm}</Button></div>
          </Dialog>
          <Toast message={success} />
        </div>
      )}
    </ManagementLayout>
  );
}
