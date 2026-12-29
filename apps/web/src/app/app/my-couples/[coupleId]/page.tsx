"use client";

import { useParams } from "next/navigation";
import { Suspense, useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { Card } from "@/components/ui";
import { ManagementLayout } from "@/components/ManagementLayout";
import { useLanguage } from "@/components/LanguageProvider";
import { apiRequest } from "@/lib/api-client";

type CoupleOverview = {
  id: string;
  coupleId: string;
  status: string;
  phc: { code: string; name: string };
  village: { name: string };
  registration: {
    registrationDate: string;
    address: string;
    contactNumber: string;
    socioeconomicStatus: string | null;
    dateOfMarriage: string | null;
    durationOfMarriageMonths: number | null;
    cohabitationStartDate: string | null;
    durationOfCohabitationMonths: number | null;
    consanguineousMarriage: string;
    referredBy: string | null;
    previousFacilityConsulted: string | null;
    duplicateReason: string | null;
  } | null;
  partners: {
    sex: "FEMALE" | "MALE";
    person: {
      personId: string;
      name: string;
      age: number | null;
      occupation: string | null;
      user: { username: string } | null;
    };
  }[];
};

function CoupleOverviewContent() {
  const params = useParams<{ coupleId: string }>();
  const { language } = useLanguage();
  const [couple, setCouple] = useState<CoupleOverview | null>(null);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);
  const text = language === "en" ? {
    title: "Couple overview",
    history: "Open case history",
    clinical: "Open clinical assessment",
    care: "Counselling, referrals and follow-up",
    documents: "Medical documents",
    back: "Back to my couples",
    status: "Programme status",
    facility: "PHC / UPHC",
    village: "Village",
    registration: "Registration details",
    date: "Registration date",
    address: "Address",
    contact: "Shared contact number",
    socioeconomic: "Socioeconomic status",
    marriage: "Date of marriage",
    marriageDuration: "Marriage duration",
    cohabitation: "Cohabitation start",
    cohabitationDuration: "Cohabitation duration",
    months: "months",
    consanguineous: "Consanguineous marriage",
    referredBy: "Referred by",
    previousFacility: "Previous facility consulted",
    duplicateReason: "Duplicate continuation reason",
    partners: "Partner accounts",
    female: "Female partner",
    male: "Male partner",
    personId: "Person ID",
    age: "Age",
    occupation: "Occupation",
    username: "Username",
    notRecorded: "Not recorded",
    loading: "Loading couple overview…",
  } : {
    title: "దంపతుల సారాంశం",
    history: "కేసు చరిత్రను తెరవండి",
    clinical: "వైద్య మూల్యాంకనం తెరవండి",
    care: "కౌన్సెలింగ్, రిఫరల్స్ మరియు తదుపరి సందర్శన",
    documents: "వైద్య పత్రాలు",
    back: "నా దంపతులకు తిరిగి వెళ్ళండి",
    status: "కార్యక్రమ స్థితి",
    facility: "పీహెచ్‌సీ / యూపీహెచ్‌సీ",
    village: "గ్రామం",
    registration: "నమోదు వివరాలు",
    date: "నమోదు తేదీ",
    address: "చిరునామా",
    contact: "భాగస్వామ్య సంప్రదింపు నంబరు",
    socioeconomic: "సామాజిక ఆర్థిక స్థితి",
    marriage: "వివాహ తేదీ",
    marriageDuration: "వివాహ వ్యవధి",
    cohabitation: "కలిసి నివసించడం ప్రారంభం",
    cohabitationDuration: "కలిసి నివసించిన వ్యవధి",
    months: "నెలలు",
    consanguineous: "రక్త సంబంధ వివాహం",
    referredBy: "సిఫార్సు చేసినవారు",
    previousFacility: "గతంలో సంప్రదించిన కేంద్రం",
    duplicateReason: "డూప్లికేట్ కొనసాగింపు కారణం",
    partners: "భాగస్వామి ఖాతాలు",
    female: "మహిళ భాగస్వామి",
    male: "పురుష భాగస్వామి",
    personId: "వ్యక్తిగత ఐడీ",
    age: "వయస్సు",
    occupation: "వృత్తి",
    username: "వినియోగదారు పేరు",
    notRecorded: "నమోదు చేయలేదు",
    loading: "దంపతుల సారాంశం లోడ్ చేస్తున్నాం…",
  };

  const load = useCallback(async () => {
    try {
      setCouple(await apiRequest<CoupleOverview>(`/couples/${encodeURIComponent(params.coupleId)}`));
      setError("");
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "Could not load couple overview");
    } finally {
      setLoading(false);
    }
  }, [params.coupleId]);

  useEffect(() => {
    void Promise.resolve().then(load);
  }, [load]);

  const registration = couple?.registration;

  return (
    <ManagementLayout allowedRoles={["COUNSELLOR"]} title={{ en: text.title, te: text.title }}>
      {() => (
        <div className="mt-5 space-y-5">
          <Link href="/app/my-couples" className="inline-flex min-h-11 items-center font-semibold text-[#2f8752] hover:underline">← {text.back}</Link>
          {error && <p role="alert" className="rounded-lg bg-red-50 px-4 py-3 text-sm text-red-800">{error}</p>}
          {loading && <p role="status" className="text-slate-600">{text.loading}</p>}
          {couple && (
            <>
              <Card className="p-5 sm:p-6">
                <div className="flex flex-wrap items-start justify-between gap-4">
                  <div><p className="text-sm text-slate-500">{text.title}</p><h2 className="mt-1 text-2xl font-bold text-[#173f93]">{couple.coupleId}</h2></div>
                  <div className="flex flex-wrap items-center gap-3">
                    <Link href={`/app/clinical-cases/${encodeURIComponent(params.coupleId)}`} className="inline-flex min-h-11 items-center rounded-lg border border-[#2f8752] px-4 py-2 text-sm font-semibold text-[#2f8752] hover:bg-[#fff8e8]">
                      {text.clinical}
                    </Link>
                    <Link href={`/app/care/${encodeURIComponent(params.coupleId)}`} className="inline-flex min-h-11 items-center rounded-lg border border-[#2f8752] px-4 py-2 text-sm font-semibold text-[#2f8752] hover:bg-[#fff8e8]">
                      {text.care}
                    </Link>
                    <Link href={`/app/documents/${encodeURIComponent(params.coupleId)}`} className="inline-flex min-h-11 items-center rounded-lg border border-[#2f8752] px-4 py-2 text-sm font-semibold text-[#2f8752] hover:bg-[#fff8e8]">
                      {text.documents}
                    </Link>
                    <Link href={`/app/my-couples/${encodeURIComponent(params.coupleId)}/history`} className="inline-flex min-h-11 items-center rounded-lg bg-[#2f8752] px-4 py-2 text-sm font-semibold text-white hover:bg-[#125b56]">
                      {text.history}
                    </Link>
                    <span className="rounded-full bg-[#fff8e8] px-3 py-1.5 text-sm font-semibold text-[#2f8752]">{text.status}: {couple.status.replaceAll("_", " ")}</span>
                  </div>
                </div>
                <dl className="mt-5 grid gap-4 sm:grid-cols-3">
                  <div><dt className="text-xs text-slate-500">{text.facility}</dt><dd className="font-semibold">{couple.phc.code} — {couple.phc.name}</dd></div>
                  <div><dt className="text-xs text-slate-500">{text.village}</dt><dd className="font-semibold">{couple.village.name}</dd></div>
                  <div><dt className="text-xs text-slate-500">{text.date}</dt><dd className="font-semibold">{registration ? new Date(registration.registrationDate).toLocaleDateString(language === "en" ? "en" : "te-IN") : text.notRecorded}</dd></div>
                </dl>
              </Card>

              <Card className="p-5 sm:p-6">
                <h2 className="text-xl font-bold text-[#173f93]">{text.partners}</h2>
                <div className="mt-4 grid gap-4 md:grid-cols-2">
                  {couple.partners.map((partner) => {
                    const label = partner.sex === "FEMALE" ? text.female : text.male;
                    return (
                      <section key={partner.person.personId} className={`rounded-xl border-l-4 p-4 ${partner.sex === "FEMALE" ? "border-pink-700 bg-pink-50/40" : "border-sky-700 bg-sky-50/40"}`}>
                        <h3 className="font-bold text-[#173f93]">{label} · {partner.person.name}</h3>
                        <dl className="mt-3 grid gap-3 sm:grid-cols-2">
                          <div><dt className="text-xs text-slate-500">{text.personId}</dt><dd className="break-all text-sm">{partner.person.personId}</dd></div>
                          <div><dt className="text-xs text-slate-500">{text.age}</dt><dd className="text-sm">{partner.person.age ?? text.notRecorded}</dd></div>
                          <div><dt className="text-xs text-slate-500">{text.occupation}</dt><dd className="text-sm">{partner.person.occupation ?? text.notRecorded}</dd></div>
                          <div><dt className="text-xs text-slate-500">{text.username}</dt><dd className="break-all text-sm">{partner.person.user?.username ?? text.notRecorded}</dd></div>
                        </dl>
                      </section>
                    );
                  })}
                </div>
              </Card>

              {registration && <Card className="p-5 sm:p-6">
                <h2 className="text-xl font-bold text-[#173f93]">{text.registration}</h2>
                <dl className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                  {[
                    [text.address, registration.address],
                    [text.contact, registration.contactNumber],
                    [text.socioeconomic, registration.socioeconomicStatus],
                    [text.marriage, registration.dateOfMarriage],
                    [text.marriageDuration, registration.durationOfMarriageMonths === null ? null : `${registration.durationOfMarriageMonths} ${text.months}`],
                    [text.cohabitation, registration.cohabitationStartDate],
                    [text.cohabitationDuration, registration.durationOfCohabitationMonths === null ? null : `${registration.durationOfCohabitationMonths} ${text.months}`],
                    [text.consanguineous, registration.consanguineousMarriage.replaceAll("_", " ")],
                    [text.referredBy, registration.referredBy],
                    [text.previousFacility, registration.previousFacilityConsulted],
                    [text.duplicateReason, registration.duplicateReason],
                  ].map(([label, value]) => <div key={label}><dt className="text-xs text-slate-500">{label}</dt><dd className="mt-1 whitespace-pre-wrap text-sm">{value || text.notRecorded}</dd></div>)}
                </dl>
              </Card>}
            </>
          )}
        </div>
      )}
    </ManagementLayout>
  );
}

export default function CoupleOverviewPage() {
  return (
    <Suspense fallback={<div aria-hidden="true" className="min-h-32" />}>
      <CoupleOverviewContent />
    </Suspense>
  );
}
