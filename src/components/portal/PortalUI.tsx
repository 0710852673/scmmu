import type { ReactNode } from "react";
import { motion, useReducedMotion } from "framer-motion";

export function PortalPage({ title, eyebrow, description, action, children }: {
  title: string; eyebrow?: string; description?: ReactNode; action?: ReactNode; children: ReactNode;
}) {
  const reducedMotion = useReducedMotion();
  return (
    <div className="min-h-[calc(100svh-64px)]">
      <header className="portal-page-header border-b">
        <div className="grid grid-cols-[minmax(0,1fr)] gap-4 px-5 py-6 md:flex md:items-end md:justify-between md:px-8 md:py-7">
          <div className="min-w-0">
            {eyebrow ? <div className="mb-2 text-[11px] font-semibold uppercase tracking-[0.12em] text-muted-foreground">{eyebrow}</div> : null}
            <h1 className="break-words font-display font-bold">{title}</h1>
            {description ? <div className="mt-2 max-w-3xl text-sm leading-6 text-muted-foreground">{description}</div> : null}
          </div>
          {action ? <div className="flex min-w-0 shrink-0 flex-wrap items-center gap-2">{action}</div> : null}
        </div>
      </header>
      <motion.div initial={reducedMotion ? false : { opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.22 }} className="portal-page-content mx-auto p-4 md:p-7 xl:p-8">
        {children}
      </motion.div>
    </div>
  );
}

export function Stat({ label, value, sub, icon: Icon, tone = "default" }: {
  label: string; value: ReactNode; sub?: string; icon?: React.ComponentType<{ className?: string }>; tone?: "default" | "brand" | "success" | "info";
}) {
  const tones = { default: "text-muted-foreground", brand: "text-brand", success: "text-success", info: "text-info" };
  return (
    <div className="portal-stat-card relative overflow-hidden border p-5">
      <div className="flex items-center justify-between gap-3">
        <div className="text-[11px] font-semibold text-muted-foreground">{label}</div>
        {Icon ? <Icon className={`h-4 w-4 shrink-0 ${tones[tone]}`} /> : null}
      </div>
      <div className="mt-3 font-display text-3xl font-bold tracking-[-.04em] tabular-nums">{value}</div>
      {sub ? <div className="mt-1.5 text-xs leading-5 text-muted-foreground">{sub}</div> : null}
    </div>
  );
}

export function Card({ children, className = "" }: { children: ReactNode; className?: string }) {
  return <div className={`portal-glass-card rounded-xl border p-5 md:p-6 ${className}`}>{children}</div>;
}

export function SectionTitle({ children, sub }: { children: ReactNode; sub?: string }) {
  return (
    <div className="mb-4">
      <h2 className="font-display text-lg font-semibold tracking-[-.025em]">{children}</h2>
      {sub ? <p className="mt-1 text-sm leading-6 text-muted-foreground">{sub}</p> : null}
    </div>
  );
}

export function Empty({ children }: { children: ReactNode }) {
  return <div role="status" className="rounded-xl border border-dashed border-border bg-surface px-6 py-10 text-center text-sm leading-6 text-muted-foreground">{children}</div>;
}

export function FormField({ label, hint, children }: { label: string; hint?: string; children: ReactNode }) {
  return (
    <label className="block min-w-0 text-sm font-medium text-foreground">
      <span>{label}</span>{hint ? <span className="ml-1 font-normal text-muted-foreground">({hint})</span> : null}
      <div className="mt-2">{children}</div>
    </label>
  );
}

export function StatusBadge({ children, tone = "muted" }: { children: ReactNode; tone?: "default" | "muted" | "brand" | "outline" }) {
  const tones = { default: "bg-foreground text-background", muted: "bg-muted text-foreground", brand: "bg-brand/10 text-brand", outline: "border border-border bg-background text-foreground" };
  return <span className={`inline-flex w-fit items-center rounded-md px-2.5 py-1 text-[11px] font-semibold ${tones[tone]}`}>{children}</span>;
}

export type PortalRole = "Administrator" | "TIC" | "Head / Board" | "Member";

export function RoleBadge({ role }: { role: PortalRole }) {
  const styles: Record<PortalRole, string> = { Administrator: "bg-brand/10 text-brand", TIC: "bg-success/10 text-success", "Head / Board": "bg-info/10 text-info", Member: "bg-muted text-foreground" };
  return <span className={`inline-flex items-center rounded-md px-2.5 py-1 text-[11px] font-semibold ${styles[role]}`}>{role}</span>;
}
