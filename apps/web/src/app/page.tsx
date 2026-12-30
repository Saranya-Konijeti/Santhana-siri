"use client";

import { useEffect, useState, type MouseEvent } from "react";
import Image from "next/image";
import Link from "next/link";
import {
  ArrowRight,
  Baby,
  Building2,
  CalendarCheck,
  ClipboardCheck,
  HeartHandshake,
  Lock,
  Mail,
  MapPin,
  Menu,
  Phone,
  ShieldCheck,
  Stethoscope,
  Users,
  X,
} from "lucide-react";
import { LanguageSwitch } from "@/components/LanguageSwitch";
import { BrandLogo } from "@/components/BrandLogo";
import { useLanguage } from "@/components/LanguageProvider";

const API_URL = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:3001";

type NavItem = {
  id: "home" | "about" | "services" | "contact";
  label: string;
};

type LandingCopy = {
  brand: string;
  brandSubtitle: string;
  login: string;
  navAriaLabel: string;
  menuOpenLabel: string;
  menuCloseLabel: string;
  nav: NavItem[];
  heroEyebrow: string;
  heroTitle: string;
  heroText: string;
  exploreServices: string;
  heroTrust: readonly string[];
  showcaseTitle: string;
  showcaseSubtitle: string;
  floatTopTitle: string;
  floatTopText: string;
  floatBottomTitle: string;
  floatBottomText: string;
  aboutBadge: string;
  aboutTitle: string;
  aboutText: string;
  objectivesTitle: string;
  objectives: readonly string[];
  worksTitle: string;
  worksSubtitle: string;
  works: readonly string[];
  healthTitle: string;
  healthText: string;
  planningTitle: string;
  planningText: string;
  servicesBadge: string;
  servicesTitle: string;
  servicesSubtitle: string;
  services: readonly (readonly [string, string])[];
  referralBadge: string;
  referralTitle: string;
  referralSteps: readonly string[];
  contactBadge: string;
  contactTitle: string;
  contactText: string;
  contactNote: string;
  contactLocationLabel: string;
  contactLocationValue: string;
  contactFacilityLabel: string;
  contactFacilityValue: string;
  contactOfficeLabel: string;
  contactOfficeValue: string;
  footer: string;
  privacyNotice: string;
};

