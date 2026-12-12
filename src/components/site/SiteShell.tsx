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

export function PageHeader({ eyebrow, title, intro }: { eyebrow?: string; title: string; intro?: string }) {
  return (
    <section className="site-page-heading border-b border-border">
      <div className="relative mx-auto max-w-[88rem] px-8 py-16 md:px-12 md:py-20 lg:px-16">
        {eyebrow ? <span className="site-eyebrow">{eyebrow}</span> : null}
        <h1 className="mt-5 font-display text-5xl font-bold leading-[1.02] tracking-[-.05em] md:text-6xl">{title}</h1>
        {intro ? <p className="mt-5 max-w-2xl text-base leading-7 text-muted-foreground">{intro}</p> : null}
      </div>
    </section>
  );
}
