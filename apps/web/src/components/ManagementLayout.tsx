"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useState, type ReactNode } from "react";
import { LanguageSwitch } from "@/components/LanguageSwitch";
import { BrandLogo } from "@/components/BrandLogo";
import { useLanguage } from "@/components/LanguageProvider";
import { apiRequest, logout } from "@/lib/api-client";

export type WorkspaceRole = "ADMIN" | "DOCTOR" | "COUNSELLOR" | "COUPLE";

export type WorkspacePrincipal = {
  role: WorkspaceRole;
  username: string;
};

const navigation = {
  ADMIN: [
    { href: "/app", label: { en: "Overview", te: "సారాంశం" } },
    { href: "/app/staff", label: { en: "Staff", te: "సిబ్బంది" } },
    { href: "/app/counsellors", label: { en: "Counsellors & teams", te: "కౌన్సెలర్లు & బృందాలు" } },
    { href: "/app/locations", label: { en: "PHCs & villages", te: "పీహెచ్‌సీలు & గ్రామాలు" } },
  ],
  DOCTOR: [
    { href: "/app", label: { en: "Overview", te: "సారాంశం" } },
    { href: "/app/counsellors", label: { en: "Counsellors & teams", te: "కౌన్సెలర్లు & బృందాలు" } },
    { href: "/app/case-review", label: { en: "Case review", te: "కేసు సమీక్ష" } },
  ],
  COUNSELLOR: [
    { href: "/app", label: { en: "Overview", te: "సారాంశం" } },
    { href: "/app/registration", label: { en: "Register couple", te: "దంపతుల నమోదు" } },
    { href: "/app/my-couples", label: { en: "My couples", te: "నా దంపతులు" } },
  ],
  COUPLE: [],
};

export function ManagementLayout({
  allowedRoles,
  title,
  children,
}: {
  allowedRoles: WorkspaceRole[];
  title: { en: string; te: string };
  children: (principal: WorkspacePrincipal) => ReactNode;
}) {
  const router = useRouter();
  const pathname = usePathname();
  const { language } = useLanguage();
  const allowedRoleKey = allowedRoles.join(",");
  const [principal, setPrincipal] = useState<WorkspacePrincipal | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;
    void apiRequest<WorkspacePrincipal>("/auth/me")
      .then((result) => {
        if (!active) return;
        if (!allowedRoleKey.split(",").includes(result.role)) {
          router.replace("/app");
          return;
        }
        setPrincipal(result);
      })
      .catch(() => {
        if (active) router.replace("/login");
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [allowedRoleKey, router]);

  async function signOut() {
    setError("");
    try {
      await logout();
      router.replace("/");
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "Sign out failed");
    }
  }

  const pageTitle = title[language];

  return (
    <div className="brand-page-background min-h-screen lg:grid lg:grid-cols-[16rem_1fr]">
      <aside className="bg-[#002060] p-4 text-white lg:min-h-screen lg:p-5">
        <Link
          href={principal?.role === "COUPLE" ? "/app/patient" : "/app"}
          className="flex min-h-11 items-center gap-3 font-bold"
        >
          <span className="grid size-10 shrink-0 place-items-center overflow-hidden rounded-full bg-white p-0.5 shadow-sm">
            <BrandLogo size={36} alt="Santhana Siri" priority />
          </span>
          Santhana Siri
        </Link>
        {principal && (
          <nav className="mt-4 flex gap-2 overflow-x-auto lg:mt-10 lg:flex-col" aria-label="Application navigation">
            {navigation[principal.role].map((item) => {
              const label = item.label[language];
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  aria-current={pathname === item.href ? "page" : undefined}
                  className={`flex min-h-11 shrink-0 items-center rounded-lg px-3 text-sm ${
                    pathname === item.href
                      ? "border-l-4 border-[#d59619] bg-white/15 pl-2.5 text-white"
                      : "text-white/75 hover:bg-white/10"
                  }`}
                >
                  {label}
                </Link>
              );
            })}
          </nav>
        )}
      </aside>
      <div className="min-w-0">
        <header className="flex min-h-16 items-center justify-between border-b-2 border-[#002060] bg-white px-4 sm:px-6">
          <div className="flex items-center gap-3">
            <span className="grid size-9 shrink-0 place-items-center rounded-full bg-white lg:hidden">
              <BrandLogo size={36} alt="Santhana Siri" />
            </span>
            <div>
              <p className="text-xs text-slate-500">Santhana Siri</p>
              <p className="font-semibold text-[#002060]">{pageTitle}</p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <LanguageSwitch />
            {principal && <span className="hidden text-sm text-slate-600 sm:inline">{principal.username}</span>}
            <button type="button" onClick={() => void signOut()} className="min-h-11 rounded-lg border border-[#002060]/20 px-3 text-sm font-semibold transition hover:border-[#002060]/50 hover:bg-[#eef1f7] hover:text-[#002060]">
              {language === "en" ? "Sign out" : "సైన్ అవుట్"}
            </button>
          </div>
        </header>
        <main className="mx-auto max-w-7xl p-4 sm:p-6">
          <nav aria-label="Breadcrumb" className="text-sm text-slate-500">
            <Link href="/app" className="hover:underline">{language === "en" ? "Programme" : "కార్యక్రమం"}</Link>
            <span className="mx-2">/</span>
            <span className="text-[#002060]">{pageTitle}</span>
          </nav>
          <h1 className="mt-4 border-l-4 border-[#d59619] pl-4 text-3xl font-bold text-[#002060]">
            {pageTitle}
          </h1>
          {error && <p role="alert" className="mt-4 rounded-lg bg-red-50 px-4 py-3 text-sm text-red-800">{error}</p>}
          {loading ? (
            <p role="status" className="mt-8 text-slate-600">{language === "en" ? "Loading secure workspace…" : "సురక్షిత కార్యస్థలాన్ని లోడ్ చేస్తున్నాం…"}</p>
          ) : principal ? children(principal) : null}
        </main>
      </div>
    </div>
  );
}
