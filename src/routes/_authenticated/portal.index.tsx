import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { PortalPage, Stat, Empty, Card, SectionTitle, RoleBadge } from "@/components/portal/PortalUI";
import {
  ClipboardCheck, Calendar, Trophy, Award, Megaphone, Users,
  BookmarkCheck, Mail, ArrowUpRight, ExternalLink,
  Wallet, History, ShieldAlert, FileSpreadsheet, UsersRound,
} from "lucide-react";
import { canAccessPortalModule } from "@/lib/portal-modules";

export const Route = createFileRoute("/_authenticated/portal/")({
  head: () => ({ meta: [
    { title: "Member Dashboard · SCCMU Portal" },
    { name: "description", content: "SCCMU member dashboard, notices and portal shortcuts." },
    { property: "og:title", content: "Member Dashboard · SCCMU Portal" },
    { property: "og:description", content: "SCCMU member dashboard, notices and portal shortcuts." },
    { property: "og:type", content: "website" },
    { name: "twitter:card", content: "summary" },
  ] }),
  component: Dashboard,
});

function Dashboard() {
  const { user } = Route.useRouteContext();

  const { data: profile } = useQuery({
    queryKey: ["profile", user.id],
    queryFn: async () => {
      const { data } = await supabase.from("profiles").select("*").eq("id", user.id).maybeSingle();
      return data;
    },
  });

  const { data: roles } = useQuery({
    queryKey: ["my-roles", user.id],
    queryFn: async () => {
      const { data } = await supabase.from("user_roles").select("role").eq("user_id", user.id);
      return (data ?? []).map((r) => r.role as string);
    },
  });

  const isAdmin = roles?.includes("administrator");
  const isTic = !isAdmin && roles?.includes("tic");
  const isHead = !isAdmin && !isTic && roles?.some((r) => ["section_head", "executive_board"].includes(r));
  const isStaff = !!(isAdmin || isTic || isHead);
  const tier: "Administrator" | "TIC" | "Head / Board" | "Member" =
    isAdmin ? "Administrator" : isTic ? "TIC" : isHead ? "Head / Board" : "Member";

  const { data: stats } = useQuery({
    queryKey: ["dash-stats", user.id],
    enabled: !isTic, // TIC doesn't compete with members
    queryFn: async () => {
      const [att, pts, events, ach] = await Promise.all([
        supabase.from("attendance").select("*", { count: "exact", head: true }).eq("user_id", user.id),
        supabase.from("points_log").select("points").eq("user_id", user.id),
        supabase.from("event_participants").select("*", { count: "exact", head: true }).eq("user_id", user.id).eq("status", "approved"),
        supabase.from("member_achievements").select("*", { count: "exact", head: true }).eq("user_id", user.id),
      ]);
      const totalPts = (pts.data ?? []).reduce((s, r) => s + (r.points ?? 0), 0);
      return {
        attendance: att.count ?? 0,
        points: totalPts,
        events: events.count ?? 0,
        achievements: ach.count ?? 0,
      };
    },
  });

  const { data: staffStats } = useQuery({
    queryKey: ["staff-stats"],
    enabled: isStaff,
    queryFn: async () => {
      const [members, bookings, msgs, events] = await Promise.all([
        supabase.from("profiles").select("*", { count: "exact", head: true }),
        supabase.from("bookings").select("*", { count: "exact", head: true }).eq("status", "new"),
        supabase.from("contact_messages").select("*", { count: "exact", head: true }).eq("handled", false),
        supabase.from("events").select("*", { count: "exact", head: true }),
      ]);
      return {
        members: members.count ?? 0,
        pendingBookings: bookings.count ?? 0,
        unreadMessages: msgs.count ?? 0,
        events: events.count ?? 0,
      };
    },
  });

  const { data: pendingContribs } = useQuery({
    queryKey: ["pending-contribs"],
    enabled: isStaff,
    queryFn: async () => {
      const { data } = await supabase
        .from("contributions")
        .select("id,kind,division,note,created_at,user_id,status")
        .eq("status", "pending")
        .order("created_at", { ascending: false })
        .limit(8);
      return data ?? [];
    },
  });

  async function approveContribution(id: string) {
    await supabase.from("contributions").update({ status: "approved" }).eq("id", id);
    // The DB trigger awards points automatically.
    window.location.reload();
  }
  async function rejectContribution(id: string) {
    await supabase.from("contributions").update({ status: "rejected" }).eq("id", id);
    window.location.reload();
  }

  const { data: announcements } = useQuery({
    queryKey: ["recent-announcements"],
    queryFn: async () => {
      const { data } = await supabase
        .from("announcements")
        .select("id,title,body,created_at,pinned")
        .order("pinned", { ascending: false })
        .order("created_at", { ascending: false })
        .limit(4);
      return data ?? [];
    },
  });

  const firstName = profile?.full_name ? profile.full_name.split(" ")[0] : "there";

  return (
    <PortalPage
      eyebrow="Portal"
      title={`Welcome back, ${firstName}.`}
      action={<RoleBadge role={tier} />}
    >
      {/* MEMBER STATS — hidden for TIC (not competing) */}
      {!isStaff && (
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-10">
          <Stat label="Total points" value={stats?.points ?? "—"} icon={Trophy} tone="brand" />
          <Stat label="Meetings attended" value={stats?.attendance ?? "—"} icon={ClipboardCheck} tone="info" />
          <Stat label="Events" value={stats?.events ?? "—"} icon={Calendar} tone="success" />
          <Stat label="Achievements" value={stats?.achievements ?? "—"} icon={Award} />
        </div>
      )}

      {/* ROLE-AWARE OPERATIONS COMMAND CENTER */}
      {isStaff && staffStats && (
        <section className="portal-command-center mb-10 space-y-5">
          <div className="portal-command-banner flex flex-wrap items-end justify-between gap-4 rounded-2xl border p-5 md:p-7">
            <div>
              <div className="mb-2 text-[10px] font-bold uppercase tracking-[0.2em] text-brand">SCCMU OPERATIONS</div>
              <h2 className="font-display text-xl font-bold tracking-tight md:text-2xl">
                {isAdmin ? "Administrator command center" : isTic ? "TIC operations" : "Board workspace"}
              </h2>
              <p className="mt-1.5 max-w-xl text-sm text-muted-foreground">A clear view of the unit, with the work that needs attention first.</p>
            </div>
            <div className="rounded-xl border border-border/70 bg-background/45 px-4 py-2.5 text-right backdrop-blur">
              <div className="text-[9px] font-bold uppercase tracking-[0.18em] text-muted-foreground">Today</div>
              <div className="mt-0.5 text-sm font-semibold">{new Date().toLocaleDateString("en-LK", { weekday: "short", day: "numeric", month: "short", year: "numeric" })}</div>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3 lg:grid-cols-4 lg:gap-4">
            <Stat label="Total members" value={staffStats.members} icon={Users} tone="brand" />
            <Stat label="Pending bookings" value={staffStats.pendingBookings} icon={BookmarkCheck} tone="info" />
            <Stat label="Unread messages" value={staffStats.unreadMessages} icon={Mail} />
            <Stat label="Events in calendar" value={staffStats.events} icon={Calendar} tone="success" />
          </div>

          <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
            <QuickLink to="/portal/admin/bookings" icon={BookmarkCheck} label="Review bookings" sub="Approve incoming coverage" />
            <QuickLink to="/portal/admin/messages" icon={Mail} label="Open messages" sub="Respond to enquiries" />
            <QuickLink to="/portal/admin/members" icon={Users} label="Manage members" sub="Profiles and membership" />
            <QuickLink to="/portal/announcements" icon={Megaphone} label="Publish update" sub="Share unit announcements" />
          </div>

          {(isAdmin || canAccessPortalModule(roles, "/portal/admin/revisions") || canAccessPortalModule(roles, "/portal/admin/leadership-history") || canAccessPortalModule(roles, "/portal/admin/reports") || canAccessPortalModule(roles, "/portal/admin/incidents")) && (
            <div className="portal-glass-card rounded-2xl border p-4 md:p-5">
              <div className="mb-3 flex items-center justify-between gap-3">
                <div>
                  <h3 className="font-display text-sm font-bold">Management & oversight</h3>
                  <p className="mt-0.5 text-xs text-muted-foreground">Records, governance and operational visibility</p>
                </div>
                <ShieldAlert className="h-4 w-4 text-brand" />
              </div>
              <div className="grid grid-cols-2 gap-2 md:grid-cols-4">
                {canAccessPortalModule(roles, "/portal/admin/revisions") && <QuickLink to="/portal/admin/revisions" icon={History} label="Revision history" sub="Review content changes" />}
                {canAccessPortalModule(roles, "/portal/admin/leadership-history") && <QuickLink to="/portal/admin/leadership-history" icon={UsersRound} label="Leadership" sub="Terms and handovers" />}
                {canAccessPortalModule(roles, "/portal/admin/reports") && <QuickLink to="/portal/admin/reports" icon={FileSpreadsheet} label="Reports" sub="Generate exports" />}
                {canAccessPortalModule(roles, "/portal/admin/incidents") && <QuickLink to="/portal/admin/incidents" icon={ShieldAlert} label="Incidents" sub="Operational register" />}
              </div>
            </div>
          )}
        </section>
      )}

      {/* APPROVAL QUEUE — Admin, TIC, Head */}
      {isStaff && (
        <section className="mb-10">
          <SectionTitle sub="Approve member requests to award points.">Event & contribution requests</SectionTitle>
          {pendingContribs && pendingContribs.length > 0 ? (
            <Card className="p-0 overflow-hidden">
              <ul className="divide-y divide-border">
                {pendingContribs.map((c) => (
                  <li key={c.id} className="flex items-center gap-4 p-4 hover:bg-muted/40 transition-colors">
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="text-xs font-bold uppercase tracking-widest text-brand">{c.kind.replace(/_/g, " ")}</span>
                        <span className="text-[10px] uppercase tracking-widest text-muted-foreground">{c.division}</span>
                      </div>
                      <p className="text-sm mt-1 truncate">{c.note || "No note provided."}</p>
                    </div>
                    <span className="text-xs text-muted-foreground whitespace-nowrap hidden sm:inline">{new Date(c.created_at).toLocaleDateString()}</span>
                    <div className="flex gap-1.5 shrink-0">
                      <button onClick={() => approveContribution(c.id)}
                        className="rounded-full bg-emerald-600 text-white px-3 py-1.5 text-xs font-semibold hover:bg-emerald-700">Approve</button>
                      <button onClick={() => rejectContribution(c.id)}
                        className="rounded-full border border-border px-3 py-1.5 text-xs font-semibold text-red-600 hover:bg-red-50 dark:hover:bg-red-950">Reject</button>
                    </div>
                  </li>
                ))}
              </ul>
            </Card>
          ) : (
            <Empty>Nothing waiting. All caught up.</Empty>
          )}
        </section>
      )}

      {/* ANNOUNCEMENTS */}
      <section className="mb-10">
        <SectionTitle>Announcements</SectionTitle>
        {announcements && announcements.length > 0 ? (
          <div className="grid md:grid-cols-2 gap-4">
            {announcements.map((a) => (
              <Card key={a.id}>
                <div className="flex items-center gap-3 mb-2">
                  {a.pinned && <Megaphone className="h-3.5 w-3.5 text-brand" />}
                  {a.pinned && <span className="text-[10px] font-bold uppercase tracking-widest text-brand">Pinned</span>}
                  <span className="text-xs text-muted-foreground">{new Date(a.created_at).toLocaleDateString()}</span>
                </div>
                <h3 className="font-display font-bold text-base">{a.title}</h3>
                <p className="mt-1.5 text-sm text-muted-foreground line-clamp-3">{a.body}</p>
              </Card>
            ))}
          </div>
        ) : (
          <Empty>No announcements yet.</Empty>
        )}
      </section>

      {/* QUICK LINKS — hidden for TIC */}
      {!isTic && (
        <section>
          <SectionTitle>Jump to</SectionTitle>
          <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-3">
            <QuickLink to="/portal/profile" icon={Award} label="My profile" sub="Skills & achievements" />
            {!isAdmin && <QuickLink to="/portal/contributions" icon={ClipboardCheck} label="Send request" sub="Log contribution" />}
            {!isAdmin && <QuickLink to="/portal/rankings" icon={Trophy} label="Rankings" sub="See where you stand" />}
            <a href="https://sccmu.cybertec.lk/" target="_blank" rel="noopener noreferrer"
              className="portal-quick-link group rounded-2xl border p-5 transition-all hover:-translate-y-0.5">
              <ExternalLink className="h-5 w-5 text-brand mb-3" />
              <div className="font-display font-bold">MediaFlow</div>
              <div className="text-xs text-muted-foreground mt-0.5">Open production board</div>
            </a>
            <a href="https://mediaunitfund.lovable.app" target="_blank" rel="noopener noreferrer"
              className="group rounded-2xl border border-border bg-card p-5 hover:border-brand/40 hover:-translate-y-0.5 transition-all shadow-sm">
              <Wallet className="h-5 w-5 text-brand mb-3" />
              <div className="font-display font-bold">Finance</div>
              <div className="text-xs text-muted-foreground mt-0.5">Open media unit fund</div>
            </a>
          </div>
        </section>
      )}
    </PortalPage>
  );
}

function QuickLink({ to, icon: Icon, label, sub }: { to: string; icon: React.ComponentType<{ className?: string }>; label: string; sub: string }) {
  return (
    <Link
      to={to}
      className="group rounded-2xl border border-border bg-card p-5 hover:border-brand/40 hover:-translate-y-0.5 transition-all shadow-sm"
    >
      <div className="flex items-start justify-between">
        <Icon className="h-5 w-5 text-brand mb-3" />
        <ArrowUpRight className="h-4 w-4 text-muted-foreground opacity-0 group-hover:opacity-100 transition-opacity" />
      </div>
      <div className="font-display font-bold">{label}</div>
      <div className="text-xs text-muted-foreground mt-0.5">{sub}</div>
    </Link>
  );
}
