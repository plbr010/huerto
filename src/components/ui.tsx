import Link from "next/link";
import type { ReactNode } from "react";

export function PageHeader({ title, subtitle, back, action }: { title: string; subtitle?: ReactNode; back?: { href: string; label: string }; action?: ReactNode }) {
  return (
    <header className="mb-5">
      {back && (
        <Link href={back.href} className="mb-2 inline-flex min-h-11 items-center gap-1 text-sm font-medium text-brand underline-offset-4 hover:underline">
          <span aria-hidden>←</span> {back.label}
        </Link>
      )}
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <h1 className="text-3xl leading-tight font-semibold">{title}</h1>
          {subtitle && <p className="mt-1 text-muted">{subtitle}</p>}
        </div>
        {action}
      </div>
    </header>
  );
}

export function Card({ children, className = "", as: As = "section" }: { children: ReactNode; className?: string; as?: "section" | "article" | "div" | "li" }) {
  return <As className={`rounded-2xl border border-line bg-card p-4 shadow-[0_1px_0_rgba(0,0,0,0.03)] ${className}`}>{children}</As>;
}

export function SectionTitle({ children, id }: { children: ReactNode; id?: string }) {
  return (
    <h2 id={id} className="mt-7 mb-3 text-xl font-semibold">
      {children}
    </h2>
  );
}

export function Chip({ children, tone = "plain" }: { children: ReactNode; tone?: "plain" | "brand" | "accent" | "warn" }) {
  const tones = {
    plain: "bg-paper text-muted border-line",
    brand: "bg-brand-soft text-brand border-transparent",
    accent: "bg-accent-soft text-[#7a3517] border-transparent",
    warn: "bg-warn-soft text-warn border-transparent",
  };
  return <span className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-medium ${tones[tone]}`}>{children}</span>;
}

export const btn = {
  primary: "inline-flex min-h-11 items-center justify-center gap-2 rounded-full bg-brand px-5 py-2 text-sm font-semibold text-white hover:opacity-90 disabled:opacity-60",
  secondary: "inline-flex min-h-11 items-center justify-center gap-2 rounded-full border border-brand/30 bg-card px-4 py-2 text-sm font-semibold text-brand hover:bg-brand-soft disabled:opacity-60",
  ghost: "inline-flex min-h-11 items-center justify-center gap-1 rounded-full px-3 py-2 text-sm font-medium text-brand hover:bg-brand-soft disabled:opacity-60",
  danger: "inline-flex min-h-11 items-center justify-center rounded-full bg-[#9b2c1f] px-5 py-2 text-sm font-semibold text-white hover:opacity-90",
};

export function Notice({ children, tone = "brand", role }: { children: ReactNode; tone?: "brand" | "warn" | "accent"; role?: "status" | "alert" }) {
  const tones = { brand: "bg-brand-soft text-brand", warn: "bg-warn-soft text-warn", accent: "bg-accent-soft text-[#7a3517]" };
  return (
    <div role={role} className={`rounded-xl px-4 py-3 text-sm ${tones[tone]}`}>
      {children}
    </div>
  );
}

export const field = "mt-1 block w-full min-h-11 rounded-xl border border-line bg-card px-3 py-2 text-base text-ink";
export const label = "block text-sm font-semibold text-ink";
