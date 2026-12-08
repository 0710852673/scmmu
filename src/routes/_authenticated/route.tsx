import { createFileRoute, Outlet, redirect, Link, useNavigate, useLocation } from "@tanstack/react-router";
import { supabase } from "@/integrations/supabase/client";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useState, useEffect } from "react";
import {
  LayoutDashboard, User, Calendar, ClipboardCheck, FileText, ExternalLink,
  Trophy, Megaphone, Users, BookmarkCheck, FolderKanban, Mail, ImagePlus,
  LogOut, Settings, Shield, ChevronRight, Menu, X, CheckSquare, MailPlus, KeyRound,
  Bell, Radio, Briefcase, BadgeCheck, History, Trash2, Activity,
  Wallet, FileSpreadsheet, ShieldAlert, UsersRound, ChevronDown, Search, Bot,
} from "lucide-react";
import { ThemeToggle } from "@/lib/theme";
import { getSiteSettings } from "@/lib/public-data.functions";
import { LogoMark } from "@/components/site/Logo";
import { getPortalAccess, hasAnyPermission } from "@/lib/access";
import { canAccessPortalModule, type PortalModulePath } from "@/lib/portal-modules";
import { Button } from "@/components/ui/button";
import { Sheet, SheetContent, SheetTitle } from "@/components/ui/sheet";
import { getPermissionAdminAccess } from "@/lib/security/permissions.functions";
import { getAssistantWorkspaceAccess } from "@/lib/assistant/assistant.functions";

export const Route = createFileRoute("/_authenticated")({
  ssr: false,
  beforeLoad: async () => {
    const { data, error } = await supabase.auth.getUser();
    if (error || !data.user) throw redirect({ to: "/auth" });
    if (data.user.app_metadata?.must_change_password) throw redirect({ to: "/first-login" });
    return { user: data.user };
  },
  component: PortalLayout,
});

type NavItem = { to?: string; href?: string; external?: boolean; label: string; icon: typeof LayoutDashboard; exact?: boolean };

const MEMBER_NAV: NavItem[] = [
  { to: "/portal", label: "Dashboard", icon: LayoutDashboard, exact: true },
  { to: "/portal/profile", label: "My Profile", icon: User },
  { to: "/portal/notifications", label: "Notifications", icon: Bell },
  { to: "/portal/assignments", label: "My Assignments", icon: Briefcase },
  { to: "/portal/events", label: "Events", icon: Calendar },
  { to: "/portal/attendance", label: "Attendance", icon: ClipboardCheck },
  { to: "/portal/contributions", label: "Send Requests", icon: FileText },
  { to: "/portal/rankings", label: "Rankings", icon: Trophy },
  { to: "/portal/performance", label: "My Performance", icon: Trophy },
  { to: "/portal/announcements", label: "Announcements", icon: Megaphone },
  { to: "/portal/password", label: "Password", icon: KeyRound },
];

// TIC = Teacher In Charge. NO points, NO rankings, NO "send requests".
const TIC_NAV: NavItem[] = [
  { to: "/portal", label: "Dashboard", icon: LayoutDashboard, exact: true },
  { to: "/portal/profile", label: "My Profile", icon: User },
  { to: "/portal/notifications", label: "Notifications", icon: Bell },
  { to: "/portal/admin/members", label: "Members", icon: Users },
  { to: "/portal/admin/coverage", label: "Coverage Operations", icon: Briefcase },
  { to: "/portal/admin/streams", label: "Live Streams", icon: Radio },
  { to: "/portal/events", label: "Events & Approvals", icon: Calendar },
  { to: "/portal/admin/verification", label: "Verify Contributions", icon: BadgeCheck },
  { to: "/portal/admin/bookings", label: "Coverage Bookings", icon: BookmarkCheck },
  { to: "/portal/admin/messages", label: "Messages", icon: Mail },
  { to: "/portal/admin/release-letters", label: "Release Letter Designer", icon: FileText },
  { to: "/portal/admin/health", label: "Health & Analytics", icon: Activity },
  { to: "/portal/announcements", label: "Announcements", icon: Megaphone },
  { to: "/portal/password", label: "Password", icon: KeyRound },
];

