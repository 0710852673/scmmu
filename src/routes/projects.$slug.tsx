import { createFileRoute, Link, notFound } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { CalendarDays, ArrowLeft } from "lucide-react";
import { SiteShell, PageHeader } from "@/components/site/SiteShell";
import { getProjects } from "@/lib/public-data.functions";

export const Route = createFileRoute("/projects/$slug")({
  head: ({ params }) => ({
    meta: [
      { title: `${params.slug.replace(/-/g, " ")} — SCCMU Production` },
      { name: "description", content: `Published production by the Sivali Central College Media Unit: ${params.slug.replace(/-/g, " ")}.` },
          { property: "og:title", content: `${params.slug.replace(/-/g, " ")} — SCCMU Production` },
      { property: "og:description", content: `Published production by the Sivali Central College Media Unit: ${params.slug.replace(/-/g, " ")}.` },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
],
  }),
  component: ProjectDetail,
  errorComponent: ({ error }) => <SiteShell><div className="mx-auto max-w-xl px-6 py-24 text-center text-muted-foreground">{(error as Error).message}</div></SiteShell>,
  notFoundComponent: () => <SiteShell><div className="mx-auto max-w-xl px-6 py-24 text-center"><h1 className="font-display text-3xl font-bold">Project not found</h1><p className="mt-3 text-muted-foreground">This production may be unpublished or the link may be incorrect.</p><Link to="/projects" className="mt-6 inline-flex rounded-full brand-gradient px-5 py-3 text-sm font-semibold text-white">Back to projects</Link></div></SiteShell>,
});

function ProjectDetail() {
  const { slug } = Route.useParams();
  const { data, isLoading, isError } = useQuery({ queryKey: ["projects"], queryFn: () => getProjects() });
  const project = (data?.data ?? []).find((item) => item.slug === slug);

  if (data && !data.error && !project) throw notFound();

  return (
    <SiteShell>
      {isLoading ? <div className="mx-auto max-w-5xl px-6 py-28"><div className="h-12 w-2/3 animate-pulse rounded bg-muted" /><div className="mt-8 aspect-video animate-pulse rounded-2xl bg-muted" /></div> : isError || data?.error ? (
        <div role="alert" className="mx-auto max-w-xl px-6 py-24 text-center text-muted-foreground">This project could not be loaded. Please try again later.</div>
      ) : project ? (
        <>
          <PageHeader eyebrow="SCCMU production" title={project.title} intro={project.summary ?? "A published project from the Sivali Central College Media Unit."} />
          <section className="mx-auto max-w-6xl px-6 py-14 md:px-8">
            {project.cover_image ? <img src={project.cover_image} alt={project.title} className="max-h-[680px] w-full rounded-3xl border border-border object-cover" /> : <div className="grid aspect-video place-items-center rounded-3xl border border-border bg-muted px-6 text-center font-display text-2xl font-bold">{project.title}</div>}
            <div className="mt-10 flex flex-wrap items-center gap-3 text-sm text-muted-foreground">
              <CalendarDays className="h-4 w-4 text-brand" />
              <span>{project.event_date ? new Date(project.event_date).toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric" }) : "Date not listed"}</span>
            </div>
            <div className="mt-12 grid gap-10 md:grid-cols-[1fr_280px]">
              <div><h2 className="font-display text-2xl font-bold">About this production</h2><p className="mt-4 leading-8 text-muted-foreground">{project.summary ?? "This project is part of the SCCMU production archive."}</p></div>
              <aside className="rounded-2xl border border-border bg-card p-6"><div className="text-[10px] font-bold uppercase tracking-[0.18em] text-brand">Produced by</div><div className="mt-2 font-semibold">Sivali Central College Media Unit</div><p className="mt-3 text-sm leading-6 text-muted-foreground">A collaborative production involving the unit’s creative and technical teams.</p></aside>
            </div>
            <Link to="/projects" className="mt-12 inline-flex items-center gap-2 text-sm font-semibold hover:text-brand"><ArrowLeft className="h-4 w-4" /> All projects</Link>
          </section>
        </>
      ) : null}
    </SiteShell>
  );
}
