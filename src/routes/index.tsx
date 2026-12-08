import type { ErrorComponentProps } from "@tanstack/react-router";
import { createFileRoute, Link, useRouter } from "@tanstack/react-router";
import { useEffect } from "react";
import { useQuery } from "@tanstack/react-query";
import { motion, useReducedMotion } from "framer-motion";
import { ArrowUpRight, Video, Calendar, MapPin, Image as ImageIcon, Tv, Users, Sparkles } from "lucide-react";
import { SiteShell } from "@/components/site/SiteShell";

import { Button } from "@/components/ui/button";
import { AnimatedNumber } from "@/components/ui/AnimatedNumber";
import {
  getGallery, getProjects, getSiteStats, getBoardMembers, getUpcomingEvents, getSiteSettings,
} from "@/lib/public-data.functions";
import { reportLovableError } from "@/lib/lovable-error-reporting";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "SCCMU — Sivali Central College Media Unit" },
      { name: "description", content: "Student-run media team of Sivali Central College. Photography, video, live broadcast and storytelling for every school event." },
      { property: "og:title", content: "SCCMU — Sivali Central College Media Unit" },
      { property: "og:description", content: "Student-run media team of Sivali Central College." },
    ],
  }),
  errorComponent: HomeError,
  notFoundComponent: () => <SiteShell><div className="p-20 text-center">Not found.</div></SiteShell>,
  component: Home,
});

function HomeError({ error: rawError, reset }: ErrorComponentProps) {
  const error = rawError as Error;
  const router = useRouter();
  useEffect(() => { reportLovableError(error, { boundary: "home" }); }, [error]);
  return (
    <SiteShell>
      <div className="mx-auto max-w-2xl px-6 py-32 text-center">
        <h1 className="text-4xl font-bold">Something went wrong</h1>
        <Button variant="brand" onClick={() => { router.invalidate(); reset(); }}
                className="mt-8 rounded-full bg-brand px-6 py-3 text-sm font-semibold text-brand-foreground">Try again</Button>
      </div>
    </SiteShell>
  );
}

const fadeUp = { hidden: { opacity: 0, y: 24 }, visible: { opacity: 1, y: 0 } };
const stagger = { visible: { transition: { staggerChildren: 0.07 } } };