const HEAD_NAV: NavItem[] = [
  { to: "/portal/admin/coverage", label: "Coverage Operations", icon: Briefcase },
  { to: "/portal/admin/streams", label: "Live Streams", icon: Radio },
  { to: "/portal/admin/members", label: "Members", icon: Users },
  { to: "/portal/events", label: "Events & Approvals", icon: Calendar },
  { to: "/portal/admin/verification", label: "Verify Contributions", icon: BadgeCheck },
  { to: "/portal/admin/gallery", label: "Gallery", icon: ImagePlus },
  { to: "/portal/admin/bookings", label: "Coverage Bookings", icon: BookmarkCheck },
  { to: "/portal/admin/messages", label: "Messages", icon: Mail },
  { to: "/portal/admin/release-letters", label: "Release Letter Designer", icon: FileText },
  { to: "/portal/admin/trash", label: "Trash", icon: Trash2 },
  { to: "/portal/announcements", label: "Announcements", icon: Megaphone },
];

const MODULE_NAV: (NavItem & { to: PortalModulePath })[] = [
  { to: "/portal/admin/leadership-history", label: "Leadership & Handover", icon: UsersRound },
  { to: "/portal/admin/revisions", label: "Content Revision History", icon: History },
  { to: "/portal/admin/incidents", label: "Incident Register", icon: ShieldAlert },
  { to: "/portal/admin/reports", label: "Reports & Exports", icon: FileSpreadsheet },
];

const ADMIN_NAV_GROUPS: { label: string; items: NavItem[] }[] = [
  { label: "PEOPLE & LEADERSHIP", items: [
    { to: "/portal/admin/members", label: "All Members", icon: Users },
    { to: "/portal/admin/onboarding", label: "Member Onboarding", icon: MailPlus },
    { to: "/portal/admin/board", label: "Board & Leadership", icon: Shield },
    { to: "/portal/admin/divisions", label: "Divisions", icon: FolderKanban },
    MODULE_NAV[0],
  ] },
  { label: "PRODUCTION & EVENTS", items: [
    { to: "/portal/admin/coverage", label: "Coverage Operations", icon: Briefcase },
    { to: "/portal/admin/streams", label: "Live Streams", icon: Radio },
    { to: "/portal/admin/projects", label: "Projects", icon: FolderKanban },
    { to: "/portal/admin/events", label: "Events", icon: Calendar },
    { to: "/portal/admin/bookings", label: "Bookings", icon: BookmarkCheck },
    { to: "/portal/admin/services", label: "Services & Routing", icon: Radio },
  ] },
  { label: "CONTENT & COMMUNICATION", items: [
    { to: "/portal/admin/gallery", label: "Gallery", icon: ImagePlus },
    { to: "/portal/admin/messages", label: "Messages", icon: Mail },
    { to: "/portal/admin/review-queue", label: "Review Queue", icon: CheckSquare },
    { to: "/portal/admin/notification-rules", label: "Notification Rules", icon: Bell },
    { to: "/portal/admin/email-templates", label: "Email Templates", icon: MailPlus },
    { to: "/portal/admin/release-letters", label: "Release Letter Designer", icon: FileText },
    MODULE_NAV[1],
  ] },
  { label: "PERFORMANCE & RECOGNITION", items: [
    { to: "/portal/admin/point-rules", label: "Point Rules", icon: CheckSquare },
    { to: "/portal/admin/performance", label: "Member Performance", icon: Trophy },
    { to: "/portal/admin/awards", label: "Fair Awards", icon: Trophy },
    { to: "/portal/admin/verification", label: "Verify Contributions", icon: BadgeCheck },
  ] },
  { label: "GOVERNANCE & SYSTEM", items: [
    { to: "/portal/admin/activity", label: "Activity Log", icon: History },
    { to: "/portal/admin/trash", label: "Trash", icon: Trash2 },
    { to: "/portal/admin/health", label: "Health & Analytics", icon: Activity },
    { to: "/portal/admin/site", label: "Site Settings", icon: Settings },
    MODULE_NAV[2],
    MODULE_NAV[3],
  ] },
];

