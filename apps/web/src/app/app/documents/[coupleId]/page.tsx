"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { Suspense, useCallback, useEffect, useState, type FormEvent } from "react";
import { Card, Input } from "@/components/ui";
import { ManagementLayout } from "@/components/ManagementLayout";
import { useLanguage } from "@/components/LanguageProvider";
import { apiRequest } from "@/lib/api-client";

type PartnerSex = "FEMALE" | "MALE";
type DocumentStatus =
  | "UPLOADED"
  | "PENDING_REVIEW"
  | "REVIEWED"
  | "APPROVED_FOR_RELEASE"
  | "RELEASED_TO_PATIENT"
  | "REJECTED"
  | "ARCHIVED";
type StaffReport = {
  id: string;
  documentName: string;
  category: string;
  description: string | null;
  partnerSex: PartnerSex | null;
  originalFileName: string;
  mimeType: string;
  fileSizeBytes: number;
  status: DocumentStatus;
  uploadedAt: string;
  uploadedByUserId: string;
  reviews: Array<{
    reviewStatus: DocumentStatus;
    reviewNotes: string | null;
    reviewerUserId: string;
    createdAt: string;
    releasedAt: string | null;
    releasedToPartnerSex: PartnerSex | null;
  }>;
};

const categories = [
  "LABORATORY",
  "ULTRASOUND",
  "SEMEN_ANALYSIS",
  "PRESCRIPTION",
  "SPECIALIST_CONSULTATION",
  "REFERRAL",
  "OTHER",
] as const;
const partnerSexes: PartnerSex[] = ["FEMALE", "MALE"];

