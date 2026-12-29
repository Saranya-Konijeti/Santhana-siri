"use client";

import type { ReactNode } from "react";

export function ChartsWrapper({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="rounded-2xl border border-[#e7dfd4] bg-white p-5">
      <h2 className="text-base font-semibold text-[#0c2c6d]">{title}</h2>
      <div className="mt-4 min-h-48">{children}</div>
    </section>
  );
}
