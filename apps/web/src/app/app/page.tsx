"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { LanguageSwitch } from "@/components/LanguageSwitch";
import { EmptyState, Skeleton } from "@/components/ui";
import { apiRequest, logout, silentRefresh } from "@/lib/api-client";
import { useLanguage } from "@/components/LanguageProvider";
import { useRouter } from "next/navigation";
import { AnalyticsDashboard } from "@/components/analytics/AnalyticsDashboard";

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
        { label: language === "en" ? "PHCs & villages" : "పీహెచ్‌సీలు & గ్రామాలు", href: "/app/locations" },
      ]
    : principal?.role === "DOCTOR"
      ? [
          { label: language === "en" ? "Overview" : "సారాంశం", href: "/app" },
          { label: language === "en" ? "Counsellors & teams" : "కౌన్సెలర్లు & బృందాలు", href: "/app/counsellors" },
        ]
      : principal?.role === "COUNSELLOR"
        ? [
            { label: language === "en" ? "Overview" : "సారాంశం", href: "/app" },
            { label: language === "en" ? "Register couple" : "దంపతుల నమోదు", href: "/app/registration" },
            { label: language === "en" ? "My couples" : "నా దంపతులు", href: "/app/my-couples" },
          ]
        : [
            { label: language === "en" ? "Overview" : "సారాంశం", href: "/app" },
            { label: language === "en" ? "Patient portal" : "రోగి పోర్టల్", href: "/app/patient" },
          ];

  return (
    <div className="min-h-screen bg-[#f7fafc]">
      <aside className="fixed inset-y-0 left-0 hidden w-64 border-r border-slate-200 bg-[#183b56] p-5 text-white lg:block">
        <Link href="/" className="flex items-center gap-3 font-bold"><span className="grid size-9 place-items-center rounded-full bg-white/10">SL</span>Santhana Lakshmi</Link>
        <nav className="mt-10 space-y-1" aria-label="Application navigation">
          {navigation.map((item) => <Link href={item.href} key={item.href} aria-current={item.href === "/app" ? "page" : undefined} className={`flex min-h-11 w-full items-center rounded-lg px-3 text-left text-sm ${item.href === "/app" ? "bg-white/12 text-white" : "text-white/75 hover:bg-white/10"}`}>{item.label}</Link>)}
        </nav>
      </aside>
      <div className="lg:pl-64">
        <header className="sticky top-0 z-30 flex min-h-16 items-center justify-between border-b border-slate-200 bg-white px-4 sm:px-6">
          <div className="flex items-center gap-3"><div><p className="text-xs text-slate-500">Santhana Lakshmi</p><p className="font-semibold text-[#183b56]">{language === "en" ? "Overview" : "సారాంశం"}</p></div></div>
          <div className="flex items-center gap-2">
            <LanguageSwitch />
            <button type="button" onClick={() => setMenuOpen((value) => !value)} className="flex min-h-11 items-center gap-2 rounded-lg border border-slate-200 px-3" aria-expanded={menuOpen}><span className="hidden text-sm sm:inline">{principal?.username ?? "Profile"}</span></button>
          </div>
        </header>
        {menuOpen && <div role="menu" className="absolute right-4 top-16 z-40 w-56 rounded-xl border border-slate-200 bg-white p-2 shadow-lg"><p className="px-3 py-2 text-xs text-slate-500">{principal ? roleLabel[principal.role] : ""}</p><button type="button" role="menuitem" className="min-h-11 w-full rounded-lg px-3 text-left text-sm hover:bg-slate-50" onClick={() => { void logout().finally(() => router.replace("/")); }}>{language === "en" ? "Sign out" : "సైన్ అవుట్"}</button></div>}
        <main className="mx-auto max-w-6xl p-4 sm:p-6">
          {loading ? <div className="grid gap-4 md:grid-cols-3"><Skeleton /><Skeleton /><Skeleton /></div> : (
            <>
              <nav aria-label={language === "en" ? "Breadcrumb" : "మార్గ సూచిక"} className="text-sm text-slate-500"><span>{language === "en" ? "Programme" : "కార్యక్రమం"}</span><span className="mx-2">/</span><span className="text-[#183b56]">{language === "en" ? "Overview" : "సారాంశం"}</span></nav>
              <h1 className="mt-4 text-3xl font-bold text-[#183b56]">{principal ? language === "en" ? `${roleLabel[principal.role]} workspace` : `${roleLabel[principal.role]} కార్యస్థలం` : language === "en" ? "Workspace" : "కార్యస్థలం"}</h1>
              {principal && principal.role !== "COUPLE" ? (
                <AnalyticsDashboard role={principal.role} />
              ) : (
                <div className="mt-8">
                  <EmptyState
                    title={language === "en" ? "Patient portal" : "రోగి పోర్టల్"}
                    description={language === "en" ? "Programme analytics are not available to couple accounts. Open your private portal to view information released for you." : "దంపతుల ఖాతాలకు కార్యక్రమ గణాంకాలు అందుబాటులో ఉండవు. మీకు విడుదల చేసిన సమాచారాన్ని చూడటానికి మీ వ్యక్తిగత పోర్టల్‌ను తెరవండి."}
                  />
                  <Link href="/app/patient" className="mt-4 inline-flex min-h-11 items-center rounded-lg bg-[#183b56] px-4 font-semibold text-white">{language === "en" ? "Open patient portal" : "రోగి పోర్టల్ తెరవండి"}</Link>
                </div>
              )}
            </>
          )}
        </main>
      </div>
    </div>
  );
}