function PortalLayout() {
  const { user } = Route.useRouteContext();
  const navigate = useNavigate();
  const loc = useLocation();
  const queryClient = useQueryClient();

  const { data: roles } = useQuery({
    queryKey: ["my-roles", user.id],
    queryFn: async () => {
      const { data } = await supabase.from("user_roles").select("role").eq("user_id", user.id);
      return (data ?? []).map((r) => r.role as string);
    },
  });
  const access = useQuery({ queryKey: ["portal-access", user.id], queryFn: () => getPortalAccess(user.id) });
  const settings = useQuery({ queryKey: ["site-settings"], queryFn: () => getSiteSettings() });
  const permissionAdminAccess = useQuery({
    queryKey: ["permission-admin-access", user.id],
    queryFn: () => getPermissionAdminAccess(),
    retry: false,
    staleTime: 5 * 60_000,
  });
  const assistantWorkspaceAccess = useQuery({
    queryKey: ["assistant-workspace-access", user.id],
    queryFn: () => getAssistantWorkspaceAccess(),
    retry: false,
    staleTime: 5 * 60_000,
  });

  const unread = useQuery({
    queryKey: ["notifications-unread", user.id],
    queryFn: async () => {
      const { count } = await supabase
        .from("notifications")
        .select("id", { count: "exact", head: true })
        .eq("user_id", user.id)
        .is("read_at", null);
      return count ?? 0;
    },
    refetchInterval: 60_000,
  });

  const isAdmin = roles?.includes("administrator") || permissionAdminAccess.data?.ok === true;
  const isTic = roles?.includes("tic") && !isAdmin;
  const isHead = !isTic && !isAdmin && roles?.some((r) => ["section_head", "executive_board"].includes(r));
  const tier = isAdmin ? "Administrator" : isTic ? "TIC" : isHead ? "Head / Board" : "Member";
  const tierColor =
    isAdmin ? "bg-brand/10 text-brand" :
    isTic ? "bg-success/10 text-success" :
    isHead ? "bg-info/10 text-info" :
    "bg-muted text-foreground";

  const mediaflowUrl = settings.data?.mediaflow_url ?? "https://sccmu.cybertec.lk/";

  async function signOut() {
    await queryClient.cancelQueries();
    queryClient.clear();
    await supabase.auth.signOut();
    navigate({ to: "/auth", replace: true });
  }

  const [mobileOpen, setMobileOpen] = useState(false);
  useEffect(() => { setMobileOpen(false); }, [loc.pathname]);

  const [navQuery, setNavQuery] = useState("");
  const groups: { label: string; items: NavItem[]; accent?: boolean }[] = [];
  const moduleItems = MODULE_NAV.filter((item) => canAccessPortalModule(roles, item.to));

  if (isAdmin) {
    groups.push({ label: "OVERVIEW", items: [MEMBER_NAV[0], ...(assistantWorkspaceAccess.data?.allowed ? [{ to: "/portal/assistant", label: "AI Coordinator", icon: Bot }] : [])] });
    groups.push({ label: "MY SCCMU", items: MEMBER_NAV.slice(1) });
    ADMIN_NAV_GROUPS.forEach((group) => groups.push({
      ...group,
      accent: true,
      items: group.items.filter((item) =>
        !MODULE_NAV.some((module) => module.to === item.to) ||
        moduleItems.some((module) => module.to === item.to)
      ),
    }));
  } else if (isTic) {
    groups.push({ label: "OVERVIEW", items: TIC_NAV.slice(0, 3) });
    groups.push({ label: "OPERATIONS", items: TIC_NAV.slice(3, 9), accent: true });
    groups.push({ label: "CONTENT & GOVERNANCE", items: TIC_NAV.slice(9), accent: true });
  } else if (isHead) {
    groups.push({ label: "MY SCCMU", items: MEMBER_NAV });
    groups.push({ label: "TEAM OPERATIONS", items: HEAD_NAV.slice(0, 7), accent: true });
    groups.push({ label: "CONTENT & GOVERNANCE", items: HEAD_NAV.slice(7), accent: true });
  } else {
    groups.push({ label: "MY SCCMU", items: MEMBER_NAV });
  }

  if (!isAdmin && moduleItems.length) groups.push({ label: "MANAGEMENT", items: moduleItems, accent: true });

  const customItems: NavItem[] = [];
  if (permissionAdminAccess.data?.ok) {
    customItems.push({ to: "/portal/admin/permissions", label: "Roles & Permissions", icon: Shield });
  }
  if (hasAnyPermission(access.data ?? { roles: [], permissions: [] }, ["gallery.create", "gallery.edit", "gallery.publish", "gallery.delete"])) customItems.push({ to: "/portal/admin/gallery", label: "Gallery workspace", icon: ImagePlus });
  if (hasAnyPermission(access.data ?? { roles: [], permissions: [] }, ["projects.create", "projects.edit", "projects.publish", "projects.delete"])) customItems.push({ to: "/portal/admin/projects", label: "Projects workspace", icon: FolderKanban });
  if (hasAnyPermission(access.data ?? { roles: [], permissions: [] }, ["announcements.create", "announcements.publish"])) customItems.push({ to: "/portal/announcements", label: "Announcements workspace", icon: Megaphone });
  if (hasAnyPermission(access.data ?? { roles: [], permissions: [] }, ["content.review"])) customItems.push({ to: "/portal/admin/review-queue", label: "Review queue", icon: CheckSquare });
  if (customItems.length) groups.push({ label: "MY WORKSPACE", items: customItems, accent: true });

  const seenLinks = new Set<string>();
  const query = navQuery.trim().toLowerCase();
  const visibleGroups = groups.map((group) => ({
    ...group,
    items: group.items.filter((item) => {
      if (!item.to || seenLinks.has(item.to)) return false;
      const matches = !query || group.label.toLowerCase().includes(query) || item.label.toLowerCase().includes(query);
      if (!matches) return false;
      seenLinks.add(item.to);
      return true;
    }),
  })).filter((group) => group.items.length > 0);

  const sidebar = (
    <aside className="portal-sidebar flex h-full w-[288px] flex-col border-r">
      <Link to="/" className="px-6 py-5 border-b border-border flex items-center gap-2.5">
        <LogoMark size={28} />
        <div>
          <div className="font-display text-base font-extrabold tracking-tight leading-none">SCCMU PORTAL</div>
          <div className="text-[10px] uppercase tracking-[0.18em] text-muted-foreground mt-1">Media Unit</div>
        </div>
      </Link>

      <nav aria-label="Portal navigation" className="flex-1 space-y-4 overflow-y-auto p-3 text-sm">
        <label className="portal-nav-search mx-1 flex items-center gap-2 rounded-xl px-3 py-2.5">
          <Search className="h-4 w-4 shrink-0 text-muted-foreground" />
          <input value={navQuery} onChange={(event) => setNavQuery(event.target.value)} placeholder="Find a page…" aria-label="Find a portal page" className="min-w-0 flex-1 bg-transparent text-xs outline-none placeholder:text-muted-foreground" />
          {navQuery && <Button variant="ghost" size="icon" type="button" onClick={() => setNavQuery("")} aria-label="Clear navigation search"><X /></Button>}
        </label>
        {visibleGroups.map((g) => (
          <NavGroup key={g.label} label={g.label} items={g.items} currentPath={loc.pathname} accent={g.accent} searching={!!query} />
        ))}
        {query && visibleGroups.length === 0 ? <p role="status" className="px-3 py-4 text-sm text-muted-foreground">No matching pages.</p> : null}

        <div>
          <div className="px-3 mb-2 text-[10px] font-bold uppercase tracking-[0.18em] text-muted-foreground">EXTERNAL</div>
          <a href={mediaflowUrl} target="_blank" rel="noopener noreferrer"
             className="flex items-center justify-between gap-2 px-3 py-2.5 rounded-lg text-sm font-medium hover:bg-muted transition-colors">
            <span className="flex items-center gap-2.5"><ExternalLink className="h-4 w-4 text-brand" /> MediaFlow</span>
            <ChevronRight className="h-3.5 w-3.5 text-muted-foreground" />
          </a>
          <a href="https://mediaunitfund.lovable.app" target="_blank" rel="noopener noreferrer"
            className="flex items-center justify-between gap-2 px-3 py-2.5 rounded-lg text-sm font-medium hover:bg-muted transition-colors">
            <span className="flex items-center gap-2.5"><Wallet className="h-4 w-4 text-brand" /> Finance</span>
            <ChevronRight className="h-3.5 w-3.5 text-muted-foreground" />
          </a>
        </div>
      </nav>

      <div className="p-4 border-t border-border space-y-3">
        <div className="flex items-center gap-3 px-2">
          <div className={`grid h-9 w-9 place-items-center rounded-full ${tierColor} text-xs font-bold shrink-0`}>
            {(user.email ?? "?")[0].toUpperCase()}
          </div>
          <div className="min-w-0 flex-1">
            <div className="text-xs font-semibold truncate">{user.email}</div>
            <div className="text-[10px] uppercase tracking-[0.18em] text-muted-foreground">{tier}</div>
          </div>
          <Link to="/portal/notifications" aria-label="Notifications" className="relative inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-full border border-border">
            <Bell className="h-3.5 w-3.5" />
            {(unread.data ?? 0) > 0 && (
              <span className="absolute -top-1 -right-1 grid h-4 min-w-4 place-items-center rounded-full bg-brand px-1 text-[9px] font-bold text-brand-foreground">{unread.data}</span>
            )}
          </Link>
          <ThemeToggle />
        </div>
        <Button variant="outline" onClick={signOut}
          className="w-full flex items-center justify-center gap-2 rounded-lg border border-border py-2 text-xs font-semibold hover:bg-foreground hover:text-background transition-colors">
          <LogOut className="h-3.5 w-3.5" /> Sign out
        </Button>
      </div>
    </aside>
  );

  return (
    <div className="portal-app-shell min-h-screen lg:grid lg:grid-cols-[288px_minmax(0,1fr)]">
      <header className="portal-mobile-header sticky top-0 z-40 grid grid-cols-[minmax(0,1fr)_auto_auto_auto] items-center gap-2 border-b px-3 py-2.5 sm:px-4 sm:py-3 lg:hidden">
        <Link to="/" className="flex items-center gap-2">
          <LogoMark size={26} />
          <span className="font-display text-sm font-extrabold tracking-tight">SCCMU PORTAL</span>
        </Link>
        <ThemeToggle />
        <Link to="/portal/notifications" aria-label="Notifications" className="relative inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-full border border-border">
          <Bell className="h-4 w-4" />
          {(unread.data ?? 0) > 0 && (
            <span className="absolute -top-1 -right-1 grid h-4 min-w-4 place-items-center rounded-full bg-brand px-1 text-[9px] font-bold text-brand-foreground">{unread.data}</span>
          )}
        </Link>
        <Button variant="outline" size="icon" onClick={() => setMobileOpen(true)} aria-label="Open menu">
          <Menu className="h-4 w-4" />
        </Button>
      </header>

      <div className="sticky top-0 hidden h-screen lg:block">{sidebar}</div>

      <Sheet open={mobileOpen} onOpenChange={setMobileOpen}>
        <SheetContent side="left" className="w-[min(336px,100vw)] max-w-none p-0 pr-12">
          <SheetTitle className="sr-only">SCCMU portal navigation</SheetTitle>
          {sidebar}
        </SheetContent>
      </Sheet>

      <main className="relative overflow-x-hidden min-w-0">
        <Outlet />
        {assistantWorkspaceAccess.data?.allowed && loc.pathname !== "/portal/assistant" && (
          <Link
            to="/portal/assistant"
            aria-label="Open AI Coordinator"
            className="fixed bottom-[calc(1rem+env(safe-area-inset-bottom))] right-4 z-30 inline-flex min-h-11 items-center gap-2 rounded-full border border-border bg-card/95 px-4 py-2.5 text-xs font-semibold text-foreground shadow-lg shadow-black/10 backdrop-blur-md transition hover:-translate-y-0.5 hover:border-brand/50 hover:text-brand focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand sm:right-6"
          >
            <Bot className="h-4 w-4" aria-hidden="true" />
            <span className="hidden sm:inline">AI Coordinator</span>
          </Link>
        )}
      </main>
    </div>
  );
}

