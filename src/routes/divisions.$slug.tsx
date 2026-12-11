import { createFileRoute, Link, notFound } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { ArrowUpRight, Camera, Clapperboard, Radio, PenTool, Mic2, Share2, Wrench } from "lucide-react";
import { SiteShell, PageHeader } from "@/components/site/SiteShell";
import { getDivisions, getBoardMembers } from "@/lib/public-data.functions";

export const Route = createFileRoute("/divisions/$slug")({
  head: ({ params }) => ({
    meta: [
      { title: `${params.slug.replace(/_/g, " ")} — SCCMU Division` },
      { name: "description", content: `Explore the ${params.slug.replace(/_/g, " ")} team and its role in SCCMU productions.` },
          { property: "og:title", content: `${params.slug.replace(/_/g, " ")} — SCCMU Division` },
      { property: "og:description", content: `Explore the ${params.slug.replace(/_/g, " ")} team and its role in SCCMU productions.` },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
],
  }),
  component: DivisionDetail,
  notFoundComponent: () => <SiteShell><div className="mx-auto max-w-xl px-6 py-24 text-center"><h1 className="font-display text-3xl font-bold">Division not found</h1><Link to="/divisions" className="mt-6 inline-flex rounded-full brand-gradient px-5 py-3 text-sm font-semibold text-white">All divisions</Link></div></SiteShell>,
});

const DETAILS: Record<string, { icon: typeof Camera; purpose: string; responsibilities: string[] }> = {
  photography: { icon: Camera, purpose: "Build a visual record of school life through considered, timely photography.", responsibilities: ["Event and programme coverage", "Portraits and documentary photography", "Image selection and delivery"] },
  editing: { icon: PenTool, purpose: "Turn raw visual material into polished photographs and clear graphic communication.", responsibilities: ["Photo selection and retouching", "Post-production and visual consistency", "Graphic assets for approved school communication"] },
  videography: { icon: Clapperboard, purpose: "Capture and shape moving images into stories, highlights and event films.", responsibilities: ["Video recording and shot planning", "Editing and post-production", "Coordination with the streaming and graphics teams"] },
  streaming: { icon: Radio, purpose: "Bring school programmes to remote audiences through coordinated live production.", responsibilities: ["Multi-camera production planning", "Live switching and broadcast monitoring", "Coordination of camera, graphics and audio feeds"] },
  technical: { icon: Wrench, purpose: "Keep the technical side of productions prepared, connected and reliable.", responsibilities: ["Equipment preparation and setup", "Audio, video and signal-flow support", "Technical checks and production troubleshooting"] },
  announcing: { icon: Mic2, purpose: "Help audiences follow programmes through clear, confident event presentation.", responsibilities: ["Programme announcements and commentary", "Coordination with event organisers", "Clear communication during live programmes"] },
  social_media: { icon: Share2, purpose: "Share approved updates and selected work with the school community.", responsibilities: ["Preparing captions and publishing assets", "Coordinating approved announcements", "Maintaining consistent public communication"] },
};

function DivisionDetail() {
  const { slug } = Route.useParams();
  const divisions = useQuery({ queryKey: ["divisions"], queryFn: () => getDivisions() });
  const board = useQuery({ queryKey: ["board-members"], queryFn: () => getBoardMembers() });
  const division = (divisions.data?.data ?? []).find((item) => item.slug === slug);
  if (divisions.data && !division) throw notFound();
  const detail = DETAILS[slug];
  const Icon = detail?.icon ?? Camera;
  const leaders = (board.data?.data ?? []).filter((member) => member.division === slug || member.section === slug);

  return (
    <SiteShell>
      <PageHeader eyebrow="SCCMU division" title={division?.name ?? "Loading division"} intro={division?.description ?? detail?.purpose} />
      <section className="mx-auto max-w-6xl px-6 py-14 md:px-8">
        <div className="grid gap-8 md:grid-cols-[1fr_320px]">
          <div className="rounded-3xl border border-border bg-card p-7 md:p-9">
            <Icon className="h-8 w-8 text-brand" />
            <h2 className="mt-5 font-display text-2xl font-bold">What this team does</h2>
            <p className="mt-3 leading-7 text-muted-foreground">{detail?.purpose ?? "This division contributes specialist skills to SCCMU’s wider media and production work."}</p>
            <ul className="mt-6 space-y-3">{(detail?.responsibilities ?? ["Contribute specialist skills to assigned productions", "Coordinate with other divisions", "Prepare and deliver work to the agreed brief"]).map((item) => <li key={item} className="flex gap-3 text-sm leading-6"><span className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-brand" /><span>{item}</span></li>)}</ul>
          </div>
          <aside className="rounded-3xl border border-border bg-surface p-7">
            <h2 className="font-display text-xl font-bold">Part of one workflow</h2>
            <p className="mt-3 text-sm leading-7 text-muted-foreground">SCCMU productions rely on planning and teamwork across divisions. Each assignment is coordinated around the event brief, available crew and production requirements.</p>
            <Link to="/book" className="mt-6 inline-flex items-center gap-2 text-sm font-semibold text-brand hover:underline">Request coverage <ArrowUpRight className="h-4 w-4" /></Link>
          </aside>
        </div>

        <div className="mt-12">
          <div className="flex flex-wrap items-end justify-between gap-3"><div><div className="text-[10px] font-bold uppercase tracking-[0.2em] text-brand">People</div><h2 className="mt-2 font-display text-2xl font-bold">Section leadership</h2></div><Link to="/leadership" className="text-sm font-semibold hover:text-brand">Meet the unit <ArrowUpRight className="inline h-4 w-4" /></Link></div>
          {leaders.length ? <div className="mt-5 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">{leaders.map((leader) => <div key={leader.id} className="flex items-center gap-3 rounded-2xl border border-border bg-card p-4">{leader.photo_url ? <img src={leader.photo_url} alt="" className="h-12 w-12 rounded-full object-cover" /> : <div className="grid h-12 w-12 place-items-center rounded-full bg-muted font-bold">{leader.full_name.slice(0,1)}</div>}<div><div className="font-semibold">{leader.full_name}</div><div className="text-xs text-muted-foreground">{leader.role_title ?? "Section Head"}</div></div></div>)}</div> : <p className="mt-5 rounded-2xl border border-dashed border-border p-6 text-sm text-muted-foreground">Section leadership profiles will appear here when they are published in the public leadership directory.</p>}
        </div>

        <div className="mt-14 flex flex-wrap gap-3"><Link to="/divisions" className="rounded-full border border-border px-5 py-3 text-sm font-semibold hover:bg-muted">All divisions</Link><Link to="/gallery" className="rounded-full border border-border px-5 py-3 text-sm font-semibold hover:bg-muted">Explore gallery</Link></div>
      </section>
    </SiteShell>
  );
}
