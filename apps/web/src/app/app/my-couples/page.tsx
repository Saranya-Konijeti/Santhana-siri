"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { Card, Input } from "@/components/ui";
import { ManagementLayout } from "@/components/ManagementLayout";
import { useLanguage } from "@/components/LanguageProvider";
import { apiRequest } from "@/lib/api-client";

type CoupleRow = {
  id: string;
  coupleId: string;
  status: string;
  phc: { code: string; name: string };
  village: { name: string };
  registration: {
    registrationDate: string;
    femaleName: string;
    femaleAge: number;
    maleName: string;
    maleAge: number;
    contactNumber: string;
  } | null;
};

const pageSize = 10;

export default function MyCouplesPage() {
  const { language } = useLanguage();
  const [rows, setRows] = useState<CoupleRow[]>([]);
  const [query, setQuery] = useState("");
  const [status, setStatus] = useState("all");
  const [page, setPage] = useState(1);
  const [error, setError] = useState("");

  const text = language === "en" ? {
    title: "My couples",
    search: "Search ID or partner name",
    status: "Registration status",
    all: "All statuses",
    loading: "Loading assigned couples…",
    noRows: "No assigned couples match these filters.",
    coupleId: "Couple ID",
    partners: "Partners",
    location: "PHC / village",
    contact: "Contact",
    registered: "Registered",
    view: "View overview",
    previous: "Previous",
    next: "Next",
    page: "Page",
  } : {
    title: "నా దంపతులు",
    search: "ఐడీ లేదా భాగస్వామి పేరుతో వెతకండి",
    status: "నమోదు స్థితి",
    all: "అన్ని స్థితులు",
    loading: "కేటాయించిన దంపతులను లోడ్ చేస్తున్నాం…",
    noRows: "ఈ వడపోతలకు కేటాయించిన దంపతులు లేరు.",
    coupleId: "దంపతుల ఐడీ",
    partners: "భాగస్వాములు",
    location: "పీహెచ్‌సీ / గ్రామం",
    contact: "సంప్రదింపు",
    registered: "నమోదు తేదీ",
    view: "సారాంశం చూడండి",
    previous: "మునుపటి",
    next: "తదుపరి",
    page: "పేజీ",
  };

  const load = useCallback(async () => {
    try {
      setRows(await apiRequest<CoupleRow[]>("/couples/mine"));
      setError("");
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "Could not load couples");
    }
  }, []);

  useEffect(() => {
    void Promise.resolve().then(load);
  }, [load]);

  const filtered = useMemo(() => rows.filter((row) => {
    const registration = row.registration;
    const haystack = `${row.coupleId} ${registration?.femaleName ?? ""} ${registration?.maleName ?? ""}`.toLowerCase();
    return haystack.includes(query.toLowerCase()) && (status === "all" || row.status === status);
  }), [rows, query, status]);
  const pageCount = Math.max(1, Math.ceil(filtered.length / pageSize));
  const visible = filtered.slice((page - 1) * pageSize, page * pageSize);
  const statuses = [...new Set(rows.map((row) => row.status))].sort();

  return (
    <ManagementLayout allowedRoles={["COUNSELLOR"]} title={{ en: text.title, te: text.title }}>
      {() => (
        <div className="mt-6">
          {error && <p role="alert" className="rounded-lg bg-red-50 px-4 py-3 text-sm text-red-800">{error}</p>}
          <Card className="p-5 sm:p-6">
            <div className="grid gap-3 sm:grid-cols-[minmax(16rem,1fr)_14rem]">
              <label className="sr-only" htmlFor="my-couples-search">{text.search}</label>
              <Input id="my-couples-search" value={query} onChange={(event) => { setQuery(event.target.value); setPage(1); }} placeholder={text.search} />
              <label className="sr-only" htmlFor="my-couples-status">{text.status}</label>
              <select id="my-couples-status" value={status} onChange={(event) => { setStatus(event.target.value); setPage(1); }} className="min-h-11 rounded-lg border border-[#002060]/30 bg-white px-3">
                <option value="all">{text.all}</option>{statuses.map((value) => <option key={value} value={value}>{value.replaceAll("_", " ")}</option>)}
              </select>
            </div>
            <div className="mt-5 overflow-x-auto">
              <table className="w-full min-w-[850px] text-left text-sm">
                <thead><tr className="border-b border-[#002060]/20 text-slate-600"><th className="p-3">{text.coupleId}</th><th className="p-3">{text.partners}</th><th className="p-3">{text.location}</th><th className="p-3">{text.contact}</th><th className="p-3">{text.registered}</th><th className="p-3">{text.status}</th><th className="p-3">{text.view}</th></tr></thead>
                <tbody>
                  {visible.map((row) => <tr key={row.id} className="border-b border-slate-100">
                    <td className="p-3 font-semibold text-[#002060]">{row.coupleId}</td>
                    <td className="p-3">{row.registration?.femaleName} ({row.registration?.femaleAge})<span className="block">{row.registration?.maleName} ({row.registration?.maleAge})</span></td>
                    <td className="p-3">{row.phc.code}<span className="block">{row.village.name}</span></td>
                    <td className="p-3">{row.registration?.contactNumber ?? "—"}</td>
                    <td className="p-3">{row.registration ? new Date(row.registration.registrationDate).toLocaleDateString(language === "en" ? "en" : "te-IN") : "—"}</td>
                    <td className="p-3"><span className="rounded-full bg-slate-100 px-2.5 py-1 text-xs font-semibold text-slate-700">{row.status.replaceAll("_", " ")}</span></td>
                    <td className="p-3"><Link href={`/app/my-couples/${row.id}`} className="inline-flex min-h-11 items-center rounded-lg border border-[#002060]/30 px-3 font-semibold text-[#16724b] hover:bg-slate-50">{text.view}</Link></td>
                  </tr>)}
                  {visible.length === 0 && <tr><td colSpan={7} className="p-10 text-center text-slate-600">{rows.length ? text.noRows : text.loading}</td></tr>}
                </tbody>
              </table>
            </div>
            <div className="mt-4 flex items-center justify-between gap-3">
              <button type="button" disabled={page <= 1} onClick={() => setPage((value) => Math.max(1, value - 1))} className="min-h-11 rounded-lg border border-[#002060]/30 px-3 disabled:opacity-50">{text.previous}</button>
              <span aria-live="polite" className="text-sm text-slate-600">{text.page} {page}/{pageCount} · {filtered.length}</span>
              <button type="button" disabled={page >= pageCount} onClick={() => setPage((value) => Math.min(pageCount, value + 1))} className="min-h-11 rounded-lg border border-[#002060]/30 px-3 disabled:opacity-50">{text.next}</button>
            </div>
          </Card>
        </div>
      )}
    </ManagementLayout>
  );
}
