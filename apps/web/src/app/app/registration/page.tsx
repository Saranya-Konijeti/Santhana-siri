"use client";

import { useCallback, useEffect, useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { Button, Card, Input } from "@/components/ui";
import { ManagementLayout } from "@/components/ManagementLayout";
import { useLanguage } from "@/components/LanguageProvider";
import { apiRequest } from "@/lib/api-client";

type Phc = { id: string; code: string; name: string };
type Village = { id: string; name: string };
type DuplicateStatus = { possibleMatch: boolean; requiresDoctorReview: boolean };
type Credentials = {
  coupleId: string;
  female: { personId: string; username: string; temporaryPassword: string };
  male: { personId: string; username: string; temporaryPassword: string };
};

function localDateString() {
  const date = new Date();
  date.setMinutes(date.getMinutes() - date.getTimezoneOffset());
  return date.toISOString().slice(0, 10);
}

function durationMonths(start: string, end: string) {
  if (!start || !end) return null;
  const from = new Date(`${start}T00:00:00Z`);
  const to = new Date(`${end}T00:00:00Z`);
  let months = (to.getUTCFullYear() - from.getUTCFullYear()) * 12 + to.getUTCMonth() - from.getUTCMonth();
  if (to.getUTCDate() < from.getUTCDate()) months -= 1;
  return Math.max(0, months);
}

export default function CoupleRegistrationPage() {
  const router = useRouter();
  const { language } = useLanguage();
  const [phcs, setPhcs] = useState<Phc[]>([]);
  const [villages, setVillages] = useState<Village[]>([]);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [loading, setLoading] = useState(false);
  const [checking, setChecking] = useState(false);
  const [duplicate, setDuplicate] = useState<DuplicateStatus | null>(null);
  const [duplicateReason, setDuplicateReason] = useState("");
  const [credentials, setCredentials] = useState<Credentials | null>(null);
  const [registrationDate, setRegistrationDate] = useState("");
  const [marriageDate, setMarriageDate] = useState("");
  const [cohabitationStartDate, setCohabitationStartDate] = useState("");
  const [selectedPhc, setSelectedPhc] = useState("");
  const [selectedVillage, setSelectedVillage] = useState("");

  const text = language === "en" ? {
    title: "Register a couple",
    intro: "Register both partners together. Each person receives a separate account. Clinical assessments are completed separately in later steps.",
    registration: "Registration details",
    registrationDate: "Registration date",
    phc: "PHC / UPHC",
    village: "Village",
    address: "Address",
    female: "Female partner",
    male: "Male partner",
    name: "Full name",
    age: "Age in completed years",
    occupation: "Occupation (optional)",
    contact: "Shared contact number",
    socioeconomic: "Socioeconomic status (optional)",
    marriage: "Date of marriage (optional)",
    cohabitation: "Date cohabitation began (optional)",
    marriageDuration: "Duration of marriage",
    cohabitationDuration: "Duration of cohabitation",
    months: "months",
    unknownDuration: "Not entered",
    consanguineous: "Consanguineous marriage",
    yes: "Yes",
    no: "No",
    notAsked: "Not asked",
    referredBy: "Referred by (optional)",
    previousFacility: "Previous facility consulted (optional)",
    consent: "Informed consent",
    femaleConsent: "The female partner has consented to programme registration and creation of an individual account.",
    maleConsent: "The male partner has consented to programme registration and creation of an individual account.",
    consentNote: "Record consent only after explaining the programme and account creation to each partner. This is not consent for clinical procedures.",
    duplicateCheck: "Check for possible duplicate",
    duplicate: "A possible match exists. Check the information and enter why registration should continue. No existing couple details are shown here.",
    doctorReview: "A possible match may be outside your assigned cases. Contact your doctor before continuing. No identifying details are disclosed.",
    duplicateReason: "Reason to continue after duplicate warning",
    submit: "Register couple",
    checking: "Checking…",
    creating: "Registering…",
    checkFirst: "Check for possible duplicates before registering.",
    foundNoDuplicate: "No possible duplicate found. Review the form and register.",
    noPhc: "No PHC assignment is available for your account.",
    choosePhc: "Choose PHC / UPHC",
    chooseVillage: "Choose village",
    accountSlip: "One-time account credential slip",
    coupleId: "Santhana Lakshmi Couple ID",
    username: "Username",
    password: "Temporary password",
    femalePersonId: "Female partner person ID",
    malePersonId: "Male partner person ID",
    print: "Print credential slip",
    finish: "View my couples",
    secureSlip: "This slip contains temporary passwords. Give each credential privately to the matching partner; ask both to change passwords at first login. Do not photograph or store this slip.",
    created: "Couple registered. Credentials are shown once; they cannot be retrieved later.",
    selectDifferent: "Choose a PHC to load its villages.",
  } : {
    title: "దంపతుల నమోదు",
    intro: "ఇద్దరు భాగస్వాములను కలిసి నమోదు చేయండి. ప్రతి వ్యక్తికి వేరు ఖాతా ఉంటుంది. వైద్య అంచనాలు తదుపరి దశల్లో వేరుగా నమోదు చేస్తారు.",
    registration: "నమోదు వివరాలు",
    registrationDate: "నమోదు తేదీ",
    phc: "పీహెచ్‌సీ / యూపీహెచ్‌సీ",
    village: "గ్రామం",
    address: "చిరునామా",
    female: "మహిళ భాగస్వామి",
    male: "పురుష భాగస్వామి",
    name: "పూర్తి పేరు",
    age: "పూర్తయిన సంవత్సరాల్లో వయస్సు",
    occupation: "వృత్తి (ఐచ్ఛికం)",
    contact: "భాగస్వామ్య సంప్రదింపు నంబరు",
    socioeconomic: "సామాజిక ఆర్థిక స్థితి (ఐచ్ఛికం)",
    marriage: "వివాహ తేదీ (ఐచ్ఛికం)",
    cohabitation: "కలిసి నివసించడం ప్రారంభించిన తేదీ (ఐచ్ఛికం)",
    marriageDuration: "వివాహ వ్యవధి",
    cohabitationDuration: "కలిసి నివసించిన వ్యవధి",
    months: "నెలలు",
    unknownDuration: "నమోదు చేయలేదు",
    consanguineous: "రక్త సంబంధ వివాహం",
    yes: "అవును",
    no: "కాదు",
    notAsked: "అడగలేదు",
    referredBy: "సిఫార్సు చేసినవారు (ఐచ్ఛికం)",
    previousFacility: "గతంలో సంప్రదించిన కేంద్రం (ఐచ్ఛికం)",
    consent: "సమాచారంతో ఇచ్చిన సమ్మతి",
    femaleConsent: "కార్యక్రమ నమోదు మరియు వ్యక్తిగత ఖాతా సృష్టికి మహిళ భాగస్వామి సమ్మతి ఇచ్చారు.",
    maleConsent: "కార్యక్రమ నమోదు మరియు వ్యక్తిగత ఖాతా సృష్టికి పురుష భాగస్వామి సమ్మతి ఇచ్చారు.",
    consentNote: "కార్యక్రమం మరియు ఖాతా సృష్టి గురించి ప్రతి భాగస్వామికి వివరించిన తర్వాతే సమ్మతిని నమోదు చేయండి. ఇది వైద్య ప్రక్రియలకు సమ్మతి కాదు.",
    duplicateCheck: "సంభావ్య డూప్లికేట్‌ను తనిఖీ చేయండి",
    duplicate: "సంభావ్య సరిపోలిక ఉంది. వివరాలను తనిఖీ చేసి, నమోదు కొనసాగించడానికి కారణం ఇవ్వండి. ఇప్పటికే ఉన్న దంపతుల వివరాలు ఇక్కడ చూపబడవు.",
    doctorReview: "సంభావ్య సరిపోలిక మీకు కేటాయించిన కేసుల వెలుపల ఉండవచ్చు. కొనసాగించే ముందు మీ వైద్యుడిని సంప్రదించండి. గుర్తింపు వివరాలు వెల్లడించము.",
    duplicateReason: "డూప్లికేట్ హెచ్చరిక తర్వాత కొనసాగించడానికి కారణం",
    submit: "దంపతులను నమోదు చేయండి",
    checking: "తనిఖీ చేస్తున్నాం…",
    creating: "నమోదు చేస్తున్నాం…",
    checkFirst: "నమోదు చేయడానికి ముందు సంభావ్య డూప్లికేట్‌ను తనిఖీ చేయండి.",
    foundNoDuplicate: "సంభావ్య డూప్లికేట్ కనిపించలేదు. వివరాలు పరిశీలించి నమోదు చేయండి.",
    noPhc: "మీ ఖాతాకు పీహెచ్‌సీ కేటాయించలేదు.",
    choosePhc: "పీహెచ్‌సీ / యూపీహెచ్‌సీ ఎంచుకోండి",
    chooseVillage: "గ్రామం ఎంచుకోండి",
    accountSlip: "ఒక్కసారి మాత్రమే చూపించే ఖాతా వివరాల పత్రం",
    coupleId: "సంతాన లక్ష్మి దంపతుల ఐడీ",
    username: "వినియోగదారు పేరు",
    password: "తాత్కాలిక పాస్‌వర్డ్",
    femalePersonId: "మహిళ భాగస్వామి వ్యక్తిగత ఐడీ",
    malePersonId: "పురుష భాగస్వామి వ్యక్తిగత ఐడీ",
    print: "ఖాతా వివరాల పత్రం ముద్రించండి",
    finish: "నా దంపతులను చూడండి",
    secureSlip: "ఈ పత్రంలో తాత్కాలిక పాస్‌వర్డ్‌లు ఉన్నాయి. సంబంధిత భాగస్వామికే వ్యక్తిగతంగా ఇవ్వండి; మొదటి లాగిన్‌లో మార్చమని చెప్పండి. ఫోటో తీయవద్దు లేదా భద్రపరచవద్దు.",
    created: "దంపతులు నమోదయ్యారు. వివరాలు ఒక్కసారి మాత్రమే చూపబడతాయి; తిరిగి పొందలేరు.",
    selectDifferent: "గ్రామాలను లోడ్ చేయడానికి పీహెచ్‌సీని ఎంచుకోండి.",
  };

  const loadFacilities = useCallback(async () => {
    try {
      const rows = await apiRequest<Phc[]>("/organisation/phcs");
      setPhcs(rows);
      if (rows.length === 1) setSelectedPhc(rows[0].id);
      setError("");
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "Could not load PHCs");
    }
  }, []);

  useEffect(() => {
    void Promise.resolve().then(loadFacilities);
  }, [loadFacilities]);

  useEffect(() => {
    void Promise.resolve().then(() => setRegistrationDate(localDateString()));
  }, []);

  useEffect(() => {
    if (!selectedPhc) return;
    let active = true;
    void apiRequest<Village[]>(`/organisation/phcs/${selectedPhc}/villages`)
      .then((rows) => {
        if (!active) return;
        setVillages(rows);
        setSelectedVillage(rows.length === 1 ? rows[0].id : "");
      })
      .catch((caught: unknown) => {
        if (active) setError(caught instanceof Error ? caught.message : "Could not load villages");
      });
    return () => {
      active = false;
    };
  }, [selectedPhc]);

  function resetDuplicateCheck() {
    setDuplicate(null);
    setDuplicateReason("");
    setError("");
  }

  async function checkDuplicate(form: HTMLFormElement) {
    if (!form.reportValidity()) return;
    const values = new FormData(form);
    setChecking(true);
    setError("");
    setSuccess("");
    setCredentials(null);
    try {
      const result = await apiRequest<DuplicateStatus>("/couples/registration/duplicate-check", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          femaleName: values.get("femaleName"),
          femaleAge: Number(values.get("femaleAge")),
          maleName: values.get("maleName"),
          maleAge: Number(values.get("maleAge")),
          contactNumber: values.get("contactNumber"),
          phcId: values.get("phcId"),
          villageId: values.get("villageId"),
        }),
      });
      setDuplicate(result);
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "Duplicate check failed");
    } finally {
      setChecking(false);
    }
  }

  async function register(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!duplicate) {
      setError(text.checkFirst);
      return;
    }
    if (duplicate.requiresDoctorReview) {
      setError(text.doctorReview);
      return;
    }
    if (duplicate.possibleMatch && duplicateReason.trim().length < 5) {
      setError(language === "en" ? "Enter at least five characters explaining why to continue." : "కొనసాగించడానికి కారణాన్ని కనీసం ఐదు అక్షరాలతో నమోదు చేయండి.");
      return;
    }
    const values = new FormData(event.currentTarget);
    setLoading(true);
    setError("");
    setSuccess("");
    try {
      const result = await apiRequest<Credentials>("/couples/registration", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          femaleName: values.get("femaleName"),
          femaleAge: Number(values.get("femaleAge")),
          femaleOccupation: values.get("femaleOccupation") || undefined,
          maleName: values.get("maleName"),
          maleAge: Number(values.get("maleAge")),
          maleOccupation: values.get("maleOccupation") || undefined,
          contactNumber: values.get("contactNumber"),
          phcId: values.get("phcId"),
          villageId: values.get("villageId"),
          registrationDate: values.get("registrationDate"),
          address: values.get("address"),
          socioeconomicStatus: values.get("socioeconomicStatus") || undefined,
          dateOfMarriage: values.get("dateOfMarriage") || undefined,
          cohabitationStartDate: values.get("cohabitationStartDate") || undefined,
          consanguineousMarriage: values.get("consanguineousMarriage"),
          referredBy: values.get("referredBy") || undefined,
          previousFacilityConsulted: values.get("previousFacilityConsulted") || undefined,
          duplicateReason: duplicate.possibleMatch ? duplicateReason : undefined,
          femaleConsent: values.get("femaleConsent") === "on",
          maleConsent: values.get("maleConsent") === "on",
          consentLanguage: language,
        }),
      });
      setCredentials(result);
      setSuccess(text.created);
      setDuplicate(null);
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "Registration failed");
      setDuplicate(null);
    } finally {
      setLoading(false);
    }
  }

  return (
    <ManagementLayout allowedRoles={["COUNSELLOR"]} title={{ en: text.title, te: text.title }}>
      {() => (
        <div className="mt-5 space-y-5">
          <p className="max-w-3xl text-sm text-slate-600">{text.intro}</p>
          {!phcs.length && <p role="alert" className="rounded-lg bg-amber-50 px-4 py-3 text-sm text-amber-900">{text.noPhc}</p>}
          {error && <p role="alert" className="rounded-lg bg-red-50 px-4 py-3 text-sm text-red-800">{error}</p>}
          {success && !credentials && <p role="status" className="rounded-lg bg-emerald-50 px-4 py-3 text-sm text-emerald-900">{success}</p>}

          {credentials ? (
            <Card className="credential-slip max-w-3xl border-[#183b56] p-6 sm:p-8">
              <p className="text-sm font-bold uppercase tracking-wide text-[#176e68]">Santhana Lakshmi</p>
              <h2 className="mt-2 text-2xl font-bold text-[#183b56]">{text.accountSlip}</h2>
              <p className="mt-4 text-sm font-semibold">{text.coupleId}: <code>{credentials.coupleId}</code></p>
              <div className="mt-5 grid gap-4 sm:grid-cols-2">
                {[{ label: text.female, idLabel: text.femalePersonId, account: credentials.female }, { label: text.male, idLabel: text.malePersonId, account: credentials.male }].map(({ label, idLabel, account }) => (
                  <section key={account.personId} className="rounded-xl border border-slate-200 p-4">
                    <h3 className="font-bold text-[#183b56]">{label}</h3>
                    <p className="mt-2 text-sm">{idLabel}: <code>{account.personId}</code></p>
                    <p className="mt-2 text-sm">{text.username}: <code>{account.username}</code></p>
                    <p className="mt-2 text-sm">{text.password}: <code className="break-all font-bold">{account.temporaryPassword}</code></p>
                  </section>
                ))}
              </div>
              <p className="mt-5 rounded-lg bg-amber-50 p-3 text-sm text-slate-800">{text.secureSlip}</p>
              <div className="mt-5 flex flex-wrap gap-3 print:hidden">
                <Button onClick={() => window.print()} className="bg-[#176e68] text-white">{text.print}</Button>
                <Button onClick={() => router.push("/app/my-couples")} className="border border-slate-300">{text.finish}</Button>
              </div>
            </Card>
          ) : (
            <form onSubmit={register} onChange={(event) => {
              const target = event.nativeEvent.target;
              if (!(target instanceof HTMLTextAreaElement) || target.name !== "duplicateReason") resetDuplicateCheck();
            }} className="space-y-5">
              <Card className="p-5 sm:p-6">
                <h2 className="text-xl font-bold text-[#183b56]">{text.registration}</h2>
                <div className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                  <label className="text-sm font-semibold">{text.registrationDate}<Input name="registrationDate" type="date" value={registrationDate} max={registrationDate || undefined} onChange={(event) => setRegistrationDate(event.target.value)} required className="mt-2" /></label>
                  <label className="text-sm font-semibold">{text.phc}
                    <select name="phcId" value={selectedPhc} onChange={(event) => { setSelectedPhc(event.target.value); setVillages([]); setSelectedVillage(""); resetDuplicateCheck(); }} required className="mt-2 min-h-11 w-full rounded-lg border border-slate-300 bg-white px-3">
                      <option value="">{text.choosePhc}</option>{phcs.map((phc) => <option key={phc.id} value={phc.id}>{phc.code} — {phc.name}</option>)}
                    </select>
                  </label>
                  <label className="text-sm font-semibold">{text.village}
                    <select name="villageId" value={selectedVillage} onChange={(event) => { setSelectedVillage(event.target.value); resetDuplicateCheck(); }} required disabled={!selectedPhc} className="mt-2 min-h-11 w-full rounded-lg border border-slate-300 bg-white px-3 disabled:bg-slate-100">
                      <option value="">{selectedPhc ? text.chooseVillage : text.selectDifferent}</option>{villages.map((village) => <option key={village.id} value={village.id}>{village.name}</option>)}
                    </select>
                  </label>
                  <label className="text-sm font-semibold sm:col-span-2 lg:col-span-3">{text.address}<textarea name="address" required minLength={5} maxLength={500} className="mt-2 min-h-20 w-full rounded-lg border border-slate-300 bg-white p-3" /></label>
                  <label className="text-sm font-semibold">{text.contact}<Input name="contactNumber" type="tel" autoComplete="tel" required minLength={8} maxLength={24} pattern="[0-9+() -]{8,24}" className="mt-2" /></label>
                  <label className="text-sm font-semibold">{text.socioeconomic}<Input name="socioeconomicStatus" maxLength={128} className="mt-2" /></label>
                </div>
              </Card>

              <div className="grid gap-5 lg:grid-cols-2">
                <Card className="border-l-4 border-l-pink-700 p-5 sm:p-6">
                  <h2 className="text-lg font-bold text-[#183b56]">{text.female}</h2>
                  <div className="mt-4 grid gap-4 sm:grid-cols-2">
                    <label className="text-sm font-semibold">{text.name}<Input name="femaleName" required minLength={2} maxLength={128} autoComplete="off" className="mt-2" /></label>
                    <label className="text-sm font-semibold">{text.age}<Input name="femaleAge" type="number" required min={18} max={120} step={1} className="mt-2" /></label>
                    <label className="text-sm font-semibold sm:col-span-2">{text.occupation}<Input name="femaleOccupation" maxLength={128} className="mt-2" /></label>
                  </div>
                </Card>
                <Card className="border-l-4 border-l-sky-700 p-5 sm:p-6">
                  <h2 className="text-lg font-bold text-[#183b56]">{text.male}</h2>
                  <div className="mt-4 grid gap-4 sm:grid-cols-2">
                    <label className="text-sm font-semibold">{text.name}<Input name="maleName" required minLength={2} maxLength={128} autoComplete="off" className="mt-2" /></label>
                    <label className="text-sm font-semibold">{text.age}<Input name="maleAge" type="number" required min={21} max={120} step={1} className="mt-2" /></label>
                    <label className="text-sm font-semibold sm:col-span-2">{text.occupation}<Input name="maleOccupation" maxLength={128} className="mt-2" /></label>
                  </div>
                </Card>
              </div>

              <Card className="p-5 sm:p-6">
                <h2 className="text-xl font-bold text-[#183b56]">{language === "en" ? "Household and referral details" : "కుటుంబ మరియు సిఫార్సు వివరాలు"}</h2>
                <div className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                  <label className="text-sm font-semibold">{text.marriage}<Input name="dateOfMarriage" type="date" max={registrationDate} value={marriageDate} onChange={(event) => setMarriageDate(event.target.value)} className="mt-2" /></label>
                  <label className="text-sm font-semibold">{text.cohabitation}<Input name="cohabitationStartDate" type="date" max={registrationDate} value={cohabitationStartDate} onChange={(event) => setCohabitationStartDate(event.target.value)} className="mt-2" /></label>
                  <div className="rounded-lg bg-[#eaf7f3] p-3 text-sm"><span className="block font-semibold">{text.marriageDuration}</span>{durationMonths(marriageDate, registrationDate) ?? text.unknownDuration}{marriageDate ? ` ${text.months}` : ""}</div>
                  <div className="rounded-lg bg-[#eaf7f3] p-3 text-sm"><span className="block font-semibold">{text.cohabitationDuration}</span>{durationMonths(cohabitationStartDate, registrationDate) ?? text.unknownDuration}{cohabitationStartDate ? ` ${text.months}` : ""}</div>
                  <label className="text-sm font-semibold">{text.consanguineous}
                    <select name="consanguineousMarriage" className="mt-2 min-h-11 w-full rounded-lg border border-slate-300 bg-white px-3"><option value="NOT_ASKED">{text.notAsked}</option><option value="YES">{text.yes}</option><option value="NO">{text.no}</option></select>
                  </label>
                  <label className="text-sm font-semibold">{text.referredBy}<Input name="referredBy" maxLength={128} className="mt-2" /></label>
                  <label className="text-sm font-semibold">{text.previousFacility}<Input name="previousFacilityConsulted" maxLength={128} className="mt-2" /></label>
                </div>
              </Card>

              <Card className="p-5 sm:p-6">
                <h2 className="text-xl font-bold text-[#183b56]">{text.consent}</h2>
                <p className="mt-2 text-sm text-slate-600">{text.consentNote}</p>
                <div className="mt-4 space-y-3">
                  <label className="flex min-h-11 items-start gap-3 text-sm"><input name="femaleConsent" type="checkbox" required className="mt-1 size-5 accent-[#176e68]" /><span>{text.femaleConsent}</span></label>
                  <label className="flex min-h-11 items-start gap-3 text-sm"><input name="maleConsent" type="checkbox" required className="mt-1 size-5 accent-[#176e68]" /><span>{text.maleConsent}</span></label>
                </div>
              </Card>

              {duplicate && (
                <div className={`rounded-xl border p-4 ${duplicate.requiresDoctorReview ? "border-amber-400 bg-amber-50" : duplicate.possibleMatch ? "border-amber-400 bg-amber-50" : "border-emerald-300 bg-emerald-50"}`} role={duplicate.requiresDoctorReview || duplicate.possibleMatch ? "alert" : "status"}>
                  <p className="font-semibold text-[#263746]">{duplicate.requiresDoctorReview ? text.doctorReview : duplicate.possibleMatch ? text.duplicate : text.foundNoDuplicate}</p>
                  {duplicate.possibleMatch && !duplicate.requiresDoctorReview && (
                    <label className="mt-3 block text-sm font-semibold">{text.duplicateReason}<textarea name="duplicateReason" value={duplicateReason} onChange={(event) => setDuplicateReason(event.target.value)} required minLength={5} maxLength={500} className="mt-2 min-h-20 w-full rounded-lg border border-slate-300 bg-white p-3" /></label>
                  )}
                </div>
              )}

              <div className="flex flex-col gap-3 sm:flex-row">
                <Button type="button" disabled={checking || loading || !phcs.length} onClick={(event) => {
                  const form = event.currentTarget.form;
                  if (form) void checkDuplicate(form);
                }} className="border border-[#176e68] text-[#176e68]">{checking ? text.checking : text.duplicateCheck}</Button>
                <Button type="submit" disabled={loading || checking || !duplicate || duplicate.requiresDoctorReview || (duplicate.possibleMatch && duplicateReason.trim().length < 5)} className="bg-[#176e68] text-white">{loading ? text.creating : text.submit}</Button>
              </div>
            </form>
          )}
        </div>
      )}
    </ManagementLayout>
  );
}