function NavGroup({ label, items, currentPath, accent, searching }: { label: string; items: NavItem[]; currentPath: string; accent?: boolean; searching?: boolean }) {
  const hasActive = items.some((item) => item.to && (item.exact ? currentPath === item.to : currentPath.startsWith(item.to) && (item.to !== "/portal" || currentPath === "/portal")));
  const [open, setOpen] = useState(hasActive || !!searching);

  useEffect(() => {
    if (hasActive || searching) setOpen(true);
  }, [hasActive, currentPath, searching]);

  return (
    <section className="portal-nav-group">
      <Button variant="ghost"
        type="button"
        onClick={() => setOpen((value) => !value)}
        aria-expanded={open}
        className={`flex w-full items-center justify-between rounded-lg px-3 py-2 text-left text-[10px] font-bold uppercase tracking-[0.16em] transition-colors hover:bg-muted/70 ${accent ? "font-semibold text-muted-foreground" : "text-muted-foreground"}`}
      >
        <span>{label}</span>
        <ChevronDown className={`h-3.5 w-3.5 transition-transform duration-200 ${open ? "rotate-180" : ""}`} />
      </Button>
      {open && (
        <div className="mt-1 space-y-0.5">
          {items.map((item) => {
            if (!item.to) return null;
            const active = item.exact ? currentPath === item.to : currentPath.startsWith(item.to) && (item.to !== "/portal" || currentPath === "/portal");
            return (
              <Link key={item.to} to={item.to} aria-current={active ? "page" : undefined}
                className={`portal-nav-link flex items-center gap-2.5 rounded-xl px-3 py-2.5 text-[13px] font-medium transition-all ${
                  active ? "is-active" : "text-foreground/75 hover:bg-muted/80 hover:text-foreground"
                }`}>
                <item.icon className="h-4 w-4 shrink-0" />
                <span className="min-w-0 truncate">{item.label}</span>
              </Link>
            );
          })}
        </div>
      )}
    </section>
  );
}
