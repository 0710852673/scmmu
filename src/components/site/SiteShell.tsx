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
    <section className="site-page-heading relative isolate overflow-hidden border-b border-border">
      <div className="site-page-heading-grid absolute inset-0" aria-hidden="true" />
      <div className="site-page-heading-glow absolute -right-24 -top-32 h-96 w-96 rounded-full bg-brand/10 blur-[100px]" aria-hidden="true" />
      <div className="relative mx-auto max-w-7xl px-6 py-16 md:px-8 md:py-24">
        {eyebrow ? (
          <span className="inline-flex items-center gap-3 text-[10px] font-bold uppercase tracking-[0.24em] text-brand md:text-[11px]">
            <span className="h-px w-8 bg-brand" />{eyebrow}
          </span>
        ) : null}
        <h1 className="mt-5 max-w-5xl text-5xl font-extrabold leading-[.98] tracking-[-.055em] md:text-7xl">{title}</h1>
        {intro ? (
          <p className="mt-6 max-w-2xl text-base leading-relaxed text-muted-foreground md:text-lg">{intro}</p>
        ) : null}
      </div>
    </section>
  );
}
