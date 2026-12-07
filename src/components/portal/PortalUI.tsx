import type { ReactNode } from "react";
import { motion, useReducedMotion } from "framer-motion";

export function PortalPage({ title, eyebrow, description, action, children }: {
  title: string; eyebrow?: string; description?: ReactNode; action?: ReactNode; children: ReactNode;
}) {
  const reducedMotion = useReducedMotion();
  return (
    <div className="min-h-screen">
      <header className="portal-page-header relative z-20 border-b backdrop-blur-xl lg:sticky lg:top-0">
        <div className="grid grid-cols-1 gap-4 px-5 py-5 md:flex md:items-end md:justify-between md:px-8 md:py-6">
          <div className="min-w-0">
            {eyebrow ? (
              <div className="mb-2 text-xs font-semibold text-muted-foreground">{eyebrow}</div>
            ) : null}
            <h1 className="font-display text-2xl md:text-4xl font-extrabold tracking-tight break-words">{title}</h1>
            {description ? <div className="mt-2 max-w-3xl text-sm leading-6 text-muted-foreground">{description}</div> : null}
          </div>
          {action ? <div className="flex min-w-0 shrink-0 flex-wrap items-center gap-2">{action}</div> : null}
        </div>
      </header>
      <motion.div
        initial={reducedMotion ? false : { opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.35 }}
        className="portal-page-content mx-auto max-w-[1680px] p-4 md:p-7 xl:p-8"
      >
        {children}
      </motion.div>
    </div>
  );
}

export function Stat({ label, value, sub, icon: Icon, tone = "default" }: {
  label: string;
  value: ReactNode;
  sub?: string;
  icon?: React.ComponentType<{ className?: string }>;
  tone?: "default" | "brand" | "success" | "info";
}) {
  const tones: Record<string, string> = {
    default: "text-muted-foreground",
    brand: "text-brand",
    success: "text-success",
    info: "text-info",
  };
  return (
    <motion.div
      whileHover={{ y: -2 }}
      transition={{ type: "spring", stiffness: 300, damping: 20 }}
      className="portal-stat-card relative overflow-hidden rounded-2xl border p-4 shadow-sm md:p-5"
    >
      <div className="relative">
        <div className="flex items-center justify-between">
          <div className="text-[10px] font-bold uppercase tracking-[0.2em] text-muted-foreground">{label}</div>
          {Icon ? <Icon className={`h-4 w-4 shrink-0 ${tones[tone]}`} /> : null}
        </div>
        <div className="mt-3 font-display text-3xl md:text-4xl font-extrabold tracking-tight">{value}</div>
        {sub ? <div className="mt-1.5 text-xs text-muted-foreground">{sub}</div> : null}
      </div>
    </motion.div>
  );
}

export function Card({ children, className = "" }: { children: ReactNode; className?: string }) {
  return (
    <div className={`portal-glass-card rounded-2xl border p-5 shadow-sm md:p-6 ${className}`}>
      {children}
    </div>
  );
}

export function SectionTitle({ children, sub }: { children: ReactNode; sub?: string }) {
  return (
    <div className="mb-4">
      <h2 className="font-display text-xl font-bold tracking-tight">{children}</h2>
      {sub ? <p className="text-sm text-muted-foreground mt-0.5">{sub}</p> : null}
    </div>
  );
}

export function Empty({ children }: { children: ReactNode }) {
  return (
    <div role="status" className="rounded-lg border border-dashed border-border bg-card/40 p-6 text-center text-sm leading-6 text-muted-foreground sm:p-12">
      {children}
    </div>
  );
}

export function FormField({ label, hint, children }: { label: string; hint?: string; children: ReactNode }) {
  return (
    <label className="block min-w-0 text-xs font-semibold text-foreground">
      <span>{label}</span>
      {hint ? <span className="ml-1 font-normal text-muted-foreground">({hint})</span> : null}
      <div className="mt-1.5">{children}</div>
    </label>
  );
}

export function StatusBadge({ children, tone = "muted" }: {
  children: ReactNode;
  tone?: "default" | "muted" | "brand" | "outline";
}) {
  const tones = {
    default: "bg-foreground text-background",
    muted: "bg-muted text-muted-foreground",
    brand: "bg-brand/10 text-brand",
    outline: "border border-border bg-background text-foreground",
  };
  return (
    <span className={`inline-flex w-fit items-center rounded-full px-2.5 py-1 text-[10px] font-bold uppercase tracking-[0.14em] ${tones[tone]}`}>
      {children}
    </span>
  );
}

export type PortalRole = "Administrator" | "TIC" | "Head / Board" | "Member";

export function RoleBadge({ role }: { role: PortalRole }) {
  const styles: Record<PortalRole, string> = {
    Administrator: "bg-brand/10 text-brand",
    TIC: "bg-success/10 text-success",
    "Head / Board": "bg-info/10 text-info",
    Member: "bg-muted text-foreground",
  };
  return (
    <span className={`inline-flex items-center rounded-full px-3 py-1 text-[10px] font-bold uppercase tracking-[0.18em] ${styles[role]}`}>
      {role}
    </span>
  );
}
