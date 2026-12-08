import type { ErrorComponentProps } from "@tanstack/react-router";
import { createFileRoute, Link, useRouter } from "@tanstack/react-router";
import { useEffect } from "react";
import { useQuery } from "@tanstack/react-query";
import { motion, useReducedMotion } from "framer-motion";
import { ArrowUpRight, Calendar, MapPin } from "lucide-react";
import { SiteShell } from "@/components/site/SiteShell";
import { Button } from "@/components/ui/button";
import { AnimatedNumber } from "@/components/ui/AnimatedNumber";
import { getProjects, getSiteStats, getBoardMembers, getUpcomingEvents, getSiteSettings } from "@/lib/public-data.functions";
import { reportLovableError } from "@/lib/lovable-error-reporting";

export const Route = createFileRoute("/")({
  head: () => ({ meta: [
    { title: "SCCMU — Sivali Central College Media Unit" },
    { name: "description", content: "Student-run media team of Sivali Central College. Photography, video, live broadcast and storytelling for every school event." },
    { property: "og:title", content: "SCCMU — Sivali Central College Media Unit" },
    { property: "og:description", content: "Student-run media team of Sivali Central College." },
  ] }),
  errorComponent: HomeError,
  notFoundComponent: () => <SiteShell><div className="p-20 text-center">Not found.</div></SiteShell>,
  component: Home,
});

function HomeError({ error: rawError, reset }: ErrorComponentProps) {
  const error = rawError as Error;
  const router = useRouter();
  useEffect(() => { reportLovableError(error, { boundary: "home" }); }, [error]);
  return <SiteShell><div className="mx-auto max-w-2xl px-6 py-32 text-center"><h1 className="text-4xl font-bold">Something went wrong</h1><Button variant="brand" onClick={() => { router.invalidate(); reset(); }} className="mt-8">Try again</Button></div></SiteShell>;
}

