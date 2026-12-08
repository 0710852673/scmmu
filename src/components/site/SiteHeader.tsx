import { Link } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { Menu, X, Search, ArrowUpRight } from "lucide-react";
import { LogoWordmark } from "./Logo";
import { Button } from "@/components/ui/button";
import { Sheet, SheetContent, SheetTitle } from "@/components/ui/sheet";
import { ThemeToggle } from "@/lib/theme";

const nav = [
  { to: "/about", label: "About" },
  { to: "/divisions", label: "Divisions" },
  { to: "/projects", label: "Projects" },
  { to: "/gallery", label: "Gallery" },
  { to: "/live", label: "Live" },
  { to: "/leadership", label: "Members" },
  { to: "/contact", label: "Contact" },
] as const;

export function SiteHeader() {
  const [open, setOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 8);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  return (
    <header className={`site-header sticky top-0 z-50 w-full ${scrolled ? "is-scrolled" : ""}`}>
      <a href="#site-content" className="sr-only focus:not-sr-only focus:absolute focus:left-4 focus:top-4 focus:z-50 focus:rounded-md focus:bg-card focus:px-4 focus:py-3">Skip to content</a>
      <div className="mx-auto grid max-w-[88rem] grid-cols-[minmax(0,1fr)_auto] items-center gap-3 px-5 md:px-8 lg:flex lg:justify-between">
        <Link to="/" className="flex min-w-0 items-center" aria-label="SCCMU home">
          <LogoWordmark />
        </Link>

        <nav aria-label="Main navigation" className="hidden items-center gap-0.5 lg:flex">
          {nav.map((item) => (
            <Link key={item.to} to={item.to} className="site-nav-link px-3 py-2.5" activeProps={{ className: "site-nav-link is-active px-3 py-2.5" }}>
              {item.label}
            </Link>
          ))}
        </nav>

        <div className="flex shrink-0 items-center gap-2">
          <Link to="/search" aria-label="Search the website" className="hidden h-11 w-11 items-center justify-center rounded-lg text-muted-foreground transition-colors hover:bg-muted hover:text-foreground lg:inline-flex">
            <Search className="h-4 w-4" />
          </Link>
          <ThemeToggle />
          <Link to="/auth" className="hidden min-h-11 items-center rounded-lg px-3 text-sm font-semibold text-foreground transition-colors hover:bg-muted lg:inline-flex">
            Member sign in
          </Link>
          <Link to="/book" className="hidden min-h-11 items-center gap-2 rounded-lg bg-brand px-4 py-2 text-sm font-semibold text-brand-foreground transition-colors hover:bg-brand/90 lg:inline-flex">
            Book coverage <ArrowUpRight className="h-4 w-4" />
          </Link>
          <Button variant="ghost" size="icon" type="button" onClick={() => setOpen((value) => !value)} aria-label={open ? "Close navigation" : "Open navigation"} aria-expanded={open} className="lg:hidden">
            {open ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </Button>
        </div>
      </div>

      <Sheet open={open} onOpenChange={setOpen}>
        <SheetContent side="right" className="w-[min(360px,calc(100vw-1rem))] max-w-none overflow-y-auto p-0">
          <div className="border-b border-border px-6 py-5 pr-16">
            <SheetTitle className="font-display text-xl">Explore SCCMU</SheetTitle>
            <p className="mt-1 text-xs text-muted-foreground">Sivali Central College Media Unit</p>
          </div>
          <nav aria-label="Mobile navigation" className="flex flex-col gap-1 p-4">
            <Link to="/search" onClick={() => setOpen(false)} className="mb-3 inline-flex min-h-12 items-center gap-3 rounded-lg border border-border bg-background px-4 text-sm font-medium text-foreground">
              <Search className="h-4 w-4 text-muted-foreground" /> Search the website
            </Link>
            {nav.map((item, index) => (
              <Link key={item.to} to={item.to} onClick={() => setOpen(false)} className="site-nav-link flex min-h-12 items-center px-4 py-3" activeProps={{ className: "site-nav-link is-active flex min-h-12 items-center bg-muted px-4 py-3" }}>
                <span className="w-7 text-[10px] text-muted-foreground">{String(index + 1).padStart(2, "0")}</span>{item.label}
              </Link>
            ))}
            <div className="mt-4 grid gap-2 border-t border-border pt-4">
              <Link to="/auth" onClick={() => setOpen(false)} className="inline-flex min-h-12 items-center justify-center rounded-lg border border-border px-5 py-3 text-sm font-semibold text-foreground hover:bg-muted">Member sign in</Link>
              <Link to="/book" onClick={() => setOpen(false)} className="inline-flex min-h-12 items-center justify-center gap-2 rounded-lg bg-brand px-5 py-3 text-sm font-semibold text-brand-foreground">Book coverage <ArrowUpRight className="h-4 w-4" /></Link>
            </div>
          </nav>
        </SheetContent>
      </Sheet>
    </header>
  );
}
