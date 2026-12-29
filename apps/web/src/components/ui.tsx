import type { ButtonHTMLAttributes, InputHTMLAttributes, ReactNode } from "react";

export function Button({
  className = "",
  type = "button",
  ...props
}: ButtonHTMLAttributes<HTMLButtonElement>) {
  return (
    <button
      type={type}
      className={`inline-flex min-h-11 items-center justify-center rounded-lg px-5 text-sm font-semibold transition focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#002060] disabled:cursor-not-allowed disabled:opacity-60 ${className}`}
      {...props}
    />
  );
}

export function Input(props: InputHTMLAttributes<HTMLInputElement>) {
  return (
    <input
      {...props}
      className={`min-h-11 w-full rounded-lg border border-[#002060]/30 bg-white px-3 text-[#1e293b] placeholder:text-slate-400 focus:border-[#002060] focus:outline-none focus:ring-2 focus:ring-[#002060]/15 ${props.className ?? ""}`}
    />
  );
}

export function Card({ children, className = "" }: { children: ReactNode; className?: string }) {
  return (
    <div className={`brand-card-surface rounded-2xl border border-[#002060]/20 border-t-[#900040]/35 bg-white shadow-[0_12px_35px_rgba(0,32,96,0.07)] ${className}`}>
      {children}
    </div>
  );
}

export function EmptyState({ title, description }: { title: string; description: string }) {
  return (
    <div className="rounded-xl border border-dashed border-[#002060]/30 px-6 py-10 text-center">
      <p className="font-semibold text-[#002060]">{title}</p>
      <p className="mt-2 text-sm text-slate-600">{description}</p>
    </div>
  );
}

export function Skeleton() {
  return <div aria-hidden="true" className="h-24 animate-pulse rounded-xl bg-slate-200" />;
}

export function Stepper({ labels, active }: { labels: string[]; active: number }) {
  return (
    <ol className="flex gap-2 overflow-x-auto" aria-label="Form progress">
      {labels.map((label, index) => (
        <li key={label} className="min-w-24 flex-1">
          <div className={`h-1.5 rounded-full ${index <= active ? "bg-[#002060]" : "bg-slate-200"}`} />
          <span className="mt-2 block text-xs text-slate-600">{index + 1}. {label}</span>
        </li>
      ))}
    </ol>
  );
}