function Home() {
  const stats = useQuery({ queryKey: ["site-stats"], queryFn: () => getSiteStats() });
  const projects = useQuery({ queryKey: ["projects"], queryFn: () => getProjects() });
  const board = useQuery({ queryKey: ["board-members"], queryFn: () => getBoardMembers() });
  const events = useQuery({ queryKey: ["upcoming-events"], queryFn: () => getUpcomingEvents() });
  const settings = useQuery({ queryKey: ["site-settings"], queryFn: () => getSiteSettings() });
  const reduceMotion = useReducedMotion();

  const s = stats.data;
  const featured = (projects.data?.data ?? []).filter((project) => project.is_featured).slice(0, 6);
  const projectsList = featured.length > 0 ? featured : (projects.data?.data ?? []).slice(0, 6);
  const leadProject = projectsList[0];
  const upcoming = (events.data?.data ?? []).slice(0, 4);
  const heroTitle = settings.data?.hero_title ?? "Capturing moments. Creating impact.";
  const heroSub = settings.data?.hero_subtitle ?? "SCCMU is the media force behind the events, stories and achievements of Sivali Central College.";
  const heroEyebrow = settings.data?.hero_eyebrow ?? "Sivali Central College · Media Unit";
  const heroCtaLabel = settings.data?.hero_cta_label ?? "Explore productions";
  const configuredHeroHref = settings.data?.hero_cta_href;
  const heroCtaHref = typeof configuredHeroHref === "string" && configuredHeroHref.startsWith("/") && !configuredHeroHref.startsWith("//") ? configuredHeroHref : "/projects";
  const liveStats = s ? [
    { label: "Events covered", value: s.events_covered ?? 0, suffix: "+" },
    { label: "Photos captured", value: s.photos_captured ?? 0, suffix: "+" },
    { label: "Videos produced", value: s.videos_produced ?? 0, suffix: "" },
    { label: "Live streams", value: s.live_streams ?? 0, suffix: "+" },
    { label: "Members", value: s.total_members ?? 0, suffix: "" },
    { label: "Active members", value: s.active_members ?? 0, suffix: "" },
  ] : [];

  return (
    <SiteShell>
      <section className="home-hero border-b border-border">
        <div className="home-hero-layout mx-auto max-w-[88rem] px-5 sm:px-8 lg:px-12">
          <motion.div initial={reduceMotion ? false : { opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: .35 }} className="min-w-0">
            <div className="site-eyebrow max-w-full"><span className="break-words">{heroEyebrow}</span></div>
            <h1 className="home-hero-title">{heroTitle}</h1>
            <p className="home-hero-subtitle">{settings.isLoading ? "The student media team behind the events, stories and achievements of Sivali Central College." : heroSub}</p>
            <div className="home-hero-actions">
              <a href={heroCtaHref} className="home-button home-button-primary group">{heroCtaLabel}<ArrowUpRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5" /></a>
              <Link to="/book" className="home-button home-button-secondary">Request coverage <Calendar className="h-4 w-4" /></Link>
            </div>
            <div className="home-hero-disciplines" aria-label="SCCMU production areas"><span><b>01</b> Photography</span><span><b>02</b> Film</span><span><b>03</b> Live production</span></div>
          </motion.div>

          <motion.aside initial={reduceMotion ? false : { opacity: 0, x: 12 }} animate={{ opacity: 1, x: 0 }} transition={{ duration: .4, delay: reduceMotion ? 0 : .08 }} className="home-hero-visual" aria-label="SCCMU production showcase">
            <figure className="home-production-frame">
              <div className="home-frame-header"><span>SCCMU / Production</span><span>Ratnapura, Sri Lanka</span></div>
              <div className="home-frame-media">
                {leadProject?.cover_image ? <><img src={leadProject.cover_image} alt={leadProject.title} /><figcaption className="home-frame-caption"><small>Selected production</small><strong>{leadProject.title}</strong></figcaption></> : <div className="home-frame-fallback"><div className="home-frame-monogram">SCC<span>MU</span></div><div><p className="text-xs uppercase tracking-[0.16em] text-media-muted">Sivali Central College</p><p className="mt-2 font-display text-xl font-semibold">Photography · Film · Live production</p></div></div>}
              </div>
              <div className="home-frame-footer"><span>Student media unit</span><span>Behind every school story</span></div>
            </figure>
          </motion.aside>
        </div>
      </section>

      {s && <section className="home-stats" aria-label="SCCMU statistics"><div className="home-stats-grid mx-auto max-w-[88rem]">{liveStats.map((stat) => <div key={stat.label} className="home-stat"><div className="home-stat-value"><AnimatedNumber value={stat.value} suffix={stat.suffix} /></div><div className="home-stat-label">{stat.label}</div></div>)}</div></section>}

      <section className="site-section mx-auto max-w-[88rem] px-6 md:px-8 lg:px-12">
        <div className="site-section-heading"><div><span className="site-eyebrow">Selected work</span><h2 className="mt-4 text-3xl font-bold tracking-[-.04em] md:text-5xl">Featured productions.</h2></div><Link to="/projects" className="site-text-link">All projects <ArrowUpRight className="h-4 w-4" /></Link></div>
        {projects.isLoading ? <p role="status" className="border-y border-border py-10 text-muted-foreground">Loading productions…</p> : projects.isError || projects.data?.error ? <p role="alert" className="border-y border-border py-10 text-muted-foreground">Productions could not be loaded right now.</p> : projectsList.length === 0 ? <p className="border-y border-border py-10 text-muted-foreground">No published productions yet.</p> : null}
        <div className="home-project-grid">
          {projectsList.map((project, index) => (
            <motion.article key={project.id} initial={reduceMotion ? false : { opacity: 0, y: 16 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true, margin: "-60px" }} transition={{ duration: .35 }} className={`home-project ${index === 0 ? "is-lead" : ""}`}>
              <Link to="/projects/$slug" params={{ slug: project.slug }} className="group block">
                <div className="home-project-image">{project.cover_image ? <img src={project.cover_image} alt={project.title} loading="lazy" /> : <div className="grid h-full place-items-center p-6 text-center text-sm text-muted-foreground">{project.title}</div>}</div>
                <div className="home-project-body"><span className="text-[11px] font-semibold uppercase tracking-[0.12em] text-brand">{project.is_featured ? "Featured production" : "SCCMU production"}</span><h3 className="home-project-title">{project.title}</h3><p className="home-project-summary">{project.summary}</p><span className="site-text-link mt-2">View project <ArrowUpRight className="h-3.5 w-3.5" /></span></div>
              </Link>
            </motion.article>
          ))}
        </div>
      </section>

      <section className="home-board-section">
        <div className="site-section mx-auto max-w-[88rem] px-6 md:px-8 lg:px-12">
          <div className="site-section-heading"><div><span className="site-eyebrow">Leadership</span><h2 className="mt-4 text-3xl font-bold tracking-[-.04em] md:text-5xl">The people behind the work.</h2><p className="mt-4 max-w-xl leading-7 text-muted-foreground">Teachers in charge, the executive board and section heads guiding the unit.</p></div><Link to="/leadership" className="site-text-link">Meet the members <ArrowUpRight className="h-4 w-4" /></Link></div>
          {board.isLoading ? <p role="status" className="py-8 text-muted-foreground">Loading leadership…</p> : board.isError || board.data?.error ? <p role="alert" className="py-8 text-muted-foreground">Leadership could not be loaded right now.</p> : !board.data?.data?.length ? <p className="border-y border-border py-10 text-muted-foreground">No public board profiles available yet.</p> : null}
          <div className="home-board-grid">
            {(board.data?.data ?? []).slice(0, 8).map((member) => <article key={member.id} className="home-board-card min-w-0"><div className="home-board-image">{member.photo_url ? <img src={member.photo_url} alt={member.full_name} loading="lazy" /> : <div className="home-board-initials">{member.full_name.split(" ").map((part) => part[0]).join("").slice(0, 2)}</div>}</div><div className="home-board-body"><p className="text-[11px] font-semibold uppercase tracking-[0.12em] text-brand">{member.section}</p><h3 className="mt-1.5 font-display text-base font-semibold">{member.full_name}</h3><p className="mt-1 text-sm text-muted-foreground">{member.role_title}</p></div></article>)}
          </div>
        </div>
      </section>

      {upcoming.length > 0 && <section className="site-section mx-auto max-w-[88rem] px-6 md:px-8 lg:px-12"><div className="site-section-heading"><div><span className="site-eyebrow">School calendar</span><h2 className="mt-4 text-3xl font-bold md:text-5xl">Coming up next.</h2></div><Link to="/book" className="site-text-link">Request coverage <ArrowUpRight className="h-4 w-4" /></Link></div><div className="home-event-list">{upcoming.map((event) => { const date = new Date(event.event_date); return <article key={event.id} className="home-event"><div className="home-event-date"><strong>{date.getDate()}</strong><span>{date.toLocaleDateString("en", { month: "short", year: "numeric" })}</span></div><div className="min-w-0"><span className="text-[11px] font-semibold uppercase tracking-[0.12em] text-muted-foreground">{event.category}</span><h3 className="mt-2 font-display text-xl font-semibold">{event.name}</h3><p className="mt-2 line-clamp-2 text-sm leading-6 text-muted-foreground">{event.description}</p><div className="mt-3 flex flex-wrap gap-x-5 gap-y-2 text-xs text-muted-foreground"><span className="inline-flex items-center gap-1.5"><MapPin className="h-3.5 w-3.5" />{event.location}</span><span className="inline-flex items-center gap-1.5"><Calendar className="h-3.5 w-3.5" />{date.toLocaleDateString("en", { weekday: "long" })}</span></div></div></article>; })}</div></section>}

      <section className="home-cta"><div className="home-cta-inner mx-auto max-w-[88rem] px-6 md:px-8 lg:px-12"><div><span className="text-xs font-semibold uppercase tracking-[0.14em] text-amber">Coverage requests</span><h2 className="mt-4 max-w-2xl text-3xl font-bold tracking-[-.04em] md:text-5xl">Got an event we should cover?</h2><p className="mt-4 max-w-xl leading-7">Tell us when, where and what — the unit takes it from there.</p></div><div className="home-cta-actions flex flex-wrap gap-3"><Link to="/book" className="home-button home-button-primary">Book coverage <ArrowUpRight className="h-4 w-4" /></Link><Link to="/contact" className="home-button home-cta-secondary">Contact the unit</Link></div></div></section>
    </SiteShell>
  );
}