function CoupleDocumentsContent() {
  const params = useParams<{ coupleId: string }>();
  const { language } = useLanguage();
  const [reports, setReports] = useState<StaffReport[]>([]);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [releaseRecipients, setReleaseRecipients] = useState<Record<string, PartnerSex[]>>({});
  const [reviewNotes, setReviewNotes] = useState<Record<string, string>>({});
  const [documentName, setDocumentName] = useState("");
  const [category, setCategory] = useState<(typeof categories)[number]>("LABORATORY");
  const [description, setDescription] = useState("");
  const [partnerScope, setPartnerScope] = useState<PartnerSex | "BOTH">("BOTH");
  const [file, setFile] = useState<File | null>(null);

  const text = language === "en"
    ? {
        title: "Medical documents",
        back: "Back to couple record",
        intro: "Uploads stay private until a doctor reviews and releases them to the selected partner or partners.",
        upload: "Upload a document",
        name: "Document name",
        category: "Category",
        description: "Description (optional)",
        partner: "Document access",
        both: "Both partners",
        female: "Female partner",
        male: "Male partner",
        file: "PDF, JPEG or PNG (up to 15 MB)",
        uploadButton: "Upload privately",
        loading: "Loading documents…",
        empty: "No documents have been uploaded for this couple.",
        uploaded: "Uploaded",
        uploadedBy: "Uploaded by",
        status: "Status",
        firstReviewStatus: "1st review completed",
        reviewNotes: "Review notes",
        recipients: "Release to",
        sendReview: "Submit for review",
        approve: "Approve for release",
        firstReviewComplete: "Mark 1st review completed",
        scheduleFollowUp: "Schedule follow-up",
        reject: "Reject",
        release: "Release to selected partner(s)",
        revoke: "Revoke patient access",
        archive: "Archive",
        view: "View document",
        noFile: "Choose a document first.",
        successUpload: "Document uploaded privately.",
        successUpdate: "Document status updated.",
        private: "Private until released",
      }
    : {
        title: "వైద్య పత్రాలు",
        back: "దంపతుల రికార్డుకు తిరిగి వెళ్లండి",
        intro: "వైద్యుడు సమీక్షించి ఎంచుకున్న భాగస్వామికి విడుదల చేసే వరకు పత్రాలు గోప్యంగా ఉంటాయి.",
        upload: "పత్రాన్ని అప్‌లోడ్ చేయండి",
        name: "పత్రం పేరు",
        category: "వర్గం",
        description: "వివరణ (ఐచ్ఛికం)",
        partner: "పత్రానికి ప్రాప్యత",
        both: "ఇద్దరు భాగస్వాములు",
        female: "మహిళ భాగస్వామి",
        male: "పురుష భాగస్వామి",
        file: "PDF, JPEG లేదా PNG (గరిష్ఠం 15 MB)",
        uploadButton: "గోప్యంగా అప్‌లోడ్ చేయండి",
        loading: "పత్రాలను లోడ్ చేస్తున్నాం…",
        empty: "ఈ దంపతులకు పత్రాలు అప్‌లోడ్ చేయలేదు.",
        uploaded: "అప్‌లోడ్ తేదీ",
        uploadedBy: "అప్‌లోడ్ చేసినవారు",
        status: "స్థితి",
        firstReviewStatus: "1వ సమీక్ష పూర్తయింది",
        reviewNotes: "సమీక్ష గమనికలు",
        recipients: "విడుదల చేయవలసినవారు",
        sendReview: "సమీక్షకు పంపండి",
        approve: "విడుదలకు ఆమోదించండి",
        firstReviewComplete: "1వ సమీక్ష పూర్తయినట్లు గుర్తించండి",
        scheduleFollowUp: "తదుపరి సందర్శన షెడ్యూల్ చేయండి",
        reject: "తిరస్కరించండి",
        release: "ఎంచుకున్న భాగస్వామికి విడుదల చేయండి",
        revoke: "రోగి ప్రాప్యతను ఉపసంహరించండి",
        archive: "ఆర్కైవ్ చేయండి",
        view: "పత్రాన్ని చూడండి",
        noFile: "ముందుగా పత్రాన్ని ఎంచుకోండి.",
        successUpload: "పత్రం గోప్యంగా అప్‌లోడ్ చేయబడింది.",
        successUpdate: "పత్ర స్థితి నవీకరించబడింది.",
        private: "విడుదల చేసే వరకు గోప్యం",
      };

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const result = await apiRequest<StaffReport[]>(
        `/couples/${encodeURIComponent(params.coupleId)}/documents`,
      );
      setReports(result);
      setError("");
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "Could not load documents.");
    } finally {
      setLoading(false);
    }
  }, [params.coupleId]);

  useEffect(() => {
    void Promise.resolve().then(load);
  }, [load]);

  async function uploadDocument(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    setNotice("");
    if (!file) {
      setError(text.noFile);
      return;
    }
    const form = event.currentTarget;
    const formData = new FormData();
    formData.set("documentName", documentName);
    formData.set("category", category);
    formData.set("description", description);
    formData.set("partnerScope", partnerScope);
    formData.set("file", file);
    setSubmitting(true);
    try {
      await apiRequest(
        `/couples/${encodeURIComponent(params.coupleId)}/documents`,
        { method: "POST", body: formData },
      );
      setDocumentName("");
      setDescription("");
      setFile(null);
      form.reset();
      setNotice(text.successUpload);
      await load();
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "Document upload failed.");
    } finally {
      setSubmitting(false);
    }
  }

  async function changeStatus(
    report: StaffReport,
    status: DocumentStatus,
  ) {
    setError("");
    setNotice("");
    const recipients = releaseRecipients[report.id] ??
      (report.partnerSex ? [report.partnerSex] : partnerSexes);
    try {
      await apiRequest(`/documents/${encodeURIComponent(report.id)}/status`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          status,
          notes: reviewNotes[report.id] ?? "",
          releasedPartnerSexes:
            status === "RELEASED_TO_PATIENT" ? recipients : [],
        }),
      });
      setNotice(text.successUpdate);
      await load();
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "Document update failed.");
    }
  }

  async function openDocument(reportId: string) {
    const popup = window.open("about:blank", "_blank");
    if (!popup) {
      setError(language === "en" ? "Allow pop-ups to view the document." : "పత్రాన్ని చూడటానికి పాప్-అప్‌లను అనుమతించండి.");
      return;
    }
    popup.opener = null;
    setError("");
    try {
      const signed = await apiRequest<{ downloadUrl: string }>(
        `/documents/${encodeURIComponent(reportId)}/download-url`,
      );
      popup.location.href = `${signed.downloadUrl}&view=true`;
    } catch (caught) {
      popup.close();
      setError(caught instanceof Error ? caught.message : "Could not open document.");
    }
  }

  function currentRecipients(report: StaffReport) {
    return releaseRecipients[report.id] ??
      (report.partnerSex ? [report.partnerSex] : partnerSexes);
  }

  function toggleRecipient(reportId: string, sex: PartnerSex) {
    const report = reports.find((item) => item.id === reportId);
    if (!report || report.partnerSex === null || report.partnerSex === sex) return;
    setReleaseRecipients((current) => {
      const recipients = currentRecipients(report);
      return {
        ...current,
        [reportId]: recipients.includes(sex)
          ? recipients.filter((item) => item !== sex)
          : [...recipients, sex],
      };
    });
  }

  return (
    <ManagementLayout
      allowedRoles={["COUNSELLOR", "DOCTOR"]}
      title={{ en: text.title, te: text.title }}
    >
      {(principal) => (
        <div className="mt-5 space-y-5">
          <Link
            href={`/app/my-couples/${encodeURIComponent(params.coupleId)}`}
            className="inline-flex min-h-11 items-center font-semibold text-[#2f8752] hover:underline"
          >
            ← {text.back}
          </Link>
          <p className="text-slate-700">{text.intro}</p>
          {error && <p role="alert" className="rounded-lg bg-red-50 p-3 text-sm text-red-900">{error}</p>}
          {notice && <p role="status" className="rounded-lg bg-[#fff8e8] p-3 text-sm text-[#2f8752]">{notice}</p>}

          <Card className="p-5 sm:p-6">
            <h2 className="text-xl font-bold text-[#173f93]">{text.upload}</h2>
            <form className="mt-4 grid gap-4 md:grid-cols-2" onSubmit={(event) => void uploadDocument(event)}>
              <div>
                <label htmlFor="document-name" className="mb-2 block text-sm font-semibold">{text.name}</label>
                <Input id="document-name" value={documentName} onChange={(event) => setDocumentName(event.target.value)} minLength={2} maxLength={128} required />
              </div>
              <div>
                <label htmlFor="document-category" className="mb-2 block text-sm font-semibold">{text.category}</label>
                <select id="document-category" value={category} onChange={(event) => setCategory(event.target.value as (typeof categories)[number])} className="min-h-11 w-full rounded-lg border border-[#173f93]/30 bg-white px-3">
                  {categories.map((value) => <option key={value} value={value}>{value.replaceAll("_", " ")}</option>)}
                </select>
              </div>
              <div>
                <label htmlFor="document-scope" className="mb-2 block text-sm font-semibold">{text.partner}</label>
                <select id="document-scope" value={partnerScope} onChange={(event) => setPartnerScope(event.target.value as PartnerSex | "BOTH")} className="min-h-11 w-full rounded-lg border border-[#173f93]/30 bg-white px-3">
                  <option value="BOTH">{text.both}</option>
                  <option value="FEMALE">{text.female}</option>
                  <option value="MALE">{text.male}</option>
                </select>
              </div>
              <div>
                <label htmlFor="document-file" className="mb-2 block text-sm font-semibold">{text.file}</label>
                <input id="document-file" type="file" accept=".pdf,.jpg,.jpeg,.png,application/pdf,image/jpeg,image/png" onChange={(event) => setFile(event.target.files?.[0] ?? null)} required className="block min-h-11 w-full rounded-lg border border-[#173f93]/30 bg-white px-3 py-2 text-sm" />
              </div>
              <div className="md:col-span-2">
                <label htmlFor="document-description" className="mb-2 block text-sm font-semibold">{text.description}</label>
                <textarea id="document-description" value={description} onChange={(event) => setDescription(event.target.value)} maxLength={2000} rows={3} className="w-full rounded-lg border border-[#173f93]/30 bg-white p-3" />
              </div>
              <button type="submit" disabled={submitting} className="min-h-11 rounded-lg bg-[#2f8752] px-5 font-semibold text-white disabled:opacity-60 md:col-span-2 md:justify-self-start">
                {submitting ? "…" : text.uploadButton}
              </button>
            </form>
          </Card>

          <section aria-labelledby="documents-list-heading" className="space-y-4">
            <h2 id="documents-list-heading" className="text-xl font-bold text-[#173f93]">{text.title}</h2>
            {loading && <p role="status">{text.loading}</p>}
            {!loading && reports.length === 0 && <Card className="p-5 text-slate-600">{text.empty}</Card>}
            {reports.map((report) => {
              const latestReview = report.reviews[0];
              const recipients = currentRecipients(report);
              return (
                <Card key={report.id} className="p-5 sm:p-6">
                  <div className="flex flex-wrap items-start justify-between gap-4">
                    <div>
                      <h3 className="text-lg font-bold text-[#173f93]">{report.documentName}</h3>
                      <p className="mt-1 text-sm text-slate-600">
                        {report.category.replaceAll("_", " ")} · {report.partnerSex === null ? text.both : report.partnerSex === "FEMALE" ? text.female : text.male}
                      </p>
                      {report.description && <p className="mt-2 whitespace-pre-wrap text-sm text-slate-700">{report.description}</p>}
                      <p className="mt-2 text-xs text-slate-500">{text.uploaded}: {new Date(report.uploadedAt).toLocaleDateString(language === "en" ? "en" : "te-IN")} · {text.uploadedBy}: {report.uploadedByUserId}</p>
                      <p className="mt-1 text-sm font-semibold text-[#2f8752]">{text.status}: {report.status === "REVIEWED" ? text.firstReviewStatus : report.status.replaceAll("_", " ")}</p>
                      {latestReview?.reviewNotes && <p className="mt-2 text-sm text-slate-700">{text.reviewNotes}: {latestReview.reviewNotes}</p>}
                      {report.status !== "RELEASED_TO_PATIENT" && <p className="mt-1 text-xs text-slate-500">{text.private}</p>}
                    </div>
                    <button type="button" onClick={() => void openDocument(report.id)} className="min-h-11 rounded-lg border border-[#2f8752] px-4 text-sm font-semibold text-[#2f8752] hover:bg-[#fff8e8]">
                      {text.view}
                    </button>
                  </div>

                  {report.status === "APPROVED_FOR_RELEASE" && (
                    <fieldset className="mt-4 rounded-xl border border-[#173f93]/20 p-4">
                      <legend className="px-1 text-sm font-semibold">{text.recipients}</legend>
                      <div className="flex flex-wrap gap-4">
                        {partnerSexes.map((sex) => {
                          const required = report.partnerSex === null || report.partnerSex === sex;
                          return (
                            <label key={sex} className="inline-flex min-h-11 items-center gap-2 text-sm">
                              <input
                                type="checkbox"
                                checked={recipients.includes(sex)}
                                disabled={required}
                                onChange={() => toggleRecipient(report.id, sex)}
                              />
                              {sex === "FEMALE" ? text.female : text.male}
                            </label>
                          );
                        })}
                      </div>
                      <p className="mt-2 text-xs text-slate-500">
                        {language === "en"
                          ? "Releasing another partner’s private report requires that owner’s active consent."
                          : "ఇతర భాగస్వామి వ్యక్తిగత పత్రాన్ని విడుదల చేయడానికి యజమాని ప్రస్తుత సమ్మతి అవసరం."}
                      </p>
                    </fieldset>
                  )}

                  {report.status !== "ARCHIVED" && (
                    <div className="mt-4 flex flex-wrap gap-2">
                      {report.status === "UPLOADED" && (
                        <button type="button" onClick={() => void changeStatus(report, "PENDING_REVIEW")} className="min-h-11 rounded-lg bg-[#2f8752] px-4 text-sm font-semibold text-white">
                          {text.sendReview}
                        </button>
                      )}
                      {principal.role === "DOCTOR" && report.status === "PENDING_REVIEW" && (
                        <>
                          <button type="button" onClick={() => void changeStatus(report, "REVIEWED")} className="min-h-11 rounded-lg bg-[#2f8752] px-4 text-sm font-semibold text-white">
                            {text.firstReviewComplete}
                          </button>
                          <button type="button" onClick={() => void changeStatus(report, "REJECTED")} className="min-h-11 rounded-lg border border-red-300 px-4 text-sm font-semibold text-red-800">
                            {text.reject}
                          </button>
                        </>
                      )}
                      {principal.role === "DOCTOR" && report.status === "REVIEWED" && (
                        <>
                          <Link href={`/app/care/${encodeURIComponent(params.coupleId)}`} className="inline-flex min-h-11 items-center rounded-lg border border-[#2f8752] px-4 text-sm font-semibold text-[#2f8752]">
                            {text.scheduleFollowUp}
                          </Link>
                          <button type="button" onClick={() => void changeStatus(report, "APPROVED_FOR_RELEASE")} className="min-h-11 rounded-lg bg-[#2f8752] px-4 text-sm font-semibold text-white">
                            {text.approve}
                          </button>
                          <button type="button" onClick={() => void changeStatus(report, "REJECTED")} className="min-h-11 rounded-lg border border-red-300 px-4 text-sm font-semibold text-red-800">
                            {text.reject}
                          </button>
                        </>
                      )}
                      {principal.role === "DOCTOR" && report.status === "APPROVED_FOR_RELEASE" && (
                        <button type="button" onClick={() => void changeStatus(report, "RELEASED_TO_PATIENT")} className="min-h-11 rounded-lg bg-[#2f8752] px-4 text-sm font-semibold text-white">
                          {text.release}
                        </button>
                      )}
                      {principal.role === "DOCTOR" && report.status === "RELEASED_TO_PATIENT" && (
                        <button type="button" onClick={() => void changeStatus(report, "APPROVED_FOR_RELEASE")} className="min-h-11 rounded-lg border border-amber-400 px-4 text-sm font-semibold text-amber-900">
                          {text.revoke}
                        </button>
                      )}
                      {principal.role === "DOCTOR" && (
                        <button type="button" onClick={() => void changeStatus(report, "ARCHIVED")} className="min-h-11 rounded-lg border border-[#173f93]/30 px-4 text-sm font-semibold text-slate-700">
                          {text.archive}
                        </button>
                      )}
                    </div>
                  )}
                  {report.status !== "ARCHIVED" && (
                    <div className="mt-3 max-w-2xl">
                      <label htmlFor={`review-notes-${report.id}`} className="mb-2 block text-xs font-semibold text-slate-600">{text.reviewNotes}</label>
                      <textarea id={`review-notes-${report.id}`} value={reviewNotes[report.id] ?? ""} onChange={(event) => setReviewNotes((current) => ({ ...current, [report.id]: event.target.value }))} maxLength={2000} rows={2} className="w-full rounded-lg border border-[#173f93]/30 bg-white p-3 text-sm" />
                    </div>
                  )}
                </Card>
              );
            })}
          </section>
        </div>
      )}
    </ManagementLayout>
  );
}

export default function CoupleDocumentsPage() {
  return (
    <Suspense fallback={<div aria-hidden="true" className="min-h-32" />}>
      <CoupleDocumentsContent />
    </Suspense>
  );
}
