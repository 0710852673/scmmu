import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { ArrowUpRight, Clapperboard } from "lucide-react";
import { SiteShell, PageHeader } from "@/components/site/SiteShell";
import { getProjects } from "@/lib/public-data.functions";

export const Route = createFileRoute("/projects/")({
  head: () => ({
    meta: [
      { title: "Projects & Productions — SCCMU" },
      { name: "description", content: "Explore published photography, video and live broadcast productions by the Sivali Central College Media Unit." },
      { property: "og:title", content: "SCCMU Projects & Productions" },
      { property: "og:description", content: "Selected work from the student media team at Sivali Central College." },
          { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
],
  }),
  component: Projects,
});

function Projects() {
  const { data, isLoading, isError } = useQuery({ queryKey: ["projects"], queryFn: () => getProjects() });
  const list = data?.data ?? [];

  return (
    <SiteShell>
      <PageHeader eyebrow="Selected work" title="Projects & productions." intro="A record of the stories, events and broadcasts brought together by SCCMU. Each project is published here after it has been reviewed and approved." />
      <section className="mx-auto max-w-7xl px-6 py-16 md:px-8 md:py-20">
        {isLoading ? (
          <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">{Array.from({ length: 3 }).map((_, index) => <div key={index} className="aspect-[4/3] animate-pulse rounded-2xl bg-muted" />)}</div>
        ) : isError || data?.error ? (
          <div role="alert" className="border-y border-border py-10 text-center text-sm text-muted-foreground">Projects could not be loaded right now. Please refresh the page later.</div>
        ) : list.length === 0 ? (
          <div className="mx-auto max-w-2xl border-y border-border px-4 py-14 text-center">
            <Clapperboard className="mx-auto h-9 w-9 text-brand" />
            <h2 className="mt-5 font-display text-2xl font-bold">The next production will appear here.</h2>
            <p className="mt-3 leading-7 text-muted-foreground">SCCMU’s published projects are being organised for this archive. In the meantime, explore the visual gallery or visit the live and replay page.</p>
            <div className="mt-7 flex flex-wrap justify-center gap-3">
              <Link to="/gallery" className="inline-flex items-center gap-2 rounded-full brand-gradient px-5 py-3 text-sm font-semibold text-white">Explore gallery <ArrowUpRight className="h-4 w-4" /></Link>
              <Link to="/live" className="inline-flex items-center gap-2 rounded-full border border-border px-5 py-3 text-sm font-semibold hover:bg-muted">Live & replays</Link>
            </div>
          </div>
        ) : (
          <div className="grid gap-7 sm:grid-cols-2 lg:grid-cols-3">
            {list.map((project) => (
              <Link key={project.id} to="/projects/$slug" params={{ slug: project.slug }} className="site-editorial-card group overflow-hidden border border-border bg-card transition-colors">
                <div className="relative aspect-[4/3] overflow-hidden bg-muted">
                  {project.cover_image ? <img src={project.cover_image} alt={project.title} loading="lazy" className="h-full w-full object-cover transition-transform duration-700 group-hover:scale-105" /> : <div className="grid h-full place-items-center px-5 text-center font-display text-lg font-bold text-muted-foreground">{project.title}</div>}
                </div>
                <div className="p-6">
                  <div className="text-[10px] font-bold uppercase tracking-[0.18em] text-brand">SCCMU production</div>
                  <h2 className="mt-2 font-display text-xl font-bold tracking-tight group-hover:text-brand">{project.title}</h2>
                  {project.summary ? <p className="mt-2 line-clamp-3 text-sm leading-6 text-muted-foreground">{project.summary}</p> : null}
                  <div className="mt-5 flex items-center justify-between text-xs text-muted-foreground">
                    <span>{project.event_date ? new Date(project.event_date).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" }) : "Production archive"}</span>
                    <span className="inline-flex items-center gap-1 font-semibold text-foreground">View project <ArrowUpRight className="h-3.5 w-3.5" /></span>
                  </div>
                </div>
              </Link>
            ))}
          </div>
        )}
      </section>
    </SiteShell>
  );
}
