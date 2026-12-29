"use client";

import { useCallback, useEffect, useMemo, useState, type FormEvent } from "react";
import { Button, Card, Input } from "@/components/ui";
import { Dialog } from "@/components/Dialog";
import { ManagementLayout } from "@/components/ManagementLayout";
import { Toast } from "@/components/Toast";
import { useLanguage } from "@/components/LanguageProvider";
import { apiRequest } from "@/lib/api-client";

type Phc = { id: string; code: string; name: string; type: "PHC" | "UPHC" };
type Village = { id: string; name: string; code: string | null; phcId: string };
const pageSize = 8;

export default function LocationsPage() {
  const { language } = useLanguage();
  const [phcs, setPhcs] = useState<Phc[]>([]);
  const [villages, setVillages] = useState<Village[]>([]);
  const [selectedPhcId, setSelectedPhcId] = useState("");
  const [phcSearch, setPhcSearch] = useState("");
  const [villageSearch, setVillageSearch] = useState("");
  const [phcPage, setPhcPage] = useState(1);
  const [villagePage, setVillagePage] = useState(1);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [saving, setSaving] = useState(false);
  const [editingPhc, setEditingPhc] = useState<Phc | null>(null);
  const [editingVillage, setEditingVillage] = useState<Village | null>(null);
  const [editCode, setEditCode] = useState("");
  const [editName, setEditName] = useState("");
  const [editType, setEditType] = useState<"PHC" | "UPHC">("PHC");

  const text = language === "en" ? {
    addPhc: "Add a PHC or UPHC",
    code: "Facility code",
    name: "Facility name",
    type: "Facility type",
    phc: "PHC",
    uphc: "UPHC",
    createPhc: "Create facility",
    facilities: "Facilities",
    villages: "Villages",
    addVillage: "Add a village",
    villageName: "Village name",
    villageCode: "Village code (optional)",
    createVillage: "Create village",
    searchPhcs: "Search facilities",
    searchVillages: "Search villages",
    selected: "Selected facility",
    noPhcs: "No facilities match this search.",
    noVillages: "No villages match this search.",
    choose: "Select a facility to view its villages.",
    previous: "Previous",
    next: "Next",
    page: "Page",
    edit: "Edit",
    save: "Save changes",
    cancel: "Cancel",
    editFacility: "Edit facility",
    editVillage: "Edit village",
  } : {
    addPhc: "పీహెచ్‌సీ లేదా యూపీహెచ్‌సీ చేర్చండి",
    code: "కేంద్రం కోడ్",
    name: "కేంద్రం పేరు",
    type: "కేంద్రం రకం",
    phc: "పీహెచ్‌సీ",
    uphc: "యూపీహెచ్‌సీ",
    createPhc: "కేంద్రాన్ని సృష్టించండి",
    facilities: "ఆరోగ్య కేంద్రాలు",
    villages: "గ్రామాలు",
    addVillage: "గ్రామాన్ని చేర్చండి",
    villageName: "గ్రామం పేరు",
    villageCode: "గ్రామం కోడ్ (ఐచ్ఛికం)",
    createVillage: "గ్రామాన్ని సృష్టించండి",
    searchPhcs: "కేంద్రాల కోసం వెతకండి",
    searchVillages: "గ్రామాల కోసం వెతకండి",
    selected: "ఎంచుకున్న కేంద్రం",
    noPhcs: "ఈ వెతుకులాటకు కేంద్రాలు లేవు.",
    noVillages: "ఈ వెతుకులాటకు గ్రామాలు లేవు.",
    choose: "గ్రామాలను చూడటానికి కేంద్రాన్ని ఎంచుకోండి.",
    previous: "మునుపటి",
    next: "తదుపరి",
    page: "పేజీ",
    edit: "సవరించండి",
    save: "మార్పులను భద్రపరచండి",
    cancel: "రద్దు చేయండి",
    editFacility: "కేంద్రాన్ని సవరించండి",
    editVillage: "గ్రామాన్ని సవరించండి",
  };

  const loadPhcs = useCallback(async () => {
    try {
      const rows = await apiRequest<Phc[]>("/organisation/phcs");
      setPhcs(rows);
      setSelectedPhcId((selected) => selected || rows[0]?.id || "");
      setError("");
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "Could not load facilities");
    }
  }, []);

  useEffect(() => {
    void Promise.resolve().then(loadPhcs);
  }, [loadPhcs]);

  const loadVillages = useCallback(async () => {
    if (!selectedPhcId) {
      setVillages([]);
      return;
    }
    try {
      setVillages(await apiRequest<Village[]>(`/organisation/phcs/${selectedPhcId}/villages`));
      setError("");
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "Could not load villages");
    }
  }, [selectedPhcId]);

  useEffect(() => {
    void Promise.resolve().then(loadVillages);
  }, [loadVillages]);

  const filteredPhcs = useMemo(() => phcs.filter((phc) =>
    `${phc.code} ${phc.name} ${phc.type}`.toLowerCase().includes(phcSearch.toLowerCase()),
  ), [phcs, phcSearch]);
  const filteredVillages = useMemo(() => villages.filter((village) =>
    `${village.name} ${village.code ?? ""}`.toLowerCase().includes(villageSearch.toLowerCase()),
  ), [villages, villageSearch]);
  const phcPages = Math.max(1, Math.ceil(filteredPhcs.length / pageSize));
  const villagePages = Math.max(1, Math.ceil(filteredVillages.length / pageSize));
  const visiblePhcs = filteredPhcs.slice((phcPage - 1) * pageSize, phcPage * pageSize);
  const visibleVillages = filteredVillages.slice((villagePage - 1) * pageSize, villagePage * pageSize);
  const selectedPhc = phcs.find((phc) => phc.id === selectedPhcId);

  async function createPhc(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const formElement = event.currentTarget;
    const form = new FormData(formElement);
    setSaving(true);
    setError("");
    try {
      const created = await apiRequest<Phc>("/organisation/phcs", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          code: form.get("phc-code"),
          name: form.get("phc-name"),
          type: form.get("phc-type"),
        }),
      });
      formElement.reset();
      await loadPhcs();
      setSelectedPhcId(created.id);
      setSuccess(language === "en" ? "Facility created." : "ఆరోగ్య కేంద్రం సృష్టించబడింది.");
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "Could not create facility");
    } finally {
      setSaving(false);
    }
  }

  async function createVillage(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!selectedPhcId) return;
    const formElement = event.currentTarget;
    const form = new FormData(formElement);
    setSaving(true);
    setError("");
    try {
      await apiRequest(`/organisation/phcs/${selectedPhcId}/villages`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: form.get("village-name"),
          code: form.get("village-code") || undefined,
        }),
      });
      formElement.reset();
      await loadVillages();
      setSuccess(language === "en" ? "Village added." : "గ్రామం చేర్చబడింది.");
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "Could not create village");
    } finally {
      setSaving(false);
    }
  }

  async function savePhc(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!editingPhc) return;
    setSaving(true);
    try {
      await apiRequest(`/organisation/phcs/${editingPhc.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ code: editCode, name: editName, type: editType }),
      });
      setEditingPhc(null);
      setSuccess(language === "en" ? "Facility updated." : "కేంద్రం నవీకరించబడింది.");
      await loadPhcs();
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "Could not update facility");
    } finally {
      setSaving(false);
    }
  }

  async function saveVillage(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!editingVillage) return;
    setSaving(true);
    try {
      await apiRequest(`/organisation/villages/${editingVillage.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name: editName, code: editCode || null }),
      });
      setEditingVillage(null);
      setSuccess(language === "en" ? "Village updated." : "గ్రామం నవీకరించబడింది.");
      await loadVillages();
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "Could not update village");
    } finally {
      setSaving(false);
    }
  }

  return (
    <ManagementLayout allowedRoles={["ADMIN"]} title={{ en: "PHCs & villages", te: "పీహెచ్‌సీలు & గ్రామాలు" }}>
      {() => (
        <div className="mt-6 space-y-6">
          {error && <p role="alert" className="rounded-lg bg-red-50 px-4 py-3 text-sm text-red-800">{error}</p>}
          <Card className="p-5 sm:p-6">
            <h2 className="text-xl font-bold text-[#173f93]">{text.addPhc}</h2>
            <form onSubmit={createPhc} className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              <label className="text-sm font-semibold">{text.code}<Input className="mt-2" name="phc-code" required minLength={2} maxLength={32} /></label>
              <label className="text-sm font-semibold">{text.name}<Input className="mt-2" name="phc-name" required minLength={2} maxLength={128} /></label>
              <label className="text-sm font-semibold">{text.type}
                <select name="phc-type" className="mt-2 min-h-11 w-full rounded-lg border border-[#173f93]/30 bg-white px-3">
                  <option value="PHC">{text.phc}</option><option value="UPHC">{text.uphc}</option>
                </select>
              </label>
              <div className="flex items-end"><Button type="submit" disabled={saving} className="w-full bg-[#2f8752] text-white">{text.createPhc}</Button></div>
            </form>
          </Card>

          <div className="grid gap-6 xl:grid-cols-[minmax(0,1fr)_minmax(0,1.15fr)]">
            <Card className="min-w-0 p-5 sm:p-6">
              <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
                <h2 className="text-xl font-bold text-[#173f93]">{text.facilities}</h2>
                <label className="sr-only" htmlFor="phc-search">{text.searchPhcs}</label>
                <Input id="phc-search" value={phcSearch} onChange={(event) => { setPhcSearch(event.target.value); setPhcPage(1); }} placeholder={text.searchPhcs} />
              </div>
              <ul className="mt-4 divide-y divide-slate-100">
                {visiblePhcs.map((phc) => (
                  <li key={phc.id} className="flex items-center gap-2">
                    <button type="button" onClick={() => { setSelectedPhcId(phc.id); setVillagePage(1); setVillageSearch(""); }} aria-pressed={selectedPhcId === phc.id} className={`min-h-14 min-w-0 flex-1 rounded-lg px-3 py-3 text-left ${selectedPhcId === phc.id ? "bg-[#fff8e8]" : "hover:bg-slate-50"}`}>
                      <span className="font-semibold text-[#173f93]">{phc.code} — {phc.name}</span>
                      <span className="block text-xs text-slate-600">{phc.type}</span>
                    </button>
                    <Button aria-label={`${text.edit} ${phc.code}`} onClick={() => { setEditingPhc(phc); setEditCode(phc.code); setEditName(phc.name); setEditType(phc.type); }} className="border border-[#173f93]/30 px-3">{text.edit}</Button>
                  </li>
                ))}
                {visiblePhcs.length === 0 && <li className="py-8 text-center text-sm text-slate-600">{text.noPhcs}</li>}
              </ul>
              <div className="mt-4 flex items-center justify-between gap-2">
                <Button disabled={phcPage <= 1} onClick={() => setPhcPage((value) => Math.max(1, value - 1))} className="border border-[#173f93]/30 px-3">{text.previous}</Button>
                <span className="text-sm text-slate-600">{text.page} {phcPage}/{phcPages}</span>
                <Button disabled={phcPage >= phcPages} onClick={() => setPhcPage((value) => Math.min(phcPages, value + 1))} className="border border-[#173f93]/30 px-3">{text.next}</Button>
              </div>
            </Card>

            <Card className="min-w-0 p-5 sm:p-6">
              {selectedPhc ? (
                <>
                  <p className="text-sm text-slate-500">{text.selected}</p>
                  <h2 className="mt-1 text-xl font-bold text-[#173f93]">{selectedPhc.code} — {selectedPhc.name}</h2>
                  <form onSubmit={createVillage} className="mt-4 grid gap-3 sm:grid-cols-[1fr_1fr_auto]">
                    <label className="sr-only" htmlFor="village-name">{text.villageName}</label>
                    <Input id="village-name" name="village-name" placeholder={text.villageName} required minLength={2} maxLength={128} />
                    <label className="sr-only" htmlFor="village-code">{text.villageCode}</label>
                    <Input id="village-code" name="village-code" placeholder={text.villageCode} maxLength={32} />
                    <Button type="submit" disabled={saving} className="bg-[#2f8752] text-white">{text.createVillage}</Button>
                  </form>
                  <div className="mt-5 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                    <h3 className="font-semibold text-[#173f93]">{text.villages} ({villages.length})</h3>
                    <label className="sr-only" htmlFor="village-search">{text.searchVillages}</label>
                    <Input id="village-search" value={villageSearch} onChange={(event) => { setVillageSearch(event.target.value); setVillagePage(1); }} placeholder={text.searchVillages} />
                  </div>
                  <div className="mt-3 overflow-x-auto">
                    <table className="w-full min-w-[22rem] text-left text-sm">
                      <thead><tr className="border-b border-[#173f93]/20 text-slate-600"><th className="p-3">{text.villageName}</th><th className="p-3">{text.villageCode}</th><th className="p-3">{text.edit}</th></tr></thead>
                      <tbody>
                        {visibleVillages.map((village) => <tr key={village.id} className="border-b border-slate-100"><td className="p-3">{village.name}</td><td className="p-3">{village.code ?? "—"}</td><td className="p-3"><Button aria-label={`${text.edit} ${village.name}`} onClick={() => { setEditingVillage(village); setEditName(village.name); setEditCode(village.code ?? ""); }} className="border border-[#173f93]/30 px-3">{text.edit}</Button></td></tr>)}
                        {visibleVillages.length === 0 && <tr><td colSpan={3} className="p-6 text-center text-slate-600">{text.noVillages}</td></tr>}
                      </tbody>
                    </table>
                  </div>
                  <div className="mt-4 flex items-center justify-between gap-2">
                    <Button disabled={villagePage <= 1} onClick={() => setVillagePage((value) => Math.max(1, value - 1))} className="border border-[#173f93]/30 px-3">{text.previous}</Button>
                    <span className="text-sm text-slate-600">{text.page} {villagePage}/{villagePages}</span>
                    <Button disabled={villagePage >= villagePages} onClick={() => setVillagePage((value) => Math.min(villagePages, value + 1))} className="border border-[#173f93]/30 px-3">{text.next}</Button>
                  </div>
                </>
              ) : <p className="py-10 text-center text-slate-600">{text.choose}</p>}
            </Card>
          </div>
          <Dialog open={Boolean(editingPhc)} title={text.editFacility} onClose={() => setEditingPhc(null)}>
            <form onSubmit={savePhc} className="space-y-4">
              <label className="block text-sm font-semibold">{text.code}<Input className="mt-2" value={editCode} onChange={(event) => setEditCode(event.target.value)} required minLength={2} /></label>
              <label className="block text-sm font-semibold">{text.name}<Input className="mt-2" value={editName} onChange={(event) => setEditName(event.target.value)} required minLength={2} /></label>
              <label className="block text-sm font-semibold">{text.type}<select value={editType} onChange={(event) => setEditType(event.target.value as "PHC" | "UPHC")} className="mt-2 min-h-11 w-full rounded-lg border border-[#173f93]/30 bg-white px-3"><option value="PHC">{text.phc}</option><option value="UPHC">{text.uphc}</option></select></label>
              <div className="flex justify-end gap-2"><Button onClick={() => setEditingPhc(null)} className="border border-[#173f93]/30">{text.cancel}</Button><Button type="submit" disabled={saving} className="bg-[#2f8752] text-white">{text.save}</Button></div>
            </form>
          </Dialog>
          <Dialog open={Boolean(editingVillage)} title={text.editVillage} onClose={() => setEditingVillage(null)}>
            <form onSubmit={saveVillage} className="space-y-4">
              <label className="block text-sm font-semibold">{text.villageName}<Input className="mt-2" value={editName} onChange={(event) => setEditName(event.target.value)} required minLength={2} /></label>
              <label className="block text-sm font-semibold">{text.villageCode}<Input className="mt-2" value={editCode} onChange={(event) => setEditCode(event.target.value)} /></label>
              <div className="flex justify-end gap-2"><Button onClick={() => setEditingVillage(null)} className="border border-[#173f93]/30">{text.cancel}</Button><Button type="submit" disabled={saving} className="bg-[#2f8752] text-white">{text.save}</Button></div>
            </form>
          </Dialog>
          <Toast message={success} />
        </div>
      )}
    </ManagementLayout>
  );
}
