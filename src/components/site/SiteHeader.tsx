import { Link } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { Menu, X, Search } from "lucide-react";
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
    <header
      className={`site-header sticky top-0 z-50 w-full bg-background/80 backdrop-blur-xl supports-[backdrop-filter]:bg-background/75 transition-all duration-300 ${
        scrolled ? "border-b border-border/60 shadow-sm shadow-black/[0.03]" : "border-b border-border/30"
      }`}
    >
      <a href="#site-content" className="sr-only focus:not-sr-only focus:absolute focus:left-4 focus:top-4 focus:z-50 focus:rounded-md focus:bg-card focus:px-4 focus:py-3">Skip to content</a>
      <div className="mx-auto grid max-w-7xl grid-cols-[minmax(0,1fr)_auto] items-center gap-3 px-5 py-3 md:px-8 lg:flex lg:justify-between">
        <Link to="/" className="flex items-center" aria-label="SCCMU home">
          <LogoWordmark />
        </Link>

        <nav className="hidden items-center gap-0.5 lg:flex">
          {nav.map((n) => (
            <Link
              key={n.to}
              to={n.to}
              className="site-nav-link rounded-full px-4 py-2 text-sm font-medium text-foreground/70 transition-colors hover:bg-muted hover:text-foreground"
              activeProps={{ className: "rounded-full px-4 py-2 text-sm font-semibold bg-muted text-foreground border-b-2 border-brand" }}
            >
              {n.label}
            </Link>
          ))}
        </nav>

        <div className="flex items-center gap-2">
          <Link to="/search" aria-label="Search" className="hidden h-11 w-11 items-center justify-center rounded-full border border-border text-foreground/70 hover:bg-muted lg:inline-flex">
            <Search className="h-4 w-4" />
          </Link>
          <ThemeToggle />
          <Link
            to="/auth"
            className="hidden lg:inline-flex items-center rounded-full border border-border px-4 py-2 text-sm font-semibold text-foreground hover:bg-muted transition-colors"
          >
            Member Sign in
          </Link>
          <Link
            to="/book"
            className="hidden lg:inline-flex items-center gap-2 rounded-lg bg-brand px-5 py-2.5 text-sm font-semibold text-brand-foreground shadow-sm shadow-brand/20 hover:opacity-95 transition-opacity"
          >
            Book Coverage
          </Link>
          <Button variant="outline" size="icon"
            type="button"
            onClick={() => setOpen((v) => !v)}
            aria-label="Open navigation"
            aria-expanded={open}
            className="inline-flex h-9 w-9 items-center justify-center rounded-full border border-border lg:hidden"
          >
            {open ? <X className="h-4 w-4" /> : <Menu className="h-4 w-4" />}
          </Button>
        </div>
      </div>

      <Sheet open={open} onOpenChange={setOpen}>
        <SheetContent side="right" className="w-[min(360px,100vw)] overflow-y-auto pt-14">
          <SheetTitle>SCCMU</SheetTitle>
          <nav className="mx-auto flex max-w-7xl flex-col gap-1 px-5 py-4">
            {nav.map((n) => (
              <Link
                key={n.to}
                to={n.to}
                onClick={() => setOpen(false)}
                className="rounded-lg px-3 py-2.5 text-sm font-medium text-foreground/80 hover:bg-muted"
                activeProps={{ className: "rounded-lg px-3 py-2.5 text-sm font-semibold bg-muted text-foreground" }}
              >
                {n.label}
              </Link>
            ))}
            <Link
              to="/auth"
              onClick={() => setOpen(false)}
              className="mt-2 inline-flex items-center justify-center rounded-full border border-border px-5 py-2.5 text-sm font-semibold text-foreground hover:bg-muted"
            >
              Member Sign in
            </Link>
            <Link
              to="/book"
              onClick={() => setOpen(false)}
              className="inline-flex items-center justify-center rounded-lg bg-brand px-5 py-2.5 text-sm font-semibold text-brand-foreground"
            >
              Book Coverage
            </Link>
          </nav>
        </SheetContent>
      </Sheet>
    </header>
  );
}
