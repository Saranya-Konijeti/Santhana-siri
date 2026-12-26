"use client";

import { useLanguage } from "./LanguageProvider";

export function LanguageSwitch() {
  const { language, setLanguage } = useLanguage();
  return (
    <div className="flex rounded-lg border border-slate-200 bg-white p-1" aria-label="Language">
      {(["en", "te"] as const).map((option) => (
        <button
          key={option}
          type="button"
          aria-pressed={language === option}
          onClick={() => setLanguage(option)}
          className={`min-h-9 rounded-md px-3 text-sm font-semibold ${
            language === option ? "bg-[#183b56] text-white" : "text-[#263746]"
          }`}
        >
          {option === "en" ? "English" : "తెలుగు"}
        </button>
      ))}
    </div>
  );
}
