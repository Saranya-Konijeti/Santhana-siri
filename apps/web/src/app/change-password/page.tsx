"use client";

import { FormEvent, useState } from "react";
import { Button, Card, Input } from "@/components/ui";
import { BrandLogo } from "@/components/BrandLogo";
import { apiRequest } from "@/lib/api-client";
import { useLanguage } from "@/components/LanguageProvider";
import { useRouter } from "next/navigation";

export default function ChangePasswordPage() {
  const router = useRouter();
  const { language } = useLanguage();
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [error, setError] = useState("");
  const [success, setSuccess] = useState(false);
  const copy = language === "en"
    ? {
        title: "Change password",
        success: "Your password was changed successfully.",
        continue: "Continue",
        current: "Current password",
        newPassword: "New password",
        save: "Save new password",
      }
    : {
        title: "పాస్వర్డ్ మార్చండి",
        success: "మీ పాస్వర్డ్ విజయవంతంగా మార్చబడింది.",
        continue: "కొనసాగండి",
        current: "ప్రస్తుత పాస్వర్డ్",
        newPassword: "కొత్త పాస్వర్డ్",
        save: "కొత్త పాస్వర్డ్ సేవ్ చేయండి",
      };

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    try {
      await apiRequest("/auth/password/change", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ currentPassword, newPassword }),
      });
      setSuccess(true);
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "Password change failed");
    }
  }

  return (
    <main className="brand-page-background grid min-h-screen place-items-center px-4">
      <Card className="w-full max-w-md p-8">
        <div className="mb-4 flex items-center gap-3">
          <BrandLogo size={44} alt="Santhana Siri" />
          <h1 className="text-2xl font-bold text-[#002060]">
            {copy.title}
          </h1>
        </div>
        {success ? (
          <div className="mt-5"><p className="text-slate-600">{copy.success}</p><Button className="mt-5 bg-[#002060] text-white hover:bg-[#00184a]" onClick={() => router.replace("/app")}>{copy.continue}</Button></div>
        ) : (
          <form onSubmit={submit} className="mt-6 space-y-4">
            <div><label htmlFor="current" className="mb-2 block text-sm font-semibold">{copy.current}</label><Input id="current" type="password" autoComplete="current-password" value={currentPassword} onChange={(event) => setCurrentPassword(event.target.value)} required /></div>
            <div><label htmlFor="new" className="mb-2 block text-sm font-semibold">{copy.newPassword}</label><Input id="new" type="password" autoComplete="new-password" value={newPassword} onChange={(event) => setNewPassword(event.target.value)} required minLength={12} /></div>
            {error && <p role="alert" className="text-sm text-red-700">{error}</p>}
            <Button type="submit" className="w-full bg-[#002060] text-white hover:bg-[#00184a]">{copy.save}</Button>
          </form>
        )}
      </Card>
    </main>
  );
}
