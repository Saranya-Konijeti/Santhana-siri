"use client";

import { useLanguage } from "./LanguageProvider";

export function LanguageSwitch() {
  const { language, setLanguage } = useLanguage();
  return (
    <div className="flex rounded-lg border border-[#002060]/20 bg-white p-1" aria-label="Language">
      {(["en", "te"] as const).map((option) => (
        <button
          key={option}
          type="button"
          aria-pressed={language === option}
          onClick={() => setLanguage(option)}
          className={`min-h-9 rounded-md px-3 text-sm font-semibold transition ${
            language === option ? "bg-[#002060] text-white" : "text-[#1e293b] hover:bg-[#fdf6ec]"
          }`}
        >
          {option === "en" ? "English" : "తెలుగు"}
        </button>
      ))}
    </div>
  );
}