function Home() {
  const gallery = useQuery({ queryKey: ["gallery"], queryFn: () => getGallery() });
  const stats = useQuery({ queryKey: ["site-stats"], queryFn: () => getSiteStats() });
  const projects = useQuery({ queryKey: ["projects"], queryFn: () => getProjects() });
  const board = useQuery({ queryKey: ["board-members"], queryFn: () => getBoardMembers() });
  const events = useQuery({ queryKey: ["upcoming-events"], queryFn: () => getUpcomingEvents() });
  const settings = useQuery({ queryKey: ["site-settings"], queryFn: () => getSiteSettings() });

  const reduceMotion = useReducedMotion();
  const s = stats.data;
  const featured = (projects.data?.data ?? []).filter((p) => p.is_featured).slice(0, 6);
  const projectsList = featured.length > 0 ? featured : (projects.data?.data ?? []).slice(0, 6);
  const upcoming = (events.data?.data ?? []).slice(0, 4);

  const heroTitle = settings.data?.hero_title ?? "Capturing moments. Creating impact.";
  const heroSub = settings.data?.hero_subtitle ?? "SCCMU is the media force behind the events, stories and achievements of Sivali Central College.";
  const heroEyebrow = settings.data?.hero_eyebrow ?? "Sivali Central College · Media Unit";
  const heroCtaLabel = settings.data?.hero_cta_label ?? "Explore productions";
  const configuredHeroHref = settings.data?.hero_cta_href;
  const heroCtaHref = typeof configuredHeroHref === "string" &&
    configuredHeroHref.startsWith("/") && !configuredHeroHref.startsWith("//")
    ? configuredHeroHref
    : "/projects";

  const liveStats = s ? [
    { icon: Calendar, label: "Events covered", value: s.events_covered ?? 0, suffix: "+" },
    { icon: ImageIcon, label: "Photos captured", value: s.photos_captured ?? 0, suffix: "+" },
    { icon: Video, label: "Videos produced", value: s.videos_produced ?? 0, suffix: "" },
    { icon: Tv, label: "Live streams", value: s.live_streams ?? 0, suffix: "+" },
    { icon: Users, label: "Members", value: s.total_members ?? 0, suffix: "" },
    { icon: Sparkles, label: "Active members", value: s.active_members ?? 0, suffix: "" },
  ] : [];

  return (
    <SiteShell>
      {/* CINEMATIC CSS HERO */}
      <section className="sccmu-hero relative isolate overflow-hidden border-b border-border">
        <div className="sccmu-hero-grid absolute inset-0" aria-hidden="true" />
        <div className="sccmu-hero-glow sccmu-hero-glow-red" aria-hidden="true" />
        <div className="sccmu-hero-glow sccmu-hero-glow-amber" aria-hidden="true" />
        <div className="sccmu-hero-orbit" aria-hidden="true"><span /><span /><span /></div>
        <div className="relative mx-auto flex min-h-[620px] max-w-7xl flex-col items-center justify-center px-5 pb-24 pt-20 text-center sm:px-8 md:min-h-[700px]">
          <motion.div
            initial={reduceMotion ? false : "hidden"}
            animate="visible"
            variants={stagger}
            className="relative z-10 flex w-full flex-col items-center"
          >
            <motion.div variants={fadeUp} transition={{ duration: reduceMotion ? 0 : 0.55 }}
              className="sccmu-hero-kicker inline-flex max-w-full items-center gap-3 rounded-full border border-border bg-card/70 px-4 py-2 text-[10px] font-bold uppercase tracking-[0.2em] text-muted-foreground backdrop-blur-md sm:text-[11px]">
              <span className="h-2 w-2 shrink-0 rounded-full bg-brand shadow-[0_0_14px_color-mix(in_oklab,var(--brand)_70%,transparent)]" />
              <span className="truncate">{heroEyebrow}</span>
            </motion.div>
            <motion.h1 variants={fadeUp} transition={{ duration: reduceMotion ? 0 : 0.65 }}
              className="sccmu-hero-title mt-9 max-w-5xl break-words font-display text-[clamp(3rem,8.4vw,7.6rem)] font-extrabold leading-[.96] tracking-[-.065em]">
              {heroTitle}
            </motion.h1>
            <motion.p variants={fadeUp} transition={{ duration: reduceMotion ? 0 : 0.65 }}
              className="mt-7 max-w-2xl text-sm leading-7 text-muted-foreground sm:text-base sm:leading-8 md:text-lg">
              {settings.isLoading ? "The student media team behind the events, stories and achievements of Sivali Central College." : heroSub}
            </motion.p>
            <motion.div variants={fadeUp} transition={{ duration: reduceMotion ? 0 : 0.65 }}
              className="mt-9 flex w-full flex-col items-stretch justify-center gap-3 sm:w-auto sm:flex-row sm:flex-wrap">
              <a href={heroCtaHref} className="group inline-flex min-h-12 items-center justify-center gap-3 rounded-full bg-gradient-to-r from-red-500 to-amber-500 px-7 py-3.5 text-sm font-semibold text-white shadow-[0_8px_32px_rgba(239,68,68,.2)] transition-all hover:-translate-y-0.5 hover:shadow-xl">
                {heroCtaLabel} <ArrowUpRight className="h-4 w-4 transition-transform group-hover:translate-x-1" />
              </a>
              <Link to="/book" className="inline-flex min-h-12 items-center justify-center gap-3 rounded-full border border-border bg-card/65 px-7 py-3.5 text-sm font-semibold text-foreground backdrop-blur-md transition-all hover:-translate-y-0.5 hover:border-brand/35 hover:bg-card">
                Request coverage <Calendar className="h-4 w-4" />
              </Link>
            </motion.div>
          </motion.div>
          <div className="absolute inset-x-5 bottom-7 mx-auto flex max-w-7xl items-center justify-between border-t border-border/70 pt-5 text-[9px] font-semibold uppercase tracking-[0.18em] text-muted-foreground sm:inset-x-8 sm:text-[10px]">
            <span className="hidden sm:block">Photography · Film · Live production</span>
            <span className="mx-auto flex items-center gap-3 sm:mx-0"><span className="h-1.5 w-1.5 rounded-full bg-brand" /> Ratnapura, Sri Lanka</span>
            <span className="hidden sm:block">Scroll to explore <span className="ml-2 text-foreground/70">↓</span></span>
          </div>
        </div>
      </section>

      {/* LIVE STATS: only show verified values from site_stats; never invent figures. */}
      {s && <section className="border-b border-border bg-surface">
        <div className="mx-auto max-w-7xl px-6 py-16 md:px-8 md:py-20">
          <motion.div initial={{ opacity: 0, y: 16 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }} transition={{ duration: 0.5 }}
            className="mb-10 text-center">
            <span className="text-[11px] font-bold uppercase tracking-[0.22em] text-brand">By the numbers</span>
            <h2 className="mt-2 text-3xl font-extrabold tracking-tight md:text-4xl">The unit in motion.</h2>
          </motion.div>
          <div className="grid grid-cols-2 gap-4 md:grid-cols-3 lg:grid-cols-6">
            {liveStats.map((st, i) => (
              <motion.div key={st.label} initial={{ opacity: 0, y: 24 }} whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, margin: "-60px" }} transition={{ duration: 0.5, delay: i * 0.06 }}
                className="group rounded-lg border border-border bg-card p-5 text-center transition-all hover:-translate-y-1 hover:border-brand/40 hover:shadow-lg">
                <st.icon className="mx-auto mb-3 h-5 w-5 text-brand transition-transform group-hover:scale-110" />
                <div className="font-display text-3xl font-extrabold tracking-tight md:text-4xl">
                  <AnimatedNumber value={st.value} suffix={st.suffix} />
                </div>
                <div className="mt-1 text-[10px] font-semibold uppercase tracking-[0.18em] text-muted-foreground">{st.label}</div>
              </motion.div>
            ))}
          </div>
        </div>
      </section>}

      {/* FEATURED PROJECTS */}
      <section className="mx-auto max-w-7xl px-6 py-24 md:px-8">
        <motion.div initial={{ opacity: 0, y: 16 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }} transition={{ duration: 0.5 }}
          className="mb-12 flex flex-wrap items-end justify-between gap-4">
          <div>
            <span className="text-[11px] font-bold uppercase tracking-[0.22em] text-brand">Recent work</span>
            <h2 className="mt-3 text-4xl font-extrabold tracking-tight md:text-5xl">Featured productions.</h2>
          </div>
          <Link to="/projects" className="inline-flex items-center gap-1 text-sm font-semibold hover:text-brand transition-colors">
            All projects <ArrowUpRight className="h-4 w-4" />
          </Link>
        </motion.div>

        <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {projects.isLoading ? <p role="status" className="py-8 text-muted-foreground">Loading productions…</p> : projects.isError || projects.data?.error ? <p role="alert" className="py-8 text-muted-foreground">Productions could not be loaded right now.</p> : projectsList.length === 0 ? <p className="col-span-full border-y border-border py-10 text-muted-foreground">No published productions yet.</p> : null}
          {projectsList.map((p, i) => (
            <motion.div key={p.id} initial={{ opacity: 0, y: 28 }} whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, margin: "-80px" }} transition={{ duration: 0.55, delay: (i % 3) * 0.08 }}>
              <Link to="/projects/$slug" params={{ slug: p.slug }}
                className="group block overflow-hidden rounded-lg border border-border bg-card transition-all hover:-translate-y-1 hover:shadow-xl hover:shadow-foreground/5">
                <div className="relative aspect-[4/3] overflow-hidden bg-muted">
                  {p.cover_image ? (
                    <img src={p.cover_image} alt={p.title} loading="lazy"
                      className="h-full w-full object-cover transition-transform duration-700 group-hover:scale-110" />
                  ) : (
                    <div className="grid h-full w-full place-items-center text-xs uppercase tracking-widest text-muted-foreground">{p.title}</div>
                  )}
                  <div className="absolute inset-x-0 bottom-0 h-1/2 site-media-shade" />
                  {p.is_featured && (
                    <span className="absolute left-4 top-4 rounded-full bg-card px-3 py-1 text-[10px] font-bold uppercase tracking-widest text-brand">Featured</span>
                  )}
                  <div className="absolute bottom-4 left-4 right-4 text-media-foreground">
                    <h3 className="text-lg font-bold tracking-tight drop-shadow">{p.title}</h3>
                  </div>
                </div>
                <div className="p-6">
                  <p className="line-clamp-2 text-sm text-muted-foreground">{p.summary}</p>
                  <div className="mt-4 inline-flex items-center gap-1 text-xs font-semibold text-brand">
                    View project <ArrowUpRight className="h-3.5 w-3.5" />
                  </div>
                </div>
              </Link>
            </motion.div>
          ))}
        </div>
      </section>

      {/* BOARD (no ranks, no points) */}
      <section className="border-y border-border bg-surface">
        <div className="mx-auto max-w-7xl px-6 py-24 md:px-8">
          <motion.div initial={{ opacity: 0, y: 16 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }} transition={{ duration: 0.5 }}
            className="mb-12 flex flex-wrap items-end justify-between gap-4">
            <div>
              <span className="text-[11px] font-bold uppercase tracking-[0.22em] text-brand">Leadership</span>
              <h2 className="mt-3 text-4xl font-extrabold tracking-tight md:text-5xl">The board behind the work.</h2>
              <p className="mt-3 max-w-xl text-muted-foreground">Teachers in charge, the executive board and section heads guiding the unit.</p>
            </div>
            <Link to="/leadership" className="inline-flex items-center gap-1 text-sm font-semibold hover:text-brand transition-colors">
              Full board <ArrowUpRight className="h-4 w-4" />
            </Link>
          </motion.div>

          <div className="grid gap-5 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4">
            {board.isLoading ? <p role="status" className="py-8 text-muted-foreground">Loading leadership…</p> : board.isError || board.data?.error ? <p role="alert" className="py-8 text-muted-foreground">Leadership could not be loaded right now.</p> : !board.data?.data?.length ? <p className="col-span-full py-10 text-muted-foreground">No public board profiles available yet.</p> : null}
            {(board.data?.data ?? []).slice(0, 8).map((m, i) => (
              <motion.article key={m.id}
                initial={{ opacity: 0, y: 24 }} whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, margin: "-60px" }} transition={{ duration: 0.5, delay: (i % 4) * 0.06 }}
                className="group overflow-hidden rounded-lg border border-border bg-card transition-all hover:-translate-y-1 hover:shadow-xl hover:border-brand/30">
                <div className="relative aspect-[4/5] overflow-hidden bg-muted">
                  {m.photo_url ? <img src={m.photo_url} alt={m.full_name} loading="lazy" className="h-full w-full object-cover transition-transform duration-700 group-hover:scale-105" /> : <div className="grid h-full place-items-center text-3xl font-bold text-muted-foreground">{m.full_name.split(" ").map((part) => part[0]).join("").slice(0, 2)}</div>}
                  <div className="absolute inset-x-0 bottom-0 h-2/3 site-media-shade" />
                  <div className="absolute bottom-0 left-0 right-0 p-4 text-media-foreground">
                    <div className="text-[10px] font-bold uppercase tracking-[0.18em] text-amber">{m.section}</div>
                    <h3 className="mt-1 text-base font-bold leading-tight">{m.full_name}</h3>
                    <p className="text-xs text-brand-foreground/80">{m.role_title}</p>
                  </div>
                </div>
              </motion.article>
            ))}
          </div>
        </div>
      </section>

      {/* UPCOMING EVENTS */}
      {upcoming.length > 0 && (<section className="mx-auto max-w-7xl px-6 py-24 md:px-8">
        <motion.div initial={{ opacity: 0, y: 16 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }} transition={{ duration: 0.5 }}
          className="mb-12 flex flex-wrap items-end justify-between gap-4">
          <div>
            <span className="text-[11px] font-bold uppercase tracking-[0.22em] text-brand">School calendar</span>
            <h2 className="mt-3 text-4xl font-extrabold tracking-tight md:text-5xl">Coming up next in school.</h2>
          </div>
          <Link to="/book" className="inline-flex items-center gap-1 text-sm font-semibold hover:text-brand transition-colors">
            Request coverage <ArrowUpRight className="h-4 w-4" />
          </Link>
        </motion.div>
        <div className="grid gap-5 md:grid-cols-2">
          {upcoming.map((e, i) => {
            const d = new Date(e.event_date);
            return (
              <motion.article key={e.id} initial={{ opacity: 0, y: 24 }} whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, margin: "-60px" }} transition={{ duration: 0.5, delay: (i % 2) * 0.08 }}
                className="group flex items-stretch gap-5 rounded-lg border border-border bg-card p-6 transition-all hover:-translate-y-0.5 hover:border-brand/40 hover:shadow-lg">
                <div className="flex w-20 shrink-0 flex-col items-center justify-center rounded-xl bg-brand text-brand-foreground">
                  <div className="text-[10px] font-bold uppercase tracking-[0.18em] opacity-90">{d.toLocaleDateString("en", { month: "short" })}</div>
                  <div className="font-display text-3xl font-extrabold leading-none">{d.getDate()}</div>
                  <div className="text-[10px] font-medium opacity-90">{d.getFullYear()}</div>
                </div>
                <div className="min-w-0 flex-1">
                  <span className="rounded-full bg-muted px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-widest text-muted-foreground">{e.category}</span>
                  <h3 className="mt-2 text-lg font-bold leading-tight">{e.name}</h3>
                  <p className="mt-1.5 line-clamp-2 text-sm text-muted-foreground">{e.description}</p>
                  <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-muted-foreground">
                    <span className="inline-flex items-center gap-1.5"><MapPin className="h-3.5 w-3.5" /> {e.location}</span>
                    <span className="inline-flex items-center gap-1.5"><Calendar className="h-3.5 w-3.5" /> {d.toLocaleDateString("en", { weekday: "long" })}</span>
                  </div>
                </div>
              </motion.article>
            );
          })}
        </div>
      </section>)}

      {/* CTA */}
      <section className="relative overflow-hidden border-t border-border">
        <div className="absolute inset-0 bg-surface" />
        <div className="relative mx-auto max-w-5xl px-6 py-16 text-center text-foreground md:px-8">
          <h2 className="text-4xl font-extrabold leading-tight tracking-tight md:text-5xl">Got an event we should cover?</h2>
          <p className="mx-auto mt-4 max-w-xl text-muted-foreground">Tell us when, where and what — the unit takes it from there.</p>
          <div className="mt-8 flex flex-wrap justify-center gap-3">
            <Link to="/book" className="inline-flex items-center gap-2 rounded-full bg-card px-7 py-3.5 text-sm font-semibold text-brand hover:bg-card/90 transition-colors">
              Book coverage <ArrowUpRight className="h-4 w-4" />
            </Link>
            <Link to="/contact" className="inline-flex items-center gap-2 rounded-full border border-border px-7 py-3.5 text-sm font-semibold text-brand-foreground hover:bg-card/10 transition-colors">
              Contact the unit
            </Link>
          </div>
        </div>
      </section>
    </SiteShell>
  );
}
