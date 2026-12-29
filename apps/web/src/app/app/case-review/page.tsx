"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { Card } from "@/components/ui";
import { ManagementLayout } from "@/components/ManagementLayout";
import { useLanguage } from "@/components/LanguageProvider";
import { apiRequest } from "@/lib/api-client";
import { DoctorPatientSearch } from "@/components/DoctorPatientSearch";

type ReviewQueueItem = {
  id: string;
  coupleId: string;
  status: string;
  updatedAt: string;
  reviewClosed: boolean;
  reviewClosedAt: string | null;
  phc: { code: string; name: string };
  caseSummary: { signedAt: string | null; medicalOfficerName: string | null } | null;
};

export default function CaseReviewQueuePage() {
  const { language } = useLanguage();
  const [cases, setCases] = useState<ReviewQueueItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const text = language === "en"
    ? {
        title: "Case review queue",
        intro: "Cases within your active PHC assignment.",
        loading: "Loading assigned cases…",
        empty: "No assigned cases are available.",
        caseId: "Couple ID",
        phc: "PHC / UPHC",
        status: "Programme status",
        summary: "Doctor review",
        signed: "Signed",
        pending: "Review pending",
        closed: "Review completed",
        open: "Review case",
        error: "Could not load the assigned case list.",
      }
    : {
        title: "కేసు సమీక్ష జాబితా",
        intro: "మీ క్రియాశీల PHC కేటాయింపులోని కేసులు.",
        loading: "కేటాయించిన కేసులను లోడ్ చేస్తున్నాం…",
        empty: "కేటాయించిన కేసులు అందుబాటులో లేవు.",
        caseId: "దంపతుల ఐడీ",
        phc: "పీహెచ్‌సీ / యూపీహెచ్‌సీ",
        status: "కార్యక్రమ స్థితి",
        summary: "వైద్యుడి సమీక్ష",
        signed: "సంతకం చేశారు",
        pending: "సమీక్ష పెండింగ్",
        closed: "సమీక్ష పూర్తయింది",
        open: "కేసును సమీక్షించండి",
        error: "కేటాయించిన కేసుల జాబితాను లోడ్ చేయలేకపోయాం.",
      };

  const load = useCallback(async () => {
    setLoading(true);
    try {
      setCases(await apiRequest<ReviewQueueItem[]>("/case-sheet/review-queue"));
      setError("");
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : text.error);
    } finally {
      setLoading(false);
    }
  }, [text.error]);

  useEffect(() => {
    void Promise.resolve().then(load);
    const refresh = () => void load();
    window.addEventListener("focus", refresh);
    window.addEventListener("pageshow", refresh);
    return () => {
      window.removeEventListener("focus", refresh);
      window.removeEventListener("pageshow", refresh);
    };
  }, [load]);

  return (
    <ManagementLayout allowedRoles={["DOCTOR"]} title={{ en: text.title, te: text.title }}>
      {() => (
        <div className="mt-5 space-y-5">
          <p className="text-slate-700">{text.intro}</p>
          <DoctorPatientSearch title="Search patients by Couple ID or name" />
          {error && <p role="alert" className="rounded-lg bg-red-50 p-3 text-sm text-red-900">{error}</p>}
          {loading && <p role="status">{text.loading}</p>}
          {!loading && cases.length === 0 && <Card className="p-5 text-slate-600">{text.empty}</Card>}
          {cases.length > 0 && (
            <Card className="overflow-x-auto p-2 sm:p-4">
              <table className="w-full min-w-[46rem] border-collapse text-left text-sm">
                <thead>
                  <tr className="border-b border-[#173f93]/20 text-xs uppercase tracking-wide text-slate-500">
                    <th className="p-3">{text.caseId}</th>
                    <th className="p-3">{text.phc}</th>
                    <th className="p-3">{text.summary}</th>
                    <th className="p-3">{text.status}</th>
                    <th className="p-3"></th>
                  </tr>
                </thead>
                <tbody>
                  {cases.map((item) => (
                    <tr key={item.id} className="border-b border-slate-100">
                      <td className="p-3 font-semibold">{item.coupleId}</td>
                      <td className="p-3">{item.phc.code} · {item.phc.name}</td>
                      <td className="p-3 font-semibold text-[#0c2c6d]">
                        {item.reviewClosed ? <>{text.closed}{item.reviewClosedAt ? <span className="mt-1 block text-xs font-normal text-slate-500">{new Date(item.reviewClosedAt).toLocaleString(language === "en" ? "en" : "te-IN")}</span> : null}</> : item.caseSummary?.signedAt ? text.signed : text.pending}
                      </td>
                      <td className="p-3">{item.status.replaceAll("_", " ")}</td>
                      <td className="p-3">
                        <Link href={`/app/clinical-cases/${encodeURIComponent(item.id)}`} className="inline-flex min-h-11 items-center rounded-lg bg-[#2f8752] px-3 font-semibold text-white hover:bg-[#125b56]">
                          {text.open}
                        </Link>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </Card>
          )}
        </div>
      )}
    </ManagementLayout>
  );
}
