import { createFileRoute } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { motion } from "framer-motion";
import { Camera, Clapperboard, Radio, PenTool, Mic2, Share2, Wrench, Target, Users, BookOpen } from "lucide-react";
import { SiteShell, PageHeader } from "@/components/site/SiteShell";
import { getSiteSettings } from "@/lib/public-data.functions";

export const Route = createFileRoute("/about")({
  head: () => ({
    meta: [
      { title: "About SCCMU — Sivali Central College Media Unit" },
      { name: "description", content: "Meet SCCMU, the student media unit of Sivali Central College. Explore its purpose, creative divisions and approach to school media production." },
      { property: "og:title", content: "About SCCMU" },
      { property: "og:description", content: "The people, craft and purpose behind the Sivali Central College Media Unit." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: About,
});

type TimelineItem = { year?: string; title?: string; body?: string };
function parseList<T>(value: unknown): T[] {
  if (Array.isArray(value)) return value as T[];
  if (typeof value === "string") {
    try { const parsed = JSON.parse(value); return Array.isArray(parsed) ? parsed : []; } catch { return []; }
  }
  return [];
}

const WORK_AREAS = [
  { icon: Camera, title: "Photography", body: "Capture school events, people and milestones in a clear visual record." },
  { icon: Clapperboard, title: "Video production", body: "Plan, record and edit video stories, highlights and event coverage." },
  { icon: Radio, title: "Live broadcasting", body: "Coordinate multi-camera production and live coverage for school programmes." },
  { icon: PenTool, title: "Editing & design", body: "Shape photographs and create visual assets that support school communication." },
  { icon: Mic2, title: "Announcing", body: "Support event presentation, commentary and clear communication with audiences." },
  { icon: Share2, title: "Social media", body: "Prepare and publish approved updates and selected work for the school community." },
  { icon: Wrench, title: "Technical operations", body: "Support the equipment, signal flow and production systems behind each assignment." },
];

function About() {
  const settings = useQuery({ queryKey: ["site-settings"], queryFn: () => getSiteSettings() });
  const s = settings.data;
  const timeline = parseList<TimelineItem>(s?.about_timeline);
  const milestones = parseList<string>(s?.about_milestones);

  return (
    <SiteShell>
      <PageHeader
        eyebrow={s?.about_eyebrow ?? "WHO WE ARE"}
        title={s?.about_title ?? "STUDENT VOICES. PROFESSIONAL CRAFT."}
        intro={s?.about_intro ?? "SCCMU is the student media unit of Sivali Central College, Ratnapura. We document school life and support its events through photography, video, live broadcasting, design and communication."}
      />

      <section className="mx-auto grid max-w-7xl gap-10 px-6 py-16 md:grid-cols-[1.15fr_.85fr] md:px-8 md:py-24">
        <div>
          <div className="text-[11px] font-bold uppercase tracking-[0.22em] text-brand">Our purpose</div>
          <h2 className="mt-3 max-w-2xl font-display text-3xl font-extrabold tracking-tight md:text-4xl">More than recording an event. Preserving the moments that matter.</h2>
          <p className="mt-6 text-base leading-8 text-muted-foreground">
            From preparation to the final delivery, SCCMU brings creative and technical roles together to help school programmes reach their audiences and remain part of the school’s visual history.
          </p>
          <p className="mt-4 text-base leading-8 text-muted-foreground">
            The unit is also a place to learn by doing. Members develop practical skills, work in teams, take responsibility for assignments and build confidence through real productions.
          </p>
        </div>
        <div className="rounded-3xl border border-border bg-card p-7 md:p-9">
          <Target className="h-7 w-7 text-brand" />
          <h3 className="mt-5 font-display text-xl font-bold">Our commitment</h3>
          <p className="mt-3 leading-7 text-muted-foreground">Create with care. Work as one team. Represent the school responsibly. Deliver media that is useful, respectful and worth keeping.</p>
          <div className="mt-7 grid grid-cols-2 gap-3">
            <div className="rounded-2xl bg-muted/70 p-4"><Users className="h-5 w-5 text-brand" /><div className="mt-3 text-sm font-semibold">Teamwork</div><div className="mt-1 text-xs text-muted-foreground">Shared responsibility</div></div>
            <div className="rounded-2xl bg-muted/70 p-4"><BookOpen className="h-5 w-5 text-brand" /><div className="mt-3 text-sm font-semibold">Learning</div><div className="mt-1 text-xs text-muted-foreground">Skills through practice</div></div>
          </div>
        </div>
      </section>

      <section className="border-y border-border bg-surface py-20">
        <div className="mx-auto max-w-7xl px-6 md:px-8">
          <div className="max-w-2xl">
            <div className="text-[11px] font-bold uppercase tracking-[0.22em] text-brand">What we do</div>
            <h2 className="mt-3 font-display text-3xl font-extrabold tracking-tight md:text-4xl">Seven specialist areas. One production team.</h2>
            <p className="mt-4 leading-7 text-muted-foreground">Each area contributes a different part of the workflow. The best results come from planning and collaboration across the unit.</p>
          </div>
          <div className="mt-10 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {WORK_AREAS.map((item, index) => (
              <motion.article key={item.title} initial={{ opacity: 0, y: 16 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }} transition={{ duration: .35, delay: (index % 3) * .05 }} className="rounded-2xl border border-border bg-card p-6">
                <item.icon className="h-6 w-6 text-brand" />
                <h3 className="mt-4 font-display text-lg font-bold">{item.title}</h3>
                <p className="mt-2 text-sm leading-6 text-muted-foreground">{item.body}</p>
              </motion.article>
            ))}
          </div>
        </div>
      </section>

      {s?.about_history ? (
        <section className="mx-auto max-w-4xl px-6 py-16 md:px-8">
          <h2 className="mb-6 text-[11px] font-bold uppercase tracking-[0.22em] text-brand">Our history</h2>
          <div className="space-y-5 text-base leading-relaxed text-foreground/80">
            {s.about_history.split(/\n{2,}/).map((para: string, i: number) => <p key={i}>{para}</p>)}
          </div>
        </section>
      ) : null}

      {timeline.length > 0 ? (
        <section className="mx-auto max-w-5xl px-6 pb-20 md:px-8">
          <h2 className="mb-10 text-[11px] font-bold uppercase tracking-[0.22em] text-brand">Our timeline</h2>
          <div className="space-y-10">
            {timeline.map((item, index) => (
              <motion.div key={index} initial={{ opacity: 0, y: 20 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }} transition={{ duration: .4 }} className="grid gap-4 border-b border-border pb-8 last:border-0 md:grid-cols-[140px_1fr]">
                <div className="font-display text-3xl font-extrabold text-brand">{item.year}</div>
                <div><h3 className="font-bold">{item.title}</h3><p className="mt-2 leading-7 text-muted-foreground">{item.body}</p></div>
              </motion.div>
            ))}
          </div>
        </section>
      ) : null}

      {milestones.length > 0 ? (
        <section className="border-y border-border bg-card py-20">
          <div className="mx-auto max-w-5xl px-6 md:px-8">
            <h2 className="mb-8 text-[11px] font-bold uppercase tracking-[0.22em] text-brand">Milestones</h2>
            <ul className="grid gap-4 sm:grid-cols-2">{milestones.map((milestone, index) => <li key={index} className="rounded-2xl border border-border bg-background p-6 text-sm font-medium">{milestone}</li>)}</ul>
          </div>
        </section>
      ) : null}
    </SiteShell>
  );
}
