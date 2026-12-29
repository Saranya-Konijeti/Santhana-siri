"use client";

import { useState } from "react";
import Link from "next/link";
import { apiRequest } from "@/lib/api-client";

type PatientSearchResult = {
  id: string;
  coupleId: string;
  status: string;
  registration: { femaleName: string; maleName: string } | null;
};

export function DoctorPatientSearch({ title = "Patient Search" }: { title?: string }) {
  const [query, setQuery] = useState("");
  const [results, setResults] = useState<PatientSearchResult[]>([]);
  const [message, setMessage] = useState("");
  const [loading, setLoading] = useState(false);

  async function search(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const value = query.trim();
    if (value.length < 2) {
      setMessage("Enter at least 2 characters.");
      setResults([]);
      return;
    }
    setLoading(true);
    setMessage("");
    try {
      const matches = await apiRequest<PatientSearchResult[]>(
        `/organisation/couples/search?q=${encodeURIComponent(value)}`,
      );
      setResults(matches);
      if (!matches.length) setMessage("No patients found in your assigned PHCs.");
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Patient search failed.");
      setResults([]);
    } finally {
      setLoading(false);
    }
  }

  return (
    <section className="rounded-xl border border-slate-200 bg-white p-4 sm:p-5" aria-label={title}>
      <h2 className="text-lg font-bold text-[#0c2c6d]">{title}</h2>
      <form onSubmit={(event) => void search(event)} className="mt-3 flex flex-wrap gap-2">
        <label className="sr-only" htmlFor={`doctor-patient-search-${title.replaceAll(" ", "-")}`}>Search by Couple ID or patient name</label>
        <input
          id={`doctor-patient-search-${title.replaceAll(" ", "-")}`}
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          placeholder="Couple ID or patient/couple name"
          className="min-h-11 min-w-56 flex-1 rounded-lg border border-slate-300 px-3"
        />
        <button type="submit" disabled={loading} className="min-h-11 rounded-lg bg-[#0c2c6d] px-4 font-semibold text-white disabled:opacity-60">
          {loading ? "Searching…" : "Search"}
        </button>
      </form>
      {message && <p role="status" className="mt-3 text-sm text-slate-600">{message}</p>}
      {results.length > 0 && (
        <ul className="mt-3 divide-y divide-slate-100">
          {results.map((patient) => (
            <li key={patient.id} className="flex flex-wrap items-center justify-between gap-3 py-3">
              <div>
                <p className="font-semibold text-[#0c2c6d]">{patient.coupleId}</p>
                <p className="text-sm text-slate-600">
                  {[patient.registration?.femaleName, patient.registration?.maleName].filter(Boolean).join(" & ") || "Names not recorded"}
                </p>
              </div>
              <Link href={`/app/clinical-cases/${encodeURIComponent(patient.id)}`} className="inline-flex min-h-11 items-center rounded-lg border border-[#2f7a3a] px-3 font-semibold text-[#2f7a3a] hover:bg-green-50">
                Open patient record
              </Link>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
