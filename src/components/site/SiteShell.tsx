import type { ReactNode } from "react";
import { SiteHeader } from "./SiteHeader";
import { SiteFooter } from "./SiteFooter";
import { LiveBadge } from "./LiveBadge";

export function SiteShell({ children }: { children: ReactNode }) {
  return (
    <div className="site-app-shell min-h-screen bg-background font-sans text-foreground">
      <SiteHeader />
      <main id="site-content" className="min-w-0">{children}</main>
      <SiteFooter />
      <LiveBadge />
    </div>
  );
}

export function PageHeader({
  eyebrow,
  title,
  intro,
}: {
  eyebrow?: string;
  title: string;
  intro?: string;
}) {
  return (
    <section className="site-page-heading relative overflow-hidden border-b border-border bg-surface">
      <div className="relative mx-auto max-w-7xl px-6 py-14 md:px-8 md:py-20">
        {eyebrow ? (
          <span className="text-[11px] font-bold uppercase tracking-[0.22em] text-brand">{eyebrow}</span>
        ) : null}
        <h1 className="mt-4 text-4xl font-extrabold leading-tight md:text-6xl">{title}</h1>
        {intro ? (
          <p className="mt-6 max-w-2xl text-lg leading-relaxed text-muted-foreground">{intro}</p>
        ) : null}
      </div>
    </section>
  );
}
