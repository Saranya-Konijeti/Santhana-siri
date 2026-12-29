"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { LanguageSwitch } from "@/components/LanguageSwitch";
import { BrandLogo } from "@/components/BrandLogo";
import { Skeleton } from "@/components/ui";
import { apiRequest, logout, silentRefresh } from "@/lib/api-client";
import { useLanguage } from "@/components/LanguageProvider";
import { useRouter } from "next/navigation";
import { AnalyticsDashboard } from "@/components/analytics/AnalyticsDashboard";
import { DoctorPatientSearch } from "@/components/DoctorPatientSearch";

type Principal = {
  role: "ADMIN" | "DOCTOR" | "COUNSELLOR" | "COUPLE";
  username: string;
};

export default function AppShellPage() {
  const router = useRouter();
  const { language } = useLanguage();
  const [principal, setPrincipal] = useState<Principal | null>(null);
  const [loading, setLoading] = useState(true);
  const [menuOpen, setMenuOpen] = useState(false);

  useEffect(() => {
    void (async () => {
      try {
        const result = await apiRequest<Principal>("/auth/me");
        if (result.role === "COUPLE") {
          router.replace("/app/patient");
          return;
        }
        setPrincipal(result);
      } catch {
        if (await silentRefresh()) {
          try {
            setPrincipal(await apiRequest<Principal>("/auth/me"));
          } catch {
            router.replace("/login");
          }
        } else {
          router.replace("/login");
        }
      } finally {
        setLoading(false);
      }
    })();
  }, [router]);

  const roleLabel = {
    ADMIN: language === "en" ? "Administrator" : "పరిపాలకుడు",
    DOCTOR: language === "en" ? "Doctor" : "వైద్యుడు",
    COUNSELLOR: language === "en" ? "Counsellor" : "కౌన్సెలర్",
    COUPLE: language === "en" ? "Couple" : "దంపతులు",
  };

  const navigation = principal?.role === "ADMIN"
    ? [
        { label: language === "en" ? "Overview" : "సారాంశం", href: "/app" },
        { label: language === "en" ? "Staff" : "సిబ్బంది", href: "/app/staff" },
        { label: language === "en" ? "Counsellors & teams" : "కౌన్సెలర్లు & బృందాలు", href: "/app/counsellors" },
        { label: language === "en" ? "PHCs & villages" : "పీహెచ్‌సీలు & గ్రామాలు", href: "/app/locations" },
      ]
    : principal?.role === "DOCTOR"
      ? [
          { label: language === "en" ? "Overview" : "సారాంశం", href: "/app" },
          { label: language === "en" ? "Counsellors & teams" : "కౌన్సెలర్లు & బృందాలు", href: "/app/counsellors" },
          { label: language === "en" ? "Case review" : "కేసు సమీక్ష", href: "/app/case-review" },
        ]
      : principal?.role === "COUNSELLOR"
        ? [
            { label: language === "en" ? "Overview" : "సారాంశం", href: "/app" },
            { label: language === "en" ? "Register couple" : "దంపతుల నమోదు", href: "/app/registration" },
            { label: language === "en" ? "My couples" : "నా దంపతులు", href: "/app/my-couples" },
          ]
        : [];

  return (
    <div className="brand-page-background min-h-screen">
      <aside className="fixed inset-y-0 left-0 hidden w-64 border-r border-[#00184a] bg-[#002060] p-5 text-white lg:block">
        <Link href="/" className="flex items-center gap-3 font-bold">
          <span className="grid size-10 shrink-0 place-items-center overflow-hidden rounded-full bg-white p-0.5 shadow-sm">
            <BrandLogo size={36} alt="Santhana Siri" priority />
          </span>
          Santhana Siri
        </Link>
        <nav className="mt-10 space-y-1" aria-label="Application navigation">
          {navigation.map((item) => <Link href={item.href} key={item.href} aria-current={item.href === "/app" ? "page" : undefined} className={`flex min-h-11 w-full items-center rounded-lg px-3 text-left text-sm ${item.href === "/app" ? "bg-white/12 text-white" : "text-white/75 hover:bg-white/10"}`}>{item.label}</Link>)}
        </nav>
      </aside>
      <div className="lg:pl-64">
        <header className="sticky top-0 z-30 flex min-h-16 items-center justify-between border-b border-[#002060]/20 bg-white px-4 sm:px-6">
          <div className="flex items-center gap-3">
            <span className="grid size-9 shrink-0 place-items-center rounded-full bg-white lg:hidden">
              <BrandLogo size={36} alt="Santhana Siri" />
            </span>
            <div><p className="text-xs text-slate-500">Santhana Siri</p><p className="font-semibold text-[#002060]">{language === "en" ? "Overview" : "సారాంశం"}</p></div>
          </div>
          <div className="flex items-center gap-2">
            <LanguageSwitch />
            <button type="button" onClick={() => setMenuOpen((value) => !value)} className="flex min-h-11 items-center gap-2 rounded-lg border border-[#002060]/20 px-3" aria-expanded={menuOpen}><span className="hidden text-sm sm:inline">{principal?.username ?? "Profile"}</span></button>
          </div>
        </header>
        {principal && <nav aria-label={language === "en" ? "Application navigation" : "అప్లికేషన్ నావిగేషన్"} className="flex gap-2 overflow-x-auto border-b border-[#002060]/20 bg-white px-4 py-2 lg:hidden">
          {navigation.map((item) => <Link key={item.href} href={item.href} aria-current={item.href === "/app" ? "page" : undefined} className={`flex min-h-11 shrink-0 items-center rounded-lg px-3 text-sm ${item.href === "/app" ? "bg-[#002060] text-white" : "text-slate-700 hover:bg-slate-100"}`}>{item.label}</Link>)}
        </nav>}
        {menuOpen && <div role="menu" className="absolute right-4 top-16 z-40 w-56 rounded-xl border border-[#002060]/20 bg-white p-2 shadow-lg"><p className="px-3 py-2 text-xs text-slate-500">{principal ? roleLabel[principal.role] : ""}</p><button type="button" role="menuitem" className="min-h-11 w-full rounded-lg px-3 text-left text-sm hover:bg-slate-50" onClick={() => { void logout().finally(() => router.replace("/")); }}>{language === "en" ? "Sign out" : "సైన్ అవుట్"}</button></div>}
        <main className="mx-auto max-w-6xl p-4 sm:p-6">
          {loading ? <div className="grid gap-4 md:grid-cols-3"><Skeleton /><Skeleton /><Skeleton /></div> : (
            <>
              <nav aria-label={language === "en" ? "Breadcrumb" : "మార్గ సూచిక"} className="text-sm text-slate-500"><span>{language === "en" ? "Programme" : "కార్యక్రమం"}</span><span className="mx-2">/</span><span className="text-[#002060]">{language === "en" ? "Overview" : "సారాంశం"}</span></nav>
              <h1 className="mt-4 text-3xl font-bold text-[#002060]">
                {principal ? language === "en" ? `${roleLabel[principal.role]} workspace` : `${roleLabel[principal.role]} కార్యస్థలం` : language === "en" ? "Workspace" : "కార్యస్థலம்"}
              </h1>
              {principal && principal.role !== "COUPLE" ? (
                <>
                  {principal.role === "DOCTOR" && <div className="mt-5"><DoctorPatientSearch /></div>}
                  <AnalyticsDashboard role={principal.role} />
                </>
              ) : null}
            </>
          )}
        </main>
      </div>
    </div>
  );
}
