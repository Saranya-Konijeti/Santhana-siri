"use client";

import type { ReactNode } from "react";

export function ChartsWrapper({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="rounded-2xl border border-[#002060]/20 border-t-[#d59619]/50 bg-white p-5">
      <h2 className="border-l-4 border-[#900040] pl-3 text-base font-semibold text-[#002060]">{title}</h2>
      <div className="mt-4 min-h-48">{children}</div>
    </section>
  );
}