const copy: Record<"en" | "te", LandingCopy> = {
  en: {
    brand: "Santhana Siri",
    brandSubtitle: "Couple Care Platform",
    login: "Login",
    navAriaLabel: "Main navigation",
    menuOpenLabel: "Open navigation menu",
    menuCloseLabel: "Close navigation menu",
    nav: [
      { id: "home", label: "Home" },
      { id: "about", label: "About Us" },
      { id: "services", label: "Services" },
      { id: "contact", label: "Contact Us" },
    ],
    heroEyebrow: "West Godavari district programme",
    heroTitle: "Private, respectful care for couples seeking parenthood",
    heroText:
      "Understand options, receive compassionate counselling, complete appropriate evaluations, and continue care through organised follow-up — supporting both partners every step of the way.",
    exploreServices: "Explore Services",
    heroTrust: [
      "Privacy-first design",
      "PHC-to-specialist flow",
      "Both partners included",
    ],
    showcaseTitle: "Santhana Siri",
    showcaseSubtitle: "Digital Counselling & Couple Care",
    floatTopTitle: "Respectful Guidance",
    floatTopText: "Dignity & empathy first",
    floatBottomTitle: "Private & Coordinated",
    floatBottomText: "Protected couple records",
    aboutBadge: "About Us",
    aboutTitle: "A programme for informed, equal care",
    aboutText:
      "The programme supports couples through counselling, basic evaluation, specialist referral, and continuity of care. Both partners are included respectfully in every stage of their journey.",
    objectivesTitle: "Programme objectives",
    objectives: [
      "Support couples awaiting pregnancy",
      "Provide respectful counselling and basic assessment",
      "Identify concerns early and support appropriate referrals",
      "Promote continuity of care",
    ],
    worksTitle: "How the programme works",
    worksSubtitle: "Five clear, respectful steps guiding each couple.",
    works: [
      "Registration and welcome",
      "History and assessment",
      "Information and counselling",
      "Referral when needed",
      "Follow-up and support",
    ],
    healthTitle: "Both partners' reproductive health",
    healthText:
      "Evaluation is individualised. Pregnancy history does not exclude a male or female factor. Public pages do not provide a diagnosis or fixed test package.",
    planningTitle: "Pregnancy planning",
    planningText:
      "Fertility information is supportive and non-judgmental. This page does not replace a clinical consultation.",
    servicesBadge: "Programme Services",
    servicesTitle: "Counselling services",
    servicesSubtitle:
      "Structured, confidential support across key stages of couple care.",
    services: [
      ["Pre-conception", "Planning, nutrition, reproductive health and lifestyle"],
      ["Infertility", "Understanding causes and evaluating both partners"],
      ["ART", "Information on clinical options and ethical considerations"],
      ["Psychological support", "Stress, communication and family pressure"],
      ["Alternative parenthood", "Voluntary adoption information and referral"],
      ["Follow-up", "Treatment adherence and pregnancy-related support"],
    ],
    referralBadge: "Care Coordination",
    referralTitle: "The referral pathway",
    referralSteps: [
      "Identify the couple",
      "Awareness and counselling",
      "PHC assessment",
      "CHC or hospital",
      "Specialist consultation",
      "Follow-up",
    ],
    contactBadge: "Contact Us",
    contactTitle: "Need information?",
    contactText:
      "Speak with a local health worker or visit an authorised primary health centre. Consult a doctor for medical concerns.",
    contactNote:
      "Authorised staff and registered couples may sign in using the programme portal.",
    contactLocationLabel: "District",
    contactLocationValue: "West Godavari, Andhra Pradesh",
    contactFacilityLabel: "Facility access",
    contactFacilityValue: "Local PHC reception",
    contactOfficeLabel: "Coordination",
    contactOfficeValue: "Programme office",
    footer: "Public programme information",
    privacyNotice:
      "Anonymous daily visit counts only; no visitor identities or health information are stored. Do Not Track is respected.",
  },
  te: {
    brand: "సంతాన లక్ష్మి",
    brandSubtitle: "దంపతుల సంరక్షణ వేదిక",
    login: "లాగిన్",
    navAriaLabel: "ప్రధాన నావిగేషన్",
    menuOpenLabel: "నావిగేషన్ మెనూ తెరవండి",
    menuCloseLabel: "నావిగేషన్ మెనూ మూసివేయండి",
    nav: [
      { id: "home", label: "హోమ్" },
      { id: "about", label: "మా గురించి" },
      { id: "services", label: "సేవలు" },
      { id: "contact", label: "సంప్రదించండి" },
    ],
    heroEyebrow: "పశ్చిమ గోదావరి జిల్లా కార్యక్రమం",
    heroTitle: "సంతానాన్ని ఆశించే దంపతులకు గోప్యమైన, గౌరవమైన సంరక్షణ",
    heroText:
      "అవకాశాలను తెలుసుకోండి, గౌరవప్రదమైన కౌన్సెలింగ్ పొందండి, అవసరమైన పరీక్షలు పూర్తి చేయండి మరియు ఇద్దరు భాగస్వాములకు సహకరిస్తూ ఫాలో-అప్ ద్వారా సంరక్షణను కొనసాగించండి.",
    exploreServices: "సేవలను చూడండి",
    heroTrust: [
      "గోప్యతకు ప్రాధాన్యత",
      "PHC నుండి నిపుణుల వరకు",
      "ఇద్దరు భాగస్వాముల సంరక్షణ",
    ],
    showcaseTitle: "సంతాన లక్ష్మి",
    showcaseSubtitle: "డిజిటల్ కౌన్సెలింగ్ & దంపతుల సంరక్షణ",
    floatTopTitle: "గౌరవప్రదమైన మార్గదర్శనం",
    floatTopText: "మర్యాద & సానుభూతి ప్రధానం",
    floatBottomTitle: "గోప్యత & సమన్వయం",
    floatBottomText: "సురక్షిత దంపతుల రికార్డులు",
    aboutBadge: "మా గురించి",
    aboutTitle: "సమానమైన, సమాచారం ఆధారిత సంరక్షణ",
    aboutText:
      "ఈ కార్యక్రమం కౌన్సెలింగ్, ప్రాథమిక మూల్యాంకనం, నిపుణుల రిఫరల్ మరియు కొనసాగింపు సంరక్షణలో దంపతులకు సహకరిస్తుంది. ప్రతి దశలో ఇద్దరు భాగస్వాములకు గౌరవప్రదమైన సహాయం అందుతుంది.",
    objectivesTitle: "కార్యక్రమ లక్ష్యాలు",
    objectives: [
      "సంతానం కోసం ఎదురు చూస్తున్న దంపతులకు సహాయం",
      "గౌరవంగా కౌన్సెలింగ్ మరియు ప్రాథమిక మూల్యాంకనం",
      "సమస్యలను ముందే గుర్తించి తగిన రిఫరల్‌కు సహాయం",
      "సంరక్షణ కొనసాగింపు",
    ],
    worksTitle: "కార్యక్రమం ఎలా పనిచేస్తుంది",
    worksSubtitle: "ప్రతి దంపతులకు మార్గదర్శకం చేసే ఐదు స్పష్టమైన దశలు.",
    works: [
      "రిజిస్ట్రేషన్ మరియు స్వాగతం",
      "చరిత్ర మరియు మూల్యాంకనం",
      "సమాచారం మరియు కౌన్సెలింగ్",
      "అవసరమైతే రిఫరల్",
      "ఫాలో-అప్ మరియు సహాయం",
    ],
    healthTitle: "ఇద్దరు భాగస్వాముల పునరుత్పత్తి ఆరోగ్యం",
    healthText:
      "మూల్యాంకనం వ్యక్తిగతంగా ఉంటుంది. గర్భ చరిత్ర పురుష లేదా స్త్రీ కారణాన్ని పూర్తిగా తొలగించదు. ప్రజా పేజీలు రోగనిర్ధారణ లేదా స్థిర పరీక్ష ప్యాకేజీని అందించవు.",
    planningTitle: "గర్భ నిర్ధారణ సమాచారం",
    planningText:
      "ఈ సమాచారం గర్భం మరియు సంతానాన్ని గౌరవంగా అర్థం చేసుకోవడానికి సహాయపడుతుంది. ఇది వైద్య సలహాకు ప్రత్యామ్నాయం కాదు.",
    servicesBadge: "కార్యక్రమ సేవలు",
    servicesTitle: "కౌన్సెలింగ్ సేవలు",
    servicesSubtitle:
      "దంపతుల సంరక్షణలోని ప్రధాన దశలలో గోప్యమైన మరియు వ్యవస్థీకృత సహాయం.",
    services: [
      ["గర్భాధాన పూర్వం", "ఆసూత్రణ, పోషణ, పునరుత్పత్తి ఆరోగ్యం మరియు జీవనశైలి"],
      ["సంతానలేమి", "సంతానలేమి కారణాలు మరియు ఇద్దరి మూల్యాంకనం"],
      ["ART", "చికిత్స ఎంపికలు మరియు నైతిక అంశాలు"],
      ["మానసిక సహాయం", "ఒత్తిడి, సంభాషణ మరియు కుటుంబ ఒత్తిడి"],
      ["ప్రత్యామ్నాయ కుటుంబం", "దత్తత సమాచారం మరియు స్వచ్ఛంద రిఫరల్"],
      ["ఫాలో-అప్", "చికిత్స పాటింపు మరియు గర్భ సంరక్షణ సహాయం"],
    ],
    referralBadge: "సంరక్షణ సమన్వయం",
    referralTitle: "రిఫరల్ మార్గం",
    referralSteps: [
      "దంపతులను గుర్తించడం",
      "అవగాహన మరియు కౌన్సెలింగ్",
      "PHC మూల్యాంకనం",
      "CHC లేదా ఆసుపత్రి",
      "నిపుణుల సంప్రదింపు",
      "ఫాలో-అప్",
    ],
    contactBadge: "సంప్రదించండి",
    contactTitle: "సమాచారం అవసరమా?",
    contactText:
      "స్థానిక ఆరోగ్య కార్యకర్తను సంప్రదించండి లేదా అధీకృత PHC‌ను సందర్శించండి. వైద్య సమస్యలకు వైద్యుడిని సంప్రదించండి.",
    contactNote:
      "అధీకృత సిబ్బంది మరియు నమోదైన దంపతులు కార్యక్రమ పోర్టల్ ద్వారా లాగిన్ కావచ్చు.",
    contactLocationLabel: "జిల్లా",
    contactLocationValue: "పశ్చిమ గోదావరి, ఆంధ్రప్రదేశ్",
    contactFacilityLabel: "కేంద్ర సహాయం",
    contactFacilityValue: "స్థానిక PHC రిసెప్షన్",
    contactOfficeLabel: "సమన్వయం",
    contactOfficeValue: "కార్యక్రమ కార్యాలయం",
    footer: "ప్రజా కార్యక్రమ సమాచారం",
    privacyNotice:
      "గుర్తింపు లేదా ఆరోగ్య సమాచారం నిల్వ చేయకుండా రోజువారీ సమగ్ర సందర్శనలనే లెక్కిస్తాం. Do Not Track అభ్యర్థన గౌరవించబడుతుంది.",
  },
};

