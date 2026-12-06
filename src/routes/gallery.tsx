import { createFileRoute, Link } from "@tanstack/react-router";
import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { SiteShell, PageHeader } from "@/components/site/SiteShell";
import { getGallery } from "@/lib/public-data.functions";
import { Play, X, Images, ArrowUpRight } from "lucide-react";

const TABS = [
  { key: "all", label: "All" },
  { key: "photography", label: "Photography" },
  { key: "videography", label: "Videography" },
  { key: "behind_the_scenes", label: "Behind the Scenes" },
  { key: "live_productions", label: "Live Productions" },
] as const;

export const Route = createFileRoute("/gallery")({
  head: () => ({
    meta: [
      { title: "Gallery — SCCMU" },
      { name: "description", content: "Photography, video and behind-the-scenes moments from the Sivali Central College Media Unit." },
      { property: "og:title", content: "SCCMU Gallery" },
      { property: "og:description", content: "A curated visual archive of SCCMU productions and school life." },
    ],
  }),
  component: Gallery,
});

type Item = { id: string; title: string | null; category: string; image_url: string; media_type: string | null; video_url: string | null };

function Gallery() {
  const [tab, setTab] = useState<(typeof TABS)[number]["key"]>("all");
  const [preview, setPreview] = useState<Item | null>(null);
  const { data, isLoading, isError } = useQuery({ queryKey: ["gallery"], queryFn: () => getGallery() });
  const allItems = (data?.data ?? []) as Item[];
  const items = allItems.filter((item) => tab === "all" || item.category === tab);

  return (
    <SiteShell>
      <PageHeader eyebrow="Visual archive" title="The moments we keep." intro="A selection of photographs and video from SCCMU coverage. Every item shown here has been approved for public viewing." />
      <section className="mx-auto max-w-7xl px-6 py-12 md:px-8">
        <div className="mb-10 flex flex-wrap gap-2">
          {TABS.map((item) => <button key={item.key} onClick={() => setTab(item.key)} aria-pressed={tab === item.key} className={`rounded-full border px-5 py-2.5 text-xs font-bold uppercase tracking-widest transition-colors ${tab === item.key ? "border-brand bg-brand text-white" : "border-border bg-card hover:border-brand/50"}`}>{item.label}</button>)}
        </div>

        {isLoading ? <div className="grid grid-cols-2 gap-3 md:grid-cols-4">{Array.from({ length: 8 }).map((_, index) => <div key={index} className="aspect-square animate-pulse rounded-xl bg-muted" />)}</div> : isError || data?.error ? (
          <div role="alert" className="rounded-2xl border border-border bg-card p-8 text-center text-sm text-muted-foreground">The gallery could not be loaded. Please try again later.</div>
        ) : items.length === 0 ? (
          <div className="mx-auto max-w-2xl rounded-3xl border border-dashed border-border bg-card px-8 py-14 text-center">
            <Images className="mx-auto h-9 w-9 text-brand" />
            <h2 className="mt-5 font-display text-2xl font-bold">{tab === "all" ? "The gallery is being prepared." : "No items in this collection yet."}</h2>
            <p className="mt-3 leading-7 text-muted-foreground">Approved photographs and videos will appear here as they are added by the SCCMU team. Nothing is filled with sample images or unverified event records.</p>
            <div className="mt-7 flex flex-wrap justify-center gap-3"><Link to="/projects" className="inline-flex items-center gap-2 rounded-full brand-gradient px-5 py-3 text-sm font-semibold text-white">View productions <ArrowUpRight className="h-4 w-4" /></Link><Link to="/live" className="rounded-full border border-border px-5 py-3 text-sm font-semibold hover:bg-muted">Live & replays</Link></div>
          </div>
        ) : (
          <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
            {items.map((item) => <button key={item.id} onClick={() => setPreview(item)} aria-label={`View ${item.title ?? "gallery item"}`} className="group relative aspect-square overflow-hidden rounded-xl bg-muted"><img src={item.image_url} alt={item.title ?? "SCCMU gallery item"} loading="lazy" className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105" />{item.media_type === "video" ? <span className="absolute inset-0 grid place-items-center bg-black/20 text-white"><span className="grid h-12 w-12 place-items-center rounded-full bg-white text-black"><Play className="h-5 w-5" /></span></span> : null}{item.title ? <span className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/75 to-transparent p-3 pt-8 text-left text-xs font-medium text-white">{item.title}</span> : null}</button>)}
          </div>
        )}
      </section>

      {preview ? <div className="fixed inset-0 z-50 grid place-items-center bg-black/90 p-4" onClick={() => setPreview(null)}><button className="absolute right-4 top-4 rounded-full bg-white/10 p-2 text-white" aria-label="Close preview" onClick={() => setPreview(null)}><X className="h-5 w-5" /></button><div onClick={(event) => event.stopPropagation()} className="w-full max-w-5xl">{preview.media_type === "video" && preview.video_url ? <VideoPlayer url={preview.video_url} /> : <img src={preview.image_url} alt={preview.title ?? "SCCMU media"} className="max-h-[85vh] w-full rounded-xl object-contain" />}{preview.title ? <p className="mt-3 text-center text-sm text-white/80">{preview.title}</p> : null}</div></div> : null}
    </SiteShell>
  );
}

function VideoPlayer({ url }: { url: string }) {
  const youtube = url.match(/(?:youtu\.be\/|v=|shorts\/|embed\/)([\w-]{11})/);
  return youtube ? <div className="aspect-video"><iframe className="h-full w-full" src={`https://www.youtube.com/embed/${youtube[1]}?autoplay=1`} title="SCCMU video" allow="autoplay; encrypted-media; picture-in-picture" allowFullScreen /></div> : <video src={url} controls autoPlay className="max-h-[85vh] w-full" />;
}
