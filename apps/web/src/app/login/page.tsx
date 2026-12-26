"use client";

import { FormEvent, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { ArrowLeft, HeartHandshake } from "lucide-react";
import { LanguageSwitch } from "@/components/LanguageSwitch";
import { useLanguage } from "@/components/LanguageProvider";
import { Button, Card, Input } from "@/components/ui";
import { login } from "@/lib/api-client";

type LoginResponse = {
  forcePasswordChange?: boolean;
};

export default function LoginPage() {
  const router = useRouter();
  const { language } = useLanguage();
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    setLoading(true);
    try {
      const response = (await login(username, password)) as LoginResponse;
      window.sessionStorage.setItem("forcePasswordChange", response.forcePasswordChange ? "true" : "false");
      router.replace(response.forcePasswordChange ? "/change-password" : "/app");
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "Login failed");
    } finally {
      setLoading(false);
    }
  }

  const copy = language === "en"
    ? { title: "Sign in", subtitle: "Use the account issued by the programme.", username: "Username", password: "Password", submit: "Sign in", back: "Back to programme" }
    : { title: "లాగిన్", subtitle: "కార్యక్రమం ఇచ్చిన ఖాతాను ఉపయోగించండి.", username: "వినియోగదారు పేరు", password: "పాస్వర్డ్", submit: "లాగిన్", back: "కార్యక్రమం పేజీకి వెళ్ళండి" };

  return (
    <main className="grid min-h-screen bg-[#f7fafc] lg:grid-cols-[1fr_1fr]">
      <section className="hidden min-h-screen flex-col justify-between bg-[#183b56] p-12 text-white lg:flex">
        <div className="flex items-center gap-3"><HeartHandshake /><span className="font-bold">Santhana Lakshmi</span></div>
        <div className="max-w-lg">
          <p className="text-sm font-bold text-[#e8a66b]">West Godavari district programme</p>
          <h1 className="mt-4 text-5xl font-bold leading-tight">{language === "en" ? "Private care, clear next steps." : "గోప్య సంరక్షణ, స్పష్టమైన తదుపరి దశలు."}</h1>
        </div>
        <p className="text-sm text-white/70">Restricted programme access</p>
      </section>
      <section className="flex min-h-screen items-center justify-center px-5 py-10">
        <div className="w-full max-w-md">
          <div className="mb-6 flex items-center justify-between">
            <Link href="/" className="inline-flex min-h-11 items-center gap-2 text-sm font-semibold text-[#176e68]"><ArrowLeft size={18} /> {copy.back}</Link>
            <LanguageSwitch />
          </div>
          <Card className="p-7 sm:p-9">
            <h1 className="text-3xl font-bold text-[#183b56]">{copy.title}</h1>
            <p className="mt-2 text-sm text-slate-600">{copy.subtitle}</p>
            <form className="mt-8 space-y-5" onSubmit={submit}>
              <div>
                <label htmlFor="username" className="mb-2 block text-sm font-semibold text-[#263746]">{copy.username}</label>
                <Input id="username" name="username" autoComplete="username" value={username} onChange={(event) => setUsername(event.target.value)} required />
              </div>
              <div>
                <label htmlFor="password" className="mb-2 block text-sm font-semibold text-[#263746]">{copy.password}</label>
                <Input id="password" name="password" type="password" autoComplete="current-password" value={password} onChange={(event) => setPassword(event.target.value)} required />
              </div>
              {error && <p role="alert" className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">{error}</p>}
              <Button type="submit" disabled={loading} className="w-full bg-[#238b84] text-white hover:bg-[#176e68]">{loading ? "..." : copy.submit}</Button>
            </form>
          </Card>
        </div>
      </section>
    </main>
  );
}
