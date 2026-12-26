"use client";

import { useEffect } from "react";
import Link from "next/link";
import {
  ArrowRight,
  HeartHandshake,
  Stethoscope,
  Users,
  ShieldCheck,
  Baby,
  MapPin,
  Phone,
  Mail,
} from "lucide-react";
import { LanguageSwitch } from "@/components/LanguageSwitch";
import { useLanguage } from "@/components/LanguageProvider";
import { Button, Card } from "@/components/ui";

const API_URL = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:3001";

const copy = {
  en: {
    brand: "Santhana Lakshmi",
    login: "Staff login",
    nav: ["Introduction", "Objectives", "Services", "Referral", "FAQ"],
    heroEyebrow: "West Godavari district programme",
    heroTitle: "Private, respectful care for couples seeking parenthood",
    heroText: "Understand options, receive counselling, complete appropriate evaluations and continue care through follow-up.",
    start: "Programme information",
    referral: "How referral works",
    introTitle: "A programme for informed, equal care",
    introText: "The programme supports couples through counselling, basic evaluation, specialist referral and continuity of care. Both partners are included.",
    objectivesTitle: "Programme objectives",
    objectives: [
      "Support couples awaiting pregnancy",
      "Provide respectful counselling and basic assessment",
      "Identify concerns early and support appropriate referrals",
      "Promote continuity of care",
    ],
    worksTitle: "How the programme works",
    works: ["Registration and welcome", "History and assessment", "Information and counselling", "Referral when needed", "Follow-up and support"],
    servicesTitle: "Counselling services",
    services: [
      ["Pre-conception", "Planning, nutrition, reproductive health and lifestyle"],
      ["Infertility", "Understanding causes and evaluating both partners"],
      ["ART", "Information on clinical options and ethical considerations"],
      ["Psychological support", "Stress, communication and family pressure"],
      ["Alternative parenthood", "Voluntary adoption information and referral"],
      ["Follow-up", "Treatment adherence and pregnancy-related support"],
    ],
    healthTitle: "Both partners' reproductive health",
    healthText: "Evaluation is individualised. Pregnancy history does not exclude a male or female factor. Public pages do not provide a diagnosis or fixed test package.",
    referralTitle: "The referral pathway",
    referralSteps: ["Identify the couple", "Awareness and counselling", "PHC assessment", "CHC or hospital", "Specialist consultation", "Follow-up"],
    faqTitle: "Frequently asked questions",
    faqs: [
      ["When should a couple seek evaluation?", "Evaluation may be considered after 12 months of regular unprotected intercourse, or earlier based on age or known clinical factors."],
      ["Are both partners evaluated?", "Yes. Both partners are evaluated at the same time, as factors may be in either partner."],
      ["Is every test always necessary?", "No. Investigation choices are individualised and specialist-directed."],
      ["Is counselling separate from clinical care?", "Counselling supports privacy, understanding and emotional wellbeing alongside appropriate care."],
    ],
    contactTitle: "Need information?",
    contactText: "Speak with a local health worker or visit an authorised primary health centre. Consult a doctor for medical concerns.",
    footer: "Public programme information",
  },
  te: {
    brand: "సంతాన లక్ష్మి",
    login: "సిబ్బంది లాగిన్",
    nav: ["పరిచయం", "లక్ష్యాలు", "సేవలు", "రిఫరల్", "ప్రశ్నలు"],
    heroEyebrow: "పశ్చిమ గోదావరి జిల్లా కార్యక్రమం",
    heroTitle: "సంతానాన్ని ఆశించే దంపతులకు గోప్యమైన, గౌరవమైన సంరక్షణ",
    heroText: "అవకాశాలను తెలుసుకోండి, కౌన్సెలింగ్ పొందండి, అవసరమైన పరీక్షలు పూర్తి చేయండి మరియు ఫాలో-అప్‌లో కొనసాగండి.",
    start: "కార్యక్రమ సమాచారం",
    referral: "రిఫరల్ విధానం",
    introTitle: "సమానమైన, సమాచారం ఆధారిత సంరక్షణ",
    introText: "ఈ కార్యక్రమం కౌన్సెలింగ్, ప్రాథమిక మూల్యాంకనం, నిపుణుల రిఫరల్ మరియు కొనసాగింపు సంరక్షణలో దంపతులకు సహకరిస్తుంది.",
    objectivesTitle: "కార్యక్రమ లక్ష్యాలు",
    objectives: ["సంతానం కోసం ఎదురు చూస్తున్న దంపతులకు సహాయం", "గౌరవంగా కౌన్సెలింగ్ మరియు ప్రాథమిక మూల్యాంకనం", "సమస్యలను earlyగా గుర్తించి రిఫరల్‌కు సహాయం", "సంరక్షణ కొనసాగింపు"],
    worksTitle: "కార్యక్రమం ఎలా పనిచేస్తుంది",
    works: ["రిజిస్ట్రేషన్ మరియు స్వాగతం", "చరిత్ర మరియు మూల్యాంకనం", "సమాచారం మరియు కౌన్సెలింగ్", "అవసరమైతే రిఫరల్", "ఫాలో-అప్ మరియు సహాయం"],
    servicesTitle: "కౌన్సెలింగ్ సేవలు",
    services: [
      ["గర్భాధాన పూర్వం", "ఆసూత్రణ, పోషణ, పునరుత్పత్తి ఆరోగ్యం"],
      ["సంతానలేమి", "సంతానలేమి కారణాలు మరియు ఇద్దరి మూల్యాంకనం"],
      ["ART", "చికిత్స ఎంపికలు మరియు నైతిక అంశాలు"],
      ["మానసిక సహాయం", "ఒత్తిడి, సంభాషణ మరియు కుటుంబ ప Pressure"],
      ["ప్రత్యామ్నాయ కుటుంబం", "దత్తత సమాచారం మరియు స్వచ్ఛంద రిఫరల్"],
      ["ఫాలో-అప్", "చికిత్స పాటింపు మరియు గర్భ సంరక్షణ సహాయం"],
    ],
    healthTitle: "ఇద్దరు భాగస్వాముల పునరుత్పత్తి ఆరోగ్యం",
    healthText: "మూల్యాంకనం వ్యక్తిగతంగా ఉంటుంది. గర్భ చరిత్ర పురుష లేదా స్త్రీ కారణాన్ని పూర్తిగా తొలగించదు.",
    referralTitle: "రిఫరల్ మార్గం",
    referralSteps: ["దంపతులను గుర్తించడం", "అవగాహన మరియు కౌన్సెలింగ్", "PHC మూల్యాంకనం", "CHC లేదా ఆసుపత్రి", "నిపుణుల సంప్రదింపు", "ఫాలో-అప్"],
    faqTitle: "తరచుగా అడిగే ప్రశ్నలు",
    faqs: [
      ["ఎప్పుడు మూల్యాంకనం చేయించుకోవాలి?", "క్రమమైన అసురక్షిత సంభోగం తర్వాత 12 నెలలు లేదా వయస్సు/నిపుణుల క్లినికల్ సూచనల ఆధారంగా ముందుగా."],
      ["ఇద్దరు భాగస్వాములను పరీక్షిస్తారా?", "అవును. కారణాలు ఇద్దరిలోనూ ఉండవచ్చు, కాబట్టి ఇద్దరినీ ఒకే సమయంలో మూల్యాంకనం చేస్తారు."],
      ["అన్ని పరీక్షలు అవసరమా?", "లేదు. పరీక్షలు వ్యక్తిగత మరియు నిపుణుల ఆధారితంగా నిర్ణయించబడతాయి."],
      ["కౌన్సెలింగ్ వైద్య సంరక్షణకు వేరా?", "కౌన్సెలింగ్ గోప్యత, అవగాహన మరియు మానసిక సహాయాన్ని వైద్య సంరక్షణతో కలుపుతుంది."],
    ],
    contactTitle: "సమాచారం అవసరమా?",
    contactText: "స్థానిక ఆరోగ్య కార్యకర్తను సంప్రదించండి లేదా అధీకృత PHC‌ను సందర్శించండి. వైద్య సమస్యలకు వైద్యుడిని సంప్రదించండి.",
    footer: "ప్రజా కార్యక్రమ సమాచారం",
  },
};

