"use client";

import type { ReactNode } from "react";

export function ChartsWrapper({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="rounded-2xl border border-slate-200 bg-white p-5">
      <h2 className="text-base font-semibold text-[#183b56]">{title}</h2>
      <div className="mt-4 min-h-48">{children}</div>
    </section>
  );
}