const objectiveIcons = [
  HeartHandshake,
  ShieldCheck,
  Stethoscope,
  CalendarCheck,
] as const;

const serviceIcons = [
  Baby,
  Users,
  Stethoscope,
  HeartHandshake,
  ShieldCheck,
  ClipboardCheck,
] as const;

const heroTrustIcons = [ShieldCheck, Building2, HeartHandshake] as const;

export default function Home() {
  const { language } = useLanguage();
  const t = copy[language];
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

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
    })
      .then((response) => {
        if (!response.ok) {
          throw new Error(`Visitor analytics returned ${response.status}`);
        }
      })
      .catch(() => undefined);
  }, []);

  function scrollToSection(event: MouseEvent<HTMLAnchorElement>, sectionId: string) {
    event.preventDefault();
    setMobileMenuOpen(false);
    const target = document.getElementById(sectionId);
    if (target) {
      target.scrollIntoView({ behavior: "smooth", block: "start" });
      window.history.replaceState(null, "", `#${sectionId}`);
    }
  }

  return (
    <div id="home" className="min-h-screen bg-[#faf7f2] text-[#1e293b]">
      <section aria-label="Programme leadership">
        <div className="border-b border-slate-200 bg-[#002060] px-4 py-1.5 text-[11px] font-semibold text-white sm:px-6 sm:text-sm lg:px-8">
          <div className="mx-auto flex max-w-7xl items-center justify-between gap-4">
            <span>Government of Andhra Pradesh</span>
            <span className="text-right">West Godavari District Administration</span>
          </div>
        </div>

        <div className="bg-white">
          <div className="mx-auto grid max-w-7xl grid-cols-[1fr_auto_1fr] items-center gap-2 px-3 py-2 sm:gap-5 sm:px-6 lg:px-8">
            <div className="flex min-w-0 items-center gap-2 sm:gap-3">
              <div className="shrink-0 rounded-full border-2 border-[#d59619] bg-white p-0.5 shadow-sm">
                <Image
                  src="/branding/chandrababu.jpeg"
                  alt="Sri N. Chandrababu Naidu"
                  width={72}
                  height={72}
                  unoptimized
                  className="h-12 w-12 rounded-full object-cover sm:h-14 sm:w-14"
                />
              </div>
              <div className="min-w-0 leading-tight">
                <p className="truncate text-[10px] font-bold text-[#002060] sm:text-sm">
                  Sri N. Chandrababu Naidu
                </p>
                <p className="text-[9px] text-[#900040] sm:text-xs">
                  Hon&apos;ble Chief Minister
                </p>
              </div>
            </div>

            <div className="flex items-center gap-2 text-center sm:gap-4">
              <Image
                src="/branding/santhana-emblem.png"
                alt=""
                width={72}
                height={72}
                unoptimized
                className="hidden h-14 w-14 shrink-0 object-contain sm:block"
              />
              <div>
                <p className="whitespace-nowrap text-xl font-bold tracking-tight text-[#002060] sm:text-3xl lg:text-4xl">
                  Santhana <span className="text-[#900040]">Siri</span>
                </p>
                <p className="text-[9px] font-medium text-slate-600 sm:text-sm">
                  A Holistic Parenthood Programme
                </p>
              </div>
            </div>

            <div className="flex min-w-0 items-center justify-end gap-2 text-right sm:gap-3">
              <div className="min-w-0 leading-tight">
                <p className="truncate text-[10px] font-bold text-[#002060] sm:text-sm">
                  Smt. C. Nagarani, IAS
                </p>
                <p className="text-[9px] text-[#900040] sm:text-xs">
                  Collector &amp; District Magistrate
                </p>
              </div>
              <div className="shrink-0 rounded-full border-2 border-[#d59619] bg-white p-0.5 shadow-sm">
                <Image
                  src="/branding/nagarani-ias-updated.jpeg"
                  alt="Smt. C. Nagarani, IAS"
                  width={72}
                  height={72}
                  unoptimized
                  className="h-12 w-12 rounded-full object-cover sm:h-14 sm:w-14"
                />
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Sticky Navigation Bar */}
      <header className="sticky top-0 z-40 border-y border-[#002060]/20 bg-white/95 backdrop-blur">
        <nav
          className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-x-3 gap-y-2 px-4 py-2.5 sm:flex-nowrap sm:px-6 sm:py-3 lg:px-8"
          aria-label={t.navAriaLabel}
        >
          <div className="order-1 hidden items-center gap-7 lg:flex">
            {t.nav.map((item) => (
              <a
                key={item.id}
                href={`#${item.id}`}
                onClick={(event) => scrollToSection(event, item.id)}
                className="rounded-lg px-2.5 py-1.5 text-sm font-semibold text-slate-600 transition hover:bg-[#002060]/[0.05] hover:text-[#002060] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#002060]"
              >
                {item.label}
              </a>
            ))}
          </div>

          <button
            type="button"
            onClick={() => setMobileMenuOpen((open) => !open)}
            aria-expanded={mobileMenuOpen}
            aria-controls="mobile-navigation-panel"
            aria-label={mobileMenuOpen ? t.menuCloseLabel : t.menuOpenLabel}
            className="order-2 inline-flex min-h-11 min-w-11 items-center justify-center rounded-xl border border-[#002060]/20 bg-white text-[#002060] transition hover:bg-[#002060]/[0.05] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#002060] sm:order-3 lg:hidden"
          >
            {mobileMenuOpen ? (
              <X size={20} aria-hidden="true" />
            ) : (
              <Menu size={20} aria-hidden="true" />
            )}
          </button>

          <div className="order-3 flex w-full items-center justify-between gap-2 border-t border-slate-100 pt-2 sm:order-2 sm:w-auto sm:justify-end sm:gap-3 sm:border-0 sm:pt-0 lg:order-3">
            <LanguageSwitch />
            <Link
              href="/login"
              className="inline-flex min-h-10 shrink-0 items-center gap-2 rounded-full bg-[#002060] px-4 text-sm font-semibold text-white shadow-[0_8px_20px_rgba(0,32,96,0.18)] transition hover:bg-[#00184a] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#002060] sm:min-h-11 sm:px-5"
            >
              <span>{t.login}</span>
              <ArrowRight size={16} aria-hidden="true" />
            </Link>
          </div>
        </nav>

        {/* Mobile / Tablet Navigation Drawer */}
        {mobileMenuOpen && (
          <div
            id="mobile-navigation-panel"
            className="border-t border-[#002060]/20 bg-white px-4 pb-5 pt-3 shadow-[0_14px_30px_rgba(0,32,96,0.08)] sm:px-6 lg:hidden"
          >
            <div className="mx-auto flex max-w-7xl flex-col gap-1">
              {t.nav.map((item) => (
                <a
                  key={item.id}
                  href={`#${item.id}`}
                  onClick={(event) => scrollToSection(event, item.id)}
                  className="flex min-h-11 items-center rounded-xl px-3 text-sm font-semibold text-[#002060] transition hover:bg-[#002060]/[0.05] hover:text-[#002060]"
                >
                  {item.label}
                </a>
              ))}
            </div>
          </div>
        )}
      </header>

      <main className="overflow-x-clip">
        {/* Hero Section */}
        <section className="relative overflow-hidden bg-[#faf7f2]">
          {/* Subtle atmospheric background glows matching the official logo palette */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -right-32 -top-24 size-[28rem] rounded-full bg-[#fff1cf]/70 blur-3xl"
          />
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -left-24 bottom-0 size-80 rounded-full bg-[#900040]/[0.12] blur-3xl"
          />

          <div className="relative mx-auto grid max-w-7xl items-center gap-8 px-4 py-8 sm:px-6 sm:py-10 lg:grid-cols-[1.06fr_0.94fr] lg:gap-12 lg:px-8 lg:py-8">
            {/* Hero Left Content */}
            <div>
              <p className="inline-flex items-center gap-2 rounded-full border border-[#002060]/15 bg-[#fdf6ec]/70 px-4 py-2 text-xs font-bold text-[#002060] sm:text-sm">
                <HeartHandshake size={16} className="text-[#900040]" aria-hidden="true" />
                <span>{t.heroEyebrow}</span>
              </p>

              <h1 className="mt-4 max-w-2xl text-4xl font-extrabold leading-[1.08] tracking-tight text-[#002060] sm:text-[2.75rem] xl:text-[2.75rem]">
                <span>{t.heroTitle}</span>
                <span
                  aria-hidden="true"
                  className="mt-3 block h-1 w-24 rounded-full bg-gradient-to-r from-[#900040] via-[#d59619] to-[#002060]"
                />
              </h1>

              <p className="mt-4 max-w-xl text-base leading-7 text-slate-600 sm:text-[16px]">
                {t.heroText}
              </p>

              <div className="mt-6 flex flex-wrap items-center gap-3.5">
                <Link
                  href="/login"
                  className="inline-flex min-h-12 items-center justify-center gap-2 rounded-full bg-[#002060] px-7 text-sm font-semibold text-white shadow-[0_12px_28px_rgba(0,32,96,0.24)] transition hover:bg-[#00184a] hover:shadow-[0_14px_32px_rgba(0,32,96,0.3)] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#002060] sm:text-[15px]"
                >
                  <span>{t.login}</span>
                  <ArrowRight size={17} aria-hidden="true" />
                </Link>
                <a
                  href="#services"
                  onClick={(event) => scrollToSection(event, "services")}
                  className="inline-flex min-h-12 items-center justify-center rounded-full border border-[#002060]/20 bg-white px-7 text-sm font-semibold text-[#002060] shadow-[0_6px_16px_rgba(0,32,96,0.06)] transition hover:border-[#002060]/35 hover:bg-[#002060]/[0.04] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#002060] sm:text-[15px]"
                >
                  {t.exploreServices}
                </a>
              </div>

              <ul className="mt-6 flex flex-wrap items-center gap-x-6 gap-y-3 text-xs font-medium text-slate-600 sm:text-sm">
                {t.heroTrust.map((item, index) => {
                  const Icon = heroTrustIcons[index];
                  return (
                    <li key={item} className="inline-flex items-center gap-2">
                      <Icon
                        size={16}
                        className="shrink-0 text-[#16724b]"
                        aria-hidden="true"
                      />
                      <span>{item}</span>
                    </li>
                  );
                })}
              </ul>
            </div>

            {/* Hero Right Visual Showcase */}
            <div className="relative mx-auto w-full max-w-[500px] px-2 py-4 sm:px-5 sm:py-5">
              {/* Outer layered white frame matching reference visual polish */}
              <div className="relative rounded-[36px] border border-[#002060]/20 bg-white p-4 shadow-[0_28px_70px_rgba(0,32,96,0.09)] sm:p-5">
                <div className="relative flex min-h-[260px] flex-col items-center justify-center overflow-hidden rounded-[26px] bg-gradient-to-br from-[#fdf6ec] via-[#faf7f2] to-[#d59619]/[0.12] px-6 py-8 text-center sm:min-h-[300px]">
                  {/* Subtle concentric rings */}
                  <span
                    aria-hidden="true"
                    className="pointer-events-none absolute size-52 rounded-full border border-[#16724b]/15"
                  />
                  <span
                    aria-hidden="true"
                    className="pointer-events-none absolute size-72 rounded-full border border-[#002060]/[0.09]"
                  />
                  <span
                    aria-hidden="true"
                    className="pointer-events-none absolute size-96 rounded-full border border-[#d59619]/20"
                  />

                  {/* Centered Official Logo Showcase */}
                  <div className="relative z-10 flex flex-col items-center rounded-[28px] border border-[#002060]/25 bg-white p-5 shadow-[0_20px_50px_rgba(0,32,96,0.12)] sm:p-6">
                    <BrandLogo size={220} alt={t.showcaseTitle} priority className="h-auto w-44 sm:w-52" />
                  </div>
                </div>
              </div>

              {/* Floating Callout — Top Left */}
              <div className="absolute left-0 top-0 z-20 flex items-center gap-3 rounded-2xl border border-[#002060]/20 bg-white px-3.5 py-2.5 shadow-[0_14px_34px_rgba(0,32,96,0.12)] sm:-left-3 sm:px-4 sm:py-3">
                <span className="grid size-9 shrink-0 place-items-center rounded-xl bg-[#fdf2f6] text-[#900040]">
                  <HeartHandshake size={18} aria-hidden="true" />
                </span>
                <div>
                  <p className="text-xs font-bold leading-tight text-[#002060]">
                    {t.floatTopTitle}
                  </p>
                  <p className="mt-0.5 text-[11px] leading-tight text-slate-500">
                    {t.floatTopText}
                  </p>
                </div>
              </div>

              {/* Floating Callout — Bottom Right */}
              <div className="absolute bottom-0 right-0 z-20 flex items-center gap-3 rounded-2xl border border-[#002060]/20 bg-white px-3.5 py-2.5 shadow-[0_14px_34px_rgba(0,32,96,0.12)] sm:-right-3 sm:px-4 sm:py-3">
                <span className="grid size-9 shrink-0 place-items-center rounded-xl bg-[#d59619]/20 text-[#94620e]">
                  <Lock size={17} aria-hidden="true" />
                </span>
                <div>
                  <p className="text-xs font-bold leading-tight text-[#002060]">
                    {t.floatBottomTitle}
                  </p>
                  <p className="mt-0.5 text-[11px] leading-tight text-slate-500">
                    {t.floatBottomText}
                  </p>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* About Us Section */}
        <section
          id="about"
          className="scroll-mt-20 bg-[#faf7f2] py-16 sm:py-20"
        >
          <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
            <div className="grid gap-8 lg:grid-cols-[0.85fr_1.15fr] lg:items-end">
              <div>
                <p className="inline-flex rounded-full border border-[#002060]/20 bg-[#fdf6ec]/70 px-3.5 py-1.5 text-xs font-bold text-[#900040]">
                  {t.aboutBadge}
                </p>
                <h2 className="mt-4 text-3xl font-bold tracking-tight text-[#002060] sm:text-4xl">
                  {t.aboutTitle}
                </h2>
                <span aria-hidden="true" className="mt-3 block h-1 w-20 rounded-full bg-gradient-to-r from-[#900040] to-[#d59619]" />
              </div>
              <p className="max-w-2xl text-base leading-8 text-slate-600 sm:text-lg">
                {t.aboutText}
              </p>
            </div>

            {/* Programme Objectives */}
            <div className="mt-14">
              <h3 className="border-l-4 border-[#d59619] pl-3 text-xl font-bold text-[#002060]">
                {t.objectivesTitle}
              </h3>
              <div className="mt-6 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
                {t.objectives.map((item, index) => {
                  const Icon = objectiveIcons[index];
                  return (
                    <div
                      key={item}
                      className="rounded-2xl border border-[#002060]/20 bg-[#faf7f2] p-6 shadow-[0_10px_28px_rgba(0,32,96,0.04)] transition hover:-translate-y-0.5 hover:border-[#16724b]/30 hover:bg-white hover:shadow-[0_16px_36px_rgba(0,32,96,0.08)]"
                    >
                      <div className="flex items-center justify-between">
                        <span className="grid size-11 place-items-center rounded-xl bg-[#fdf2f6] text-[#900040]">
                          <Icon size={20} aria-hidden="true" />
                        </span>
                        <span className="text-xs font-bold text-slate-400">
                          0{index + 1}
                        </span>
                      </div>
                      <p className="mt-5 text-[15px] font-semibold leading-6 text-[#002060]">
                        {item}
                      </p>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* How the programme works */}
            <div className="mt-14 rounded-[28px] border border-[#002060]/20 bg-[#faf7f2] p-6 sm:p-8">
              <div className="flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
                <h3 className="border-l-4 border-[#900040] pl-3 text-xl font-bold text-[#002060]">
                  {t.worksTitle}
                </h3>
                <p className="text-sm text-slate-600">{t.worksSubtitle}</p>
              </div>
              <ol className="mt-6 grid gap-3.5 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-5">
                {t.works.map((item, index) => (
                  <li
                    key={item}
                    className="rounded-2xl border border-[#002060]/20 bg-white p-5 shadow-[0_6px_18px_rgba(0,32,96,0.04)]"
                  >
                    <span className="grid size-8 place-items-center rounded-full bg-[#002060]/[0.08] text-xs font-bold text-[#002060]">
                      {index + 1}
                    </span>
                    <p className="mt-4 text-sm font-semibold leading-5 text-[#1e293b]">
                      {item}
                    </p>
                  </li>
                ))}
              </ol>
            </div>

            {/* Equal partner evaluation & planning cards */}
            <div className="mt-10 grid gap-6 lg:grid-cols-2">
              <div className="rounded-2xl border border-[#002060]/20 bg-white p-7 shadow-[0_12px_32px_rgba(0,32,96,0.06)] sm:p-8">
                <span className="grid size-11 place-items-center rounded-xl bg-[#fdf6ec] text-[#16724b]">
                  <Users size={22} aria-hidden="true" />
                </span>
                <h3 className="mt-5 text-2xl font-bold text-[#002060]">
                  {t.healthTitle}
                </h3>
                <p className="mt-3 leading-7 text-slate-600">{t.healthText}</p>
              </div>
              <div className="rounded-2xl border border-[#002060]/20 bg-white p-7 shadow-[0_12px_32px_rgba(0,32,96,0.06)] sm:p-8">
                <span className="grid size-11 place-items-center rounded-xl bg-[#d59619]/20 text-[#94620e]">
                  <Baby size={22} aria-hidden="true" />
                </span>
                <h3 className="mt-5 text-2xl font-bold text-[#002060]">
                  {t.planningTitle}
                </h3>
                <p className="mt-3 leading-7 text-slate-600">{t.planningText}</p>
              </div>
            </div>
          </div>
        </section>

        {/* Services Section */}
        <section
          id="services"
          className="relative scroll-mt-20 overflow-hidden bg-[#002060] py-16 text-white sm:py-20"
        >
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -right-24 -top-24 size-80 rounded-full bg-[#002060]/25 blur-3xl"
          />
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -bottom-24 -left-20 size-72 rounded-full bg-[#d59619]/15 blur-3xl"
          />

          <div className="relative mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
            <div className="max-w-2xl">
              <p className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/10 px-4 py-1.5 text-xs font-semibold text-[#fdf6ec]">
                <span className="size-2 rounded-full bg-[#d59619]" aria-hidden="true" />
                {t.servicesBadge}
              </p>
              <h2 className="mt-4 text-3xl font-bold tracking-tight text-white sm:text-4xl">
                {t.servicesTitle}
              </h2>
              <p className="mt-3 text-base leading-7 text-white/75">
                {t.servicesSubtitle}
              </p>
            </div>

            <div className="mt-10 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
              {t.services.map(([title, text], index) => {
                const Icon = serviceIcons[index];
                return (
                  <div
                    key={title}
                    className="rounded-2xl border border-white/10 bg-white p-7 text-[#1e293b] shadow-[0_18px_40px_rgba(13,45,112,0.2)] transition hover:-translate-y-0.5 hover:shadow-[0_22px_48px_rgba(13,45,112,0.26)]"
                  >
                    <span className="grid size-12 place-items-center rounded-xl bg-[#fdf6ec] text-[#16724b]">
                      <Icon size={22} aria-hidden="true" />
                    </span>
                    <h3 className="mt-5 text-lg font-bold text-[#002060]">{title}</h3>
                    <p className="mt-2 text-sm leading-6 text-slate-600">{text}</p>
                  </div>
                );
              })}
            </div>
          </div>
        </section>

        {/* Referral Pathway Band */}
        <section className="bg-[#fff1cf]/55 py-16 sm:py-20">
          <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
            <p className="inline-flex rounded-full border border-[#002060]/10 bg-white px-3.5 py-1.5 text-xs font-bold text-[#002060] shadow-sm">
              {t.referralBadge}
            </p>
            <h2 className="mt-4 border-l-4 border-[#d59619] pl-4 text-3xl font-bold tracking-tight text-[#002060]">
              {t.referralTitle}
            </h2>
            <ol className="mt-8 grid gap-4 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-6">
              {t.referralSteps.map((step, index) => (
                <li
                  key={step}
                  className="rounded-2xl border border-[#16724b]/15 bg-white p-5 shadow-[0_10px_24px_rgba(0,32,96,0.05)]"
                >
                  <div className="flex items-center justify-between">
                    <span className="grid size-9 place-items-center rounded-xl bg-[#fdf6ec] text-[#16724b]">
                      <Stethoscope size={18} aria-hidden="true" />
                    </span>
                    <span className="text-xs font-bold text-slate-400">
                      0{index + 1}
                    </span>
                  </div>
                  <p className="mt-4 text-sm font-semibold leading-5 text-[#002060]">
                    {step}
                  </p>
                </li>
              ))}
            </ol>
          </div>
        </section>

        {/* Contact Us Section — strictly verified existing info only */}
        <section
          id="contact"
          className="scroll-mt-20 mx-auto max-w-7xl px-4 py-16 sm:px-6 sm:py-20 lg:px-8"
        >
          <div className="rounded-[28px] border border-[#002060]/20 bg-white p-7 shadow-[0_20px_55px_rgba(0,32,96,0.07)] sm:p-10 lg:p-12">
            <div className="grid gap-10 lg:grid-cols-[1.05fr_0.95fr] lg:items-center">
              <div>
                <p className="inline-flex rounded-full border border-[#002060]/12 bg-[#fdf6ec]/70 px-3.5 py-1.5 text-xs font-bold text-[#002060]">
                  {t.contactBadge}
                </p>
                <h2 className="mt-4 text-3xl font-bold tracking-tight text-[#002060]">
                  {t.contactTitle}
                </h2>
                <p className="mt-4 max-w-xl text-base leading-7 text-slate-600">
                  {t.contactText}
                </p>
                <p className="mt-4 text-sm text-slate-500">{t.contactNote}</p>
              </div>

              <div className="grid gap-4 sm:grid-cols-3 lg:grid-cols-1">
                <div className="flex items-center gap-4 rounded-2xl border border-[#002060]/20 bg-[#faf7f2] px-5 py-4">
                  <span className="grid size-11 shrink-0 place-items-center rounded-xl bg-[#fdf6ec] text-[#16724b]">
                    <MapPin size={20} aria-hidden="true" />
                  </span>
                  <div>
                    <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">
                      {t.contactLocationLabel}
                    </p>
                    <p className="mt-0.5 text-sm font-bold text-[#002060]">
                      {t.contactLocationValue}
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-4 rounded-2xl border border-[#002060]/20 bg-[#faf7f2] px-5 py-4">
                  <span className="grid size-11 shrink-0 place-items-center rounded-xl bg-[#fdf6ec] text-[#16724b]">
                    <Phone size={20} aria-hidden="true" />
                  </span>
                  <div>
                    <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">
                      {t.contactFacilityLabel}
                    </p>
                    <p className="mt-0.5 text-sm font-bold text-[#002060]">
                      {t.contactFacilityValue}
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-4 rounded-2xl border border-[#002060]/20 bg-[#faf7f2] px-5 py-4">
                  <span className="grid size-11 shrink-0 place-items-center rounded-xl bg-[#d59619]/20 text-[#94620e]">
                    <Mail size={20} aria-hidden="true" />
                  </span>
                  <div>
                    <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">
                      {t.contactOfficeLabel}
                    </p>
                    <p className="mt-0.5 text-sm font-bold text-[#002060]">
                      {t.contactOfficeValue}
                    </p>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>
      </main>

      {/* Footer */}
      <footer className="border-t border-[#002060]/20 bg-white">
        <div className="mx-auto flex max-w-7xl flex-col gap-2 px-4 py-8 text-sm text-slate-600 sm:px-6 lg:px-8">
          <div className="flex items-center gap-2.5 text-[#002060]">
            <BrandLogo size={36} alt={t.brand} className="rounded-full" />
            <span className="font-bold">
              © 2026 {t.brand}. {t.footer}
            </span>
          </div>
          <p className="max-w-3xl text-xs leading-5 text-slate-500">
            {t.privacyNotice}
          </p>
        </div>
      </footer>
    </div>
  );
}