export default function Home() {
  const { language } = useLanguage();
  const t = copy[language];

  useEffect(() => {
    const privacySignals = navigator as Navigator & {
      globalPrivacyControl?: boolean;
    };
    if (navigator.doNotTrack === "1" || privacySignals.globalPrivacyControl) {
      return;
    }
    void fetch(`${API_URL}/analytics/visitor`, {
      method: "POST",
      credentials: "include",
    }).then((response) => {
      if (!response.ok) {
        throw new Error(`Visitor analytics returned ${response.status}`);
      }
    }).catch(() => {
      console.error("Anonymous visitor analytics could not be recorded.");
    });
  }, []);

  return (
    <main className="min-h-screen overflow-hidden bg-[#f7fafc]">
      <header className="sticky top-0 z-40 border-b border-slate-200/80 bg-white/95 backdrop-blur">
        <nav className="mx-auto flex max-w-7xl items-center justify-between px-4 py-3 sm:px-6" aria-label="Main navigation">
          <Link href="/" className="flex items-center gap-3 text-[#183b56]">
            <span className="grid size-10 place-items-center rounded-full bg-[#eaf7f3]"><HeartHandshake size={22} /></span>
            <span className="font-bold">{t.brand}</span>
          </Link>
          <div className="hidden items-center gap-6 lg:flex">
            {t.nav.map((item, index) => (
              <a key={item} href={["#introduction", "#objectives", "#services", "#referral", "#faq"][index]} className="text-sm font-medium text-slate-700 hover:text-[#176e68]">{item}</a>
            ))}
          </div>
          <div className="flex items-center gap-2">
            <LanguageSwitch />
            <Link href="/login" className="hidden min-h-11 items-center rounded-lg bg-[#183b56] px-4 text-sm font-semibold text-white sm:inline-flex">{t.login}</Link>
          </div>
        </nav>
      </header>

      <section className="relative mx-auto grid max-w-7xl items-center gap-10 px-4 py-16 sm:px-6 lg:grid-cols-[1.05fr_.95fr] lg:py-24">
        <div>
          <p className="mb-5 inline-flex rounded-full bg-[#eaf7f3] px-4 py-2 text-sm font-bold text-[#176e68]">{t.heroEyebrow}</p>
          <h1 className="max-w-3xl text-4xl font-bold leading-tight text-[#183b56] sm:text-5xl lg:text-6xl">{t.heroTitle}</h1>
          <p className="mt-6 max-w-2xl text-lg leading-8 text-slate-600">{t.heroText}</p>
          <div className="mt-8 flex flex-wrap gap-3">
            <Button className="bg-[#238b84] text-white hover:bg-[#176e68]"><a href="#introduction">{t.start}</a></Button>
            <Button className="border border-slate-300 bg-white text-[#183b56]"><a href="#referral">{t.referral}</a></Button>
          </div>
        </div>
        <Card className="relative min-h-[330px] overflow-hidden bg-[#eaf7f3] p-6">
          <svg viewBox="0 0 520 390" role="img" aria-label="Original illustration of supportive couple care" className="h-full w-full">
            <circle cx="260" cy="195" r="170" fill="#fff" />
            <path d="M130 310c20-82 74-132 130-132s110 50 130 132" fill="#238b84" opacity=".16" />
            <circle cx="220" cy="150" r="48" fill="#e8a66b" />
            <circle cx="300" cy="150" r="48" fill="#183b56" opacity=".75" />
            <path d="M174 310c10-74 38-112 46-112s36 38 46 112" fill="#238b84" />
            <path d="M254 310c10-74 38-112 46-112s36 38 46 112" fill="#e8a66b" />
            <path d="M220 178c20 10 60 10 80 0" fill="none" stroke="#263746" strokeWidth="8" strokeLinecap="round" />
          </svg>
        </Card>
      </section>

      <section id="introduction" className="mx-auto max-w-7xl px-4 py-16 sm:px-6">
        <div className="grid gap-8 lg:grid-cols-[.8fr_1.2fr]">
          <div><p className="text-sm font-bold uppercase tracking-widest text-[#176e68]">01</p><h2 className="mt-3 text-3xl font-bold text-[#183b56]">{t.introTitle}</h2></div>
          <p className="text-lg leading-8 text-slate-600">{t.introText}</p>
        </div>
      </section>

      <section id="objectives" className="bg-white py-16">
        <div className="mx-auto max-w-7xl px-4 sm:px-6">
          <h2 className="text-3xl font-bold text-[#183b56]">{t.objectivesTitle}</h2>
          <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {t.objectives.map((item, index) => <Card key={item} className="p-6"><ShieldCheck className="text-[#238b84]" /><p className="mt-5 font-semibold text-[#183b56]">{index + 1}. {item}</p></Card>)}
          </div>
        </div>
      </section>

      <section className="mx-auto max-w-7xl px-4 py-16 sm:px-6">
        <h2 className="text-3xl font-bold text-[#183b56]">{t.worksTitle}</h2>
        <ol className="mt-8 grid gap-3 md:grid-cols-5">
          {t.works.map((item, index) => <li key={item} className="rounded-xl border border-slate-200 bg-white p-5"><span className="grid size-8 place-items-center rounded-full bg-[#eaf7f3] text-sm font-bold text-[#176e68]">{index + 1}</span><p className="mt-4 font-semibold text-[#263746]">{item}</p></li>)}
        </ol>
      </section>

      <section id="services" className="bg-[#183b56] py-16 text-white">
        <div className="mx-auto max-w-7xl px-4 sm:px-6">
          <h2 className="text-3xl font-bold">{t.servicesTitle}</h2>
          <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {t.services.map(([title, text]) => <Card key={title} className="border-white/10 bg-white p-6 text-[#263746]"><HeartHandshake className="text-[#238b84]" /><h3 className="mt-4 font-bold text-[#183b56]">{title}</h3><p className="mt-2 text-sm leading-6 text-slate-600">{text}</p></Card>)}
          </div>
        </div>
      </section>

      <section className="mx-auto grid max-w-7xl gap-8 px-4 py-16 sm:px-6 lg:grid-cols-2">
        <Card className="p-8"><Users className="text-[#238b84]" /><h2 className="mt-5 text-3xl font-bold text-[#183b56]">{t.healthTitle}</h2><p className="mt-4 leading-7 text-slate-600">{t.healthText}</p></Card>
        <Card className="p-8"><Baby className="text-[#238b84]" /><h2 className="mt-5 text-3xl font-bold text-[#183b56]">{language === "en" ? "Pregnancy planning" : "గర్భ నిర్ధారణ సమాచారం"}</h2><p className="mt-4 leading-7 text-slate-600">{language === "en" ? "Fertility information is supportive and non-judgmental. This page does not replace a clinical consultation." : "ఈ సమాచారం గర్భం మరియు సంతానాన్ని గౌరవంగా అర్థం చేసుకోవడానికి సహాయపడుతుంది. ఇది వైద్య సలహాకు ప్రత్యామ్నాయం కాదు."}</p></Card>
      </section>

      <section id="referral" className="bg-[#eaf7f3] py-16">
        <div className="mx-auto max-w-7xl px-4 sm:px-6">
          <h2 className="text-3xl font-bold text-[#183b56]">{t.referralTitle}</h2>
          <ol className="mt-8 grid gap-3 md:grid-cols-3 lg:grid-cols-6">
            {t.referralSteps.map((step, index) => <li key={step} className="rounded-xl bg-white p-5"><Stethoscope size={20} className="text-[#238b84]" /><p className="mt-4 text-sm font-semibold text-[#263746]">{index + 1}. {step}</p></li>)}
          </ol>
        </div>
      </section>

      <section id="faq" className="mx-auto max-w-4xl px-4 py-16 sm:px-6">
        <h2 className="text-3xl font-bold text-[#183b56]">{t.faqTitle}</h2>
        <div className="mt-8 space-y-3">
          {t.faqs.map(([question, answer]) => <details key={question} className="rounded-xl border border-slate-200 bg-white p-5"><summary className="cursor-pointer font-semibold text-[#183b56]">{question}</summary><p className="mt-3 leading-7 text-slate-600">{answer}</p></details>)}
        </div>
      </section>

      <section className="mx-auto max-w-7xl px-4 pb-16 sm:px-6">
        <Card className="grid gap-6 p-8 md:grid-cols-3">
          <div><h2 className="text-2xl font-bold text-[#183b56]">{t.contactTitle}</h2><p className="mt-3 text-slate-600">{t.contactText}</p></div>
          <p className="flex items-center gap-3 text-sm text-slate-700"><MapPin className="text-[#238b84]" /> West Godavari, Andhra Pradesh</p>
          <div className="space-y-3 text-sm text-slate-700"><p className="flex items-center gap-3"><Phone className="text-[#238b84]" /> Local PHC reception</p><p className="flex items-center gap-3"><Mail className="text-[#238b84]" /> Programme office</p></div>
        </Card>
      </section>

      <footer className="border-t border-slate-200 bg-white">
        <div className="mx-auto flex max-w-7xl flex-col gap-3 px-4 py-8 text-sm text-slate-600 sm:flex-row sm:items-center sm:justify-between sm:px-6">
          <div>
            <p>© 2026 Santhana Lakshmi. {t.footer}</p>
            <p className="mt-1 text-xs">{language === "en" ? "Anonymous daily visit counts only; no visitor identities or health information are stored. Do Not Track is respected." : "గుర్తింపు లేదా ఆరోగ్య సమాచారం నిల్వ చేయకుండా రోజువారీ సమగ్ర సందర్శనలనే లెక్కిస్తాం. Do Not Track అభ్యర్థన గౌరవించబడుతుంది."}</p>
          </div>
          <Link href="/login" className="font-semibold text-[#176e68]">{t.login} <ArrowRight className="inline size-4" /></Link>
        </div>
      </footer>
    </main>
  );
}
