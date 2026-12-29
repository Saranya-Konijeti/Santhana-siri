"use client";

import { FormEvent, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import {
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  Building2,
  ChevronDown,
  Eye,
  EyeOff,
  HeartHandshake,
  HelpCircle,
  Loader2,
  Lock,
  ShieldCheck,
  User,
} from "lucide-react";
import { LanguageSwitch } from "@/components/LanguageSwitch";
import { BrandLogo } from "@/components/BrandLogo";
import { useLanguage } from "@/components/LanguageProvider";
import { Button } from "@/components/ui";
import { login } from "@/lib/api-client";

type LoginResponse = {
  forcePasswordChange?: boolean;
};

type FieldErrors = {
  username?: string;
  password?: string;
};

type LoginCopy = {
  brand: string;
  brandTagline: string;
  eyebrow: string;
  heroTitle: string;
  heroSubtitle: string;
  showcaseLabel: string;
  showcaseSublabel: string;
  floatTopTitle: string;
  floatTopText: string;
  floatBottomTitle: string;
  floatBottomText: string;
  trustItems: readonly string[];
  back: string;
  formBadge: string;
  title: string;
  subtitle: string;
  username: string;
  usernamePlaceholder: string;
  password: string;
  passwordPlaceholder: string;
  showPassword: string;
  hidePassword: string;
  submit: string;
  submitting: string;
  usernameRequired: string;
  passwordRequired: string;
  invalidCredentials: string;
  accountLocked: string;
  accountDeactivated: string;
  networkError: string;
  genericError: string;
  helpToggle: string;
  helpTitle: string;
  helpBody: string;
  securityTitle: string;
  securityText: string;
  footerNote: string;
};

const copyByLanguage: Record<"en" | "te", LoginCopy> = {
  en: {
    brand: "Santhana Siri",
    brandTagline: "Digital Counselling & Couple Care",
    eyebrow: "West Godavari district programme",
    heroTitle: "Private, respectful care for every step.",
    heroSubtitle:
      "One calm, secure workspace connecting district administrators, doctors, counsellors, and enrolled couples.",
    showcaseLabel: "Protected Programme Portal",
    showcaseSublabel: "Role-scoped access for authorised care teams and couples",
    floatTopTitle: "Role-Based Access",
    floatTopText: "Scoped clinical & couple views",
    floatBottomTitle: "Protected Session",
    floatBottomText: "Encrypted cookies & audit trail",
    trustItems: [
      "Both-partner care",
      "PHC-to-specialist flow",
      "Restricted access",
    ],
    back: "Back to programme",
    formBadge: "Programme Sign-In",
    title: "Welcome Back",
    subtitle:
      "Enter your programme username and password to continue to your workspace.",
    username: "Username",
    usernamePlaceholder: "Enter your username",
    password: "Password",
    passwordPlaceholder: "Enter your password",
    showPassword: "Show password",
    hidePassword: "Hide password",
    submit: "Sign in",
    submitting: "Signing in…",
    usernameRequired: "Please enter your username.",
    passwordRequired: "Please enter your password.",
    invalidCredentials: "The username or password is incorrect. Please try again.",
    accountLocked:
      "This account is temporarily locked after multiple failed attempts. Please try again later or contact your programme administrator.",
    accountDeactivated:
      "This account has been deactivated. Please contact your programme administrator.",
    networkError:
      "Unable to reach the server. Please check your connection and try again.",
    genericError: "Unable to sign in right now. Please try again.",
    helpToggle: "Forgot password or need an account?",
    helpTitle: "Assisted access & password resets",
    helpBody:
      "Self-registration is not enabled for this programme. Staff accounts are issued by administrators and couple accounts are issued by assigned counsellors. If you forgot your password, contact your programme administrator for an assisted reset.",
    securityTitle: "Your privacy is protected",
    securityText:
      "Sign-in uses encrypted httpOnly sessions and strict role-based permissions. Never share your password with anyone.",
    footerNote: "© 2026 Santhana Siri · West Godavari district programme",
  },
  te: {
    brand: "సంతాన లక్ష్మి",
    brandTagline: "డిజిటల్ కౌన్సెలింగ్ & దంపతుల సంరక్షణ",
    eyebrow: "పశ్చిమ గోదావరి జిల్లా కార్యక్రమం",
    heroTitle: "ప్రతి అడుగులో గోప్యమైన, గౌరవమైన సంరక్షణ.",
    heroSubtitle:
      "జిల్లా పరిపాలకులు, వైద్యులు, కౌన్సెలర్లు మరియు నమోదైన దంపతులను ఒకే సురక్షిత కార్యస్థలంలో కలిపే వేదిక.",
    showcaseLabel: "సురక్షిత కార్యక్రమ పోర్టల్",
    showcaseSublabel: "అధీకృత సంరక్షణ బృందాలు మరియు దంపతుల కోసం పాత్ర ఆధారిత ప్రాప్యత",
    floatTopTitle: "పాత్ర ఆధారిత ప్రాప్యత",
    floatTopText: "నియంత్రిత వైద్య & దంపతుల వీక్షణలు",
    floatBottomTitle: "సురక్షిత సెషన్",
    floatBottomText: "ఎన్క్రిప్ట్ చేసిన కుకీలు & ఆడిట్ నమోదు",
    trustItems: [
      "ఇద్దరు భాగస్వాముల సంరక్షణ",
      "PHC నుండి నిపుణుల వరకు",
      "పరిమిత ప్రాప్యత",
    ],
    back: "కార్యక్రమం పేజీకి వెళ్ళండి",
    formBadge: "కార్యక్రమ లాగిన్",
    title: "తిరిగి స్వాగతం",
    subtitle:
      "మీ కార్యస్థలానికి కొనసాగడానికి మీ కార్యక్రమ వినియోగదారు పేరు మరియు పాస్వర్డ్‌ను నమోదు చేయండి.",
    username: "వినియోగదారు పేరు",
    usernamePlaceholder: "మీ వినియోగదారు పేరు నమోదు చేయండి",
    password: "పాస్వర్డ్",
    passwordPlaceholder: "మీ పాస్వర్డ్ నమోదు చేయండి",
    showPassword: "పాస్వర్డ్ చూపించు",
    hidePassword: "పాస్వర్డ్ దాచు",
    submit: "లాగిన్",
    submitting: "సైన్ ఇన్ అవుతోంది…",
    usernameRequired: "దయచేసి మీ వినియోగదారు పేరు నమోదు చేయండి.",
    passwordRequired: "దయచేసి మీ పాస్వర్డ్ నమోదు చేయండి.",
    invalidCredentials: "వినియోగదారు పేరు లేదా పాస్వర్డ్ తప్పుగా ఉంది. దయచేసి మళ్ళీ ప్రయత్నించండి.",
    accountLocked:
      "పలు విఫల ప్రయత్నాల తర్వాత ఈ ఖాతా తాత్కాలికంగా లాక్ చేయబడింది. దయచేసి కొంత సమయం తర్వాత ప్రయత్నించండి లేదా పరిపాలకుడిని సంప్రదించండి.",
    accountDeactivated:
      "ఈ ఖాతా నిలిపివేయబడింది. దయచేసి మీ కార్యక్రమ పరిపాలకుడిని సంప్రదించండి.",
    networkError:
      "సర్వర్‌ను చేరుకోవడం సాధ్యం కాలేదు. దయచేసి మీ కనెక్షన్ తనిఖీ చేసి మళ్ళీ ప్రయత్నించండి.",
    genericError: "ప్రస్తుతం సైన్ ఇన్ చేయడం సాధ్యం కాలేదు. దయచేసి మళ్ళీ ప్రయత్నించండి.",
    helpToggle: "పాస్వర్డ్ మర్చిపోయారా లేదా ఖాతా అవసరమా?",
    helpTitle: "సహాయక ప్రాప్యత & పాస్వర్డ్ రీసెట్",
    helpBody:
      "ఈ కార్యక్రమానికి స్వీయ నమోదు అందుబాటులో లేదు. సిబ్బంది ఖాతాలను పరిపాలకులు మరియు దంపతుల ఖాతాలను కౌన్సెలర్లు జారీ చేస్తారు. పాస్వర్డ్ మర్చిపోతే సహాయక రీసెట్ కోసం మీ కార్యక్రమ పరిపాలకుడిని సంప్రదించండి.",
    securityTitle: "మీ గోప్యత సురక్షితంగా ఉంది",
    securityText:
      "లాగిన్ ఎన్క్రిప్ట్ చేసిన httpOnly సెషన్లు మరియు పాత్ర ఆధారిత అనుమతులను ఉపయోగిస్తుంది. మీ పాస్వర్డ్‌ను ఎవరితోనూ పంచుకోవద్దు.",
    footerNote: "© 2026 సంతాన లక్ష్మి · పశ్చిమ గోదావరి జిల్లా కార్యక్రమం",
  },
};

function resolveErrorMessage(caught: unknown, copy: LoginCopy): string {
  if (!(caught instanceof Error) || !caught.message) {
    return copy.genericError;
  }
  const normalized = caught.message.toLowerCase();
  if (normalized.includes("invalid credentials")) {
    return copy.invalidCredentials;
  }
  if (normalized.includes("temporarily locked")) {
    return copy.accountLocked;
  }
  if (normalized.includes("deactivated")) {
    return copy.accountDeactivated;
  }
  if (normalized.includes("failed to fetch") || normalized.includes("networkerror")) {
    return copy.networkError;
  }
  if (normalized === "login failed") {
    return copy.invalidCredentials;
  }
  // Surface unexpected server messages when they are readable strings.
  return caught.message;
}

function BrandShowcasePanel({ copy }: { copy: LoginCopy }) {
  const trustIcons = [HeartHandshake, Building2, ShieldCheck] as const;

  return (
    <section
      aria-label={copy.brand}
      className="relative hidden min-h-screen flex-col justify-between overflow-hidden bg-[#002060] p-10 text-white lg:flex xl:p-14"
    >
      {/* Subtle atmospheric washes in the official logo palette */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -right-24 -top-24 size-96 rounded-full bg-[#d59619]/18 blur-3xl"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -bottom-32 -left-24 size-[28rem] rounded-full bg-[#900040]/30 blur-3xl"
      />

      {/* Brand Identity */}
      <div className="relative z-10 flex items-center gap-3.5">
        <span className="grid size-13 shrink-0 place-items-center overflow-hidden rounded-full bg-white p-0.5 shadow-[0_8px_24px_rgba(0,0,0,0.18)]">
          <BrandLogo size={48} alt={copy.brand} priority />
        </span>
        <div>
          <p className="text-lg font-bold tracking-tight text-white">{copy.brand}</p>
          <p className="text-xs font-medium text-white/75">{copy.brandTagline}</p>
        </div>
      </div>

      {/* Editorial message + layered showcase card */}
      <div className="relative z-10 my-10 flex flex-col gap-10">
        <div className="max-w-lg">
          <p className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/10 px-4 py-1.5 text-xs font-semibold tracking-wide text-[#fdf6ec] backdrop-blur-sm">
            <span className="size-2 rounded-full bg-[#d59619]" aria-hidden="true" />
            {copy.eyebrow}
          </p>
          <h2 className="mt-5 text-4xl font-bold leading-[1.15] tracking-tight text-white xl:text-[2.85rem]">
            {copy.heroTitle}
          </h2>
          <p className="mt-4 max-w-md text-[15px] leading-7 text-white/75">
            {copy.heroSubtitle}
          </p>
        </div>

        {/* Layered visual card inspired by concentric emblem + floating callout polish */}
        <div className="relative mx-auto w-full max-w-md px-3 py-7">
          <div className="relative flex min-h-[300px] flex-col items-center justify-center overflow-hidden rounded-[28px] border border-white/15 bg-white/[0.07] px-8 pb-14 pt-12 text-center shadow-[0_24px_60px_rgba(13,45,112,0.32)] backdrop-blur-sm">
            {/* Subtle concentric rings */}
            <span
              aria-hidden="true"
              className="pointer-events-none absolute size-44 rounded-full border border-white/12"
            />
            <span
              aria-hidden="true"
              className="pointer-events-none absolute size-64 rounded-full border border-white/10"
            />
            <span
              aria-hidden="true"
              className="pointer-events-none absolute size-80 rounded-full border border-white/[0.06]"
            />

            {/* Centered Official Logo */}
            <div className="relative z-10 flex flex-col items-center">
              <div className="grid size-48 place-items-center overflow-hidden rounded-full border-2 border-[#d59619]/40 bg-white p-2 shadow-[0_18px_40px_rgba(13,45,112,0.32)]">
                <BrandLogo size={184} alt={copy.brand} priority />
              </div>
              <p className="mt-4 text-base font-bold tracking-tight text-white">
                {copy.showcaseLabel}
              </p>
              <p className="mt-1 max-w-[230px] text-xs leading-5 text-white/75">
                {copy.showcaseSublabel}
              </p>
            </div>
          </div>

          {/* Floating callout: Top-left */}
          <div className="absolute -left-2 top-0 flex items-center gap-3 rounded-2xl border border-[#002060]/20 bg-white px-4 py-3 text-[#002060] shadow-[0_14px_34px_rgba(13,45,112,0.22)]">
            <span className="grid size-9 shrink-0 place-items-center rounded-xl bg-[#fdf2f6] text-[#900040]">
              <ShieldCheck size={18} aria-hidden="true" />
            </span>
            <div>
              <p className="text-xs font-bold leading-tight text-[#002060]">
                {copy.floatTopTitle}
              </p>
              <p className="mt-0.5 text-[11px] leading-tight text-slate-500">
                {copy.floatTopText}
              </p>
            </div>
          </div>

          {/* Floating callout: Bottom-right */}
          <div className="absolute -bottom-2 -right-2 flex items-center gap-3 rounded-2xl border border-[#002060]/20 bg-white px-4 py-3 text-[#002060] shadow-[0_14px_34px_rgba(13,45,112,0.22)]">
            <span className="grid size-9 shrink-0 place-items-center rounded-xl bg-[#d59619]/20 text-[#94620e]">
              <Lock size={17} aria-hidden="true" />
            </span>
            <div>
              <p className="text-xs font-bold leading-tight text-[#002060]">
                {copy.floatBottomTitle}
              </p>
              <p className="mt-0.5 text-[11px] leading-tight text-slate-500">
                {copy.floatBottomText}
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* Bottom programme assurance strip */}
      <ul className="relative z-10 flex flex-wrap items-center gap-x-6 gap-y-2 border-t border-white/12 pt-5 text-xs font-medium text-white/75">
        {copy.trustItems.map((item, index) => {
          const Icon = trustIcons[index];
          return (
            <li key={item} className="inline-flex items-center gap-2">
              <Icon size={15} className="text-[#d59619]" aria-hidden="true" />
              <span>{item}</span>
            </li>
          );
        })}
      </ul>
    </section>
  );
}

export default function LoginPage() {
  const router = useRouter();
  const { language } = useLanguage();
  const copy = copyByLanguage[language];

  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [fieldErrors, setFieldErrors] = useState<FieldErrors>({});
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [helpOpen, setHelpOpen] = useState(false);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");

    const trimmedUsername = username.trim();
    const nextFieldErrors: FieldErrors = {};
    if (!trimmedUsername) {
      nextFieldErrors.username = copy.usernameRequired;
    }
    if (!password) {
      nextFieldErrors.password = copy.passwordRequired;
    }
    setFieldErrors(nextFieldErrors);
    if (nextFieldErrors.username || nextFieldErrors.password) {
      return;
    }

    setLoading(true);
    try {
      const response = (await login(trimmedUsername, password)) as LoginResponse;
      window.sessionStorage.setItem(
        "forcePasswordChange",
        response.forcePasswordChange ? "true" : "false",
      );
      router.replace(response.forcePasswordChange ? "/change-password" : "/app");
    } catch (caught) {
      setError(resolveErrorMessage(caught, copy));
    } finally {
      setLoading(false);
    }
  }

  return (
    <main className="brand-page-background grid min-h-screen lg:grid-cols-[1.06fr_0.94fr]">
      <BrandShowcasePanel copy={copy} />

      <section className="relative flex min-h-screen flex-col justify-between overflow-hidden px-5 py-6 sm:px-8 sm:py-8 lg:px-12">
        {/* Soft background tint preserving the existing palette */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -right-24 -top-24 size-80 rounded-full bg-[#fdf6ec] blur-3xl"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -bottom-24 left-0 size-72 rounded-full bg-[#002060]/[0.06] blur-3xl"
        />

        {/* Top utility bar */}
        <div className="relative z-10 mx-auto flex w-full max-w-[460px] items-center justify-between gap-3">
          <Link
            href="/"
            className="inline-flex min-h-11 items-center gap-2 rounded-lg px-2 text-sm font-semibold text-[#002060] transition hover:bg-[#002060]/[0.06] hover:text-[#00184a] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#002060]"
          >
            <ArrowLeft size={18} aria-hidden="true" />
            <span>{copy.back}</span>
          </Link>
          <LanguageSwitch />
        </div>

        {/* Main login container */}
        <div className="relative z-10 mx-auto my-8 w-full max-w-[460px]">
          {/* Compact brand identity on tablet & mobile */}
          <div className="mb-6 flex items-center gap-3 lg:hidden">
            <BrandLogo size={48} alt={copy.brand} priority className="rounded-full" />
            <div>
              <p className="text-base font-bold leading-tight text-[#002060]">
                {copy.brand}
              </p>
              <p className="text-xs font-medium text-slate-600">{copy.eyebrow}</p>
            </div>
          </div>

          <div className="rounded-[28px] border border-[#002060]/20 bg-white p-7 shadow-[0_22px_55px_rgba(0,32,96,0.08)] sm:p-10">
            <div className="inline-flex items-center gap-2 rounded-full border border-[#002060]/15 bg-[#fdf6ec]/70 px-3.5 py-1.5 text-xs font-bold text-[#002060]">
                <HeartHandshake size={14} className="text-[#900040]" aria-hidden="true" />
              <span>{copy.formBadge}</span>
            </div>

            <h1 className="mt-4 text-3xl font-bold tracking-tight text-[#002060]">
              {copy.title}
            </h1>
            <span
              aria-hidden="true"
              className="mt-2 block h-1 w-20 rounded-full bg-gradient-to-r from-[#900040] via-[#d59619] to-[#002060]"
            />
            <p className="mt-2 text-sm leading-6 text-slate-600">
              {copy.subtitle}
            </p>

            <form className="mt-7 space-y-5" onSubmit={submit} noValidate>
              {/* Username field */}
              <div>
                <label
                  htmlFor="username"
                  className="mb-2 block text-sm font-semibold text-[#1e293b]"
                >
                  {copy.username}
                </label>
                <div className="relative">
                  <span
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-y-0 left-0 flex items-center pl-3.5 text-slate-400"
                  >
                    <User size={18} />
                  </span>
                  <input
                    id="username"
                    name="username"
                    autoComplete="username"
                    placeholder={copy.usernamePlaceholder}
                    value={username}
                    onChange={(event) => {
                      setUsername(event.target.value);
                      if (fieldErrors.username) {
                        setFieldErrors((prev) => ({ ...prev, username: undefined }));
                      }
                    }}
                    aria-invalid={fieldErrors.username ? "true" : undefined}
                    aria-describedby={fieldErrors.username ? "username-error" : undefined}
                    className={`min-h-12 w-full rounded-xl border bg-white pl-10 pr-3.5 text-[15px] text-[#1e293b] placeholder:text-slate-400 transition focus:outline-none focus:ring-2 ${
                      fieldErrors.username
                        ? "border-red-400 focus:border-red-500 focus:ring-red-200"
                        : "border-[#002060]/30 hover:border-[#002060]/50 focus:border-[#002060] focus:ring-[#002060]/15"
                    }`}
                    required
                  />
                </div>
                {fieldErrors.username && (
                  <p
                    id="username-error"
                    role="alert"
                    className="mt-1.5 flex items-center gap-1.5 text-xs font-medium text-red-700"
                  >
                    <AlertCircle size={14} aria-hidden="true" />
                    <span>{fieldErrors.username}</span>
                  </p>
                )}
              </div>

              {/* Password field with visibility toggle */}
              <div>
                <label
                  htmlFor="password"
                  className="mb-2 block text-sm font-semibold text-[#1e293b]"
                >
                  {copy.password}
                </label>
                <div className="relative">
                  <span
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-y-0 left-0 flex items-center pl-3.5 text-slate-400"
                  >
                    <Lock size={18} />
                  </span>
                  <input
                    id="password"
                    name="password"
                    type={showPassword ? "text" : "password"}
                    autoComplete="current-password"
                    placeholder={copy.passwordPlaceholder}
                    value={password}
                    onChange={(event) => {
                      setPassword(event.target.value);
                      if (fieldErrors.password) {
                        setFieldErrors((prev) => ({ ...prev, password: undefined }));
                      }
                    }}
                    aria-invalid={fieldErrors.password ? "true" : undefined}
                    aria-describedby={fieldErrors.password ? "password-error" : undefined}
                    className={`min-h-12 w-full rounded-xl border bg-white pl-10 pr-12 text-[15px] text-[#1e293b] placeholder:text-slate-400 transition focus:outline-none focus:ring-2 ${
                      fieldErrors.password
                        ? "border-red-400 focus:border-red-500 focus:ring-red-200"
                        : "border-[#002060]/30 hover:border-[#002060]/50 focus:border-[#002060] focus:ring-[#002060]/15"
                    }`}
                    required
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((visible) => !visible)}
                    aria-label={showPassword ? copy.hidePassword : copy.showPassword}
                    aria-pressed={showPassword}
                    title={showPassword ? copy.hidePassword : copy.showPassword}
                    className="absolute inset-y-1 right-1 inline-flex w-10 items-center justify-center rounded-lg text-slate-500 transition hover:bg-[#002060]/[0.06] hover:text-[#002060] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-0 focus-visible:outline-[#002060]"
                  >
                    {showPassword ? (
                      <EyeOff size={18} aria-hidden="true" />
                    ) : (
                      <Eye size={18} aria-hidden="true" />
                    )}
                  </button>
                </div>
                {fieldErrors.password && (
                  <p
                    id="password-error"
                    role="alert"
                    className="mt-1.5 flex items-center gap-1.5 text-xs font-medium text-red-700"
                  >
                    <AlertCircle size={14} aria-hidden="true" />
                    <span>{fieldErrors.password}</span>
                  </p>
                )}
              </div>

              {/* Server error alert */}
              {error && (
                <div
                  role="alert"
                  aria-live="polite"
                  className="flex items-start gap-2.5 rounded-xl border border-red-200 bg-red-50 px-3.5 py-3 text-sm leading-5 text-red-800"
                >
                  <AlertCircle
                    size={18}
                    className="mt-0.5 shrink-0 text-red-600"
                    aria-hidden="true"
                  />
                  <span>{error}</span>
                </div>
              )}

              {/* Submit button */}
              <Button
                type="submit"
                disabled={loading}
                className="min-h-12 w-full gap-2 rounded-xl bg-[#002060] text-[15px] font-semibold text-white shadow-[0_10px_24px_rgba(0,32,96,0.24)] transition hover:bg-[#00184a] hover:shadow-[0_12px_28px_rgba(0,32,96,0.3)] focus-visible:outline-[#002060] active:scale-[0.99]"
              >
                {loading ? (
                  <>
                    <Loader2 size={18} className="animate-spin" aria-hidden="true" />
                    <span>{copy.submitting}</span>
                  </>
                ) : (
                  <>
                    <span>{copy.submit}</span>
                    <ArrowRight size={18} aria-hidden="true" />
                  </>
                )}
              </Button>
            </form>

            {/* Honest assisted-reset & account issuance guidance */}
            <div className="mt-6 border-t border-slate-100 pt-5">
              <button
                type="button"
                onClick={() => setHelpOpen((open) => !open)}
                aria-expanded={helpOpen}
                aria-controls="signin-help-panel"
                className="flex w-full items-center justify-between rounded-lg px-1 py-1 text-left text-xs font-semibold text-[#002060] transition hover:bg-[#002060]/[0.04] hover:text-[#00184a] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#002060]"
              >
                <span className="inline-flex items-center gap-2">
                  <HelpCircle size={15} aria-hidden="true" />
                  <span>{copy.helpToggle}</span>
                </span>
                <ChevronDown
                  size={15}
                  aria-hidden="true"
                  className={`transition-transform duration-200 ${helpOpen ? "rotate-180" : ""}`}
                />
              </button>
              {helpOpen && (
                <div
                  id="signin-help-panel"
                  className="mt-3 rounded-xl border border-[#002060]/20 bg-[#faf7f2] px-4 py-3 text-xs leading-5 text-slate-600"
                >
                  <p className="font-semibold text-[#002060]">{copy.helpTitle}</p>
                  <p className="mt-1">{copy.helpBody}</p>
                </div>
              )}
            </div>

            {/* Subtle privacy/security reassurance */}
            <div className="mt-5 flex items-start gap-3 rounded-2xl border border-[#002060]/10 bg-[#fff1cf]/55 px-4 py-3.5">
              <span className="mt-0.5 grid size-7 shrink-0 place-items-center rounded-lg bg-white text-[#16724b] shadow-sm">
                <ShieldCheck size={16} aria-hidden="true" />
              </span>
              <div className="text-xs leading-5 text-[#1e293b]">
                <p className="font-semibold text-[#002060]">{copy.securityTitle}</p>
                <p className="mt-0.5 text-slate-600">{copy.securityText}</p>
              </div>
            </div>
          </div>
        </div>

        {/* Footer note */}
        <p className="relative z-10 mx-auto w-full max-w-[460px] text-center text-xs text-slate-500">
          {copy.footerNote}
        </p>
      </section>
    </main>
  );
}
