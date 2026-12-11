import { createServerFn } from "@tanstack/react-start";
import { createClient } from "@supabase/supabase-js";
import type { Database } from "@/integrations/supabase/types";

function publicClient() {
  // Keep public SSR requests compatible with both legacy JWT anon keys and
  // newer opaque sb_publishable_* keys, matching the canonical browser client.
  const url = import.meta.env.VITE_SUPABASE_URL || process.env.SUPABASE_URL;
  const key = import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY || process.env.SUPABASE_PUBLISHABLE_KEY;
  if (!url || !key) {
    throw new Error("Public site data is unavailable: Supabase environment is not configured.");
  }

  const customFetch: typeof fetch = (input, init) => {
    const headers = new Headers(
      typeof Request !== "undefined" && input instanceof Request ? input.headers : undefined,
    );
    if (init?.headers) new Headers(init.headers).forEach((value, name) => headers.set(name, value));
    if ((key.startsWith("sb_publishable_") || key.startsWith("sb_secret_")) &&
        headers.get("Authorization") === `Bearer ${key}`) {
      headers.delete("Authorization");
    }
    headers.set("apikey", key);
    return fetch(input, { ...init, headers });
  };

  return createClient<Database>(url, key, {
    global: { fetch: customFetch },
    auth: { storage: undefined, persistSession: false, autoRefreshToken: false },
  });
}

export const getDivisions = createServerFn({ method: "GET" }).handler(async () => {
  const sb = publicClient();
  const { data, error } = await sb
    .from("divisions")
    .select("slug,name,description,cover_image,display_order")
    .order("display_order");
  if (error) return { data: [], error: error.message };
  return { data: data ?? [], error: null as string | null };
});

export const getProjects = createServerFn({ method: "GET" }).handler(async () => {
  const sb = publicClient();
  const { data, error } = await sb
    .from("projects")
    .select("id,slug,title,summary,cover_image,event_date,is_featured")
    .eq("published", true)
    .eq("review_status", "approved")
    .is("deleted_at", null)
    .or(`publish_at.is.null,publish_at.lte.${new Date().toISOString()}`)
    .order("event_date", { ascending: false });
  if (error) return { data: [], error: error.message };
  return { data: data ?? [], error: null as string | null };
});

export const getGallery = createServerFn({ method: "GET" }).handler(async () => {
  const sb = publicClient();
  const { data, error } = await sb
    .from("gallery_items")
    .select("id,category,title,image_url,media_type,video_url,event_date")
    .eq("review_status", "approved")
    .is("deleted_at", null)
    .order("created_at", { ascending: false })
    .limit(120);
  if (error) return { data: [], error: error.message };
  return { data: data ?? [], error: null as string | null };
});

export const getBoardMembers = createServerFn({ method: "GET" }).handler(async () => {
  const sb = publicClient();
  const { data, error } = await sb
    .from("featured_members")
    .select("id,full_name,role_title,division,board_category,section,grade,photo_url,bio,display_order")
    .in("board_category", ["tic", "executive", "section_head"])
    .eq("active", true)
    .order("display_order", { ascending: true });
  if (error) return { data: [], error: error.message };
  const rank: Record<string, number> = { tic: 0, executive: 1, section_head: 2 };
  const ordered = (data ?? []).slice().sort((a, b) => {
    const ra = rank[a.board_category ?? ""] ?? 9;
    const rb = rank[b.board_category ?? ""] ?? 9;
    if (ra !== rb) return ra - rb;
    return (a.display_order ?? 0) - (b.display_order ?? 0);
  });
  return { data: ordered, error: null as string | null };
});

export const getUpcomingEvents = createServerFn({ method: "GET" }).handler(async () => {
  const sb = publicClient();
  const { data, error } = await sb
    .from("events")
    .select("id,name,event_date,location,description,category")
    .gte("event_date", new Date().toISOString().slice(0, 10))
    .order("event_date", { ascending: true });
  if (error) return { data: [], error: error.message };
  return { data: data ?? [], error: null as string | null };
});

export const getSiteStats = createServerFn({ method: "GET" }).handler(async () => {
  const sb = publicClient();
  const { data } = await sb.from("site_stats").select("*").eq("id", 1).maybeSingle();
  return data ?? null;
});

export const getSiteSettings = createServerFn({ method: "GET" }).handler(async () => {
  const sb = publicClient();
  const { data } = await sb.from("site_settings").select("*").eq("id", 1).maybeSingle();
  return data;
});

// ── NEW: member portfolio ─────────────────────────────────────────
export const getMemberProfile = createServerFn({ method: "GET" })
  .inputValidator((d: { id: string }) => {
    if (!/^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(d?.id ?? "")) {
      throw new Error("Invalid member ID");
    }
    return d;
  })
  .handler(async ({ data }) => {
    const sb = publicClient();
    // A public portfolio is available only when an administrator has explicitly
    // enabled this member in featured_members. Never expose every profile by ID.
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { data: featured, error: featuredError } = await supabaseAdmin
      .from("featured_members").select("id").eq("member_user_id", data.id).eq("active", true).maybeSingle();
    if (featuredError || !featured) return { profile: null };

    // Fetch only portfolio fields; never email / WhatsApp / class-level contact data.
    const [{ data: prof }, { data: points }, { data: events }] = await Promise.all([
      supabaseAdmin.from("profiles").select("id,full_name,photo_url,admission_number,grade,primary_division,bio,join_date").eq("id", data.id).maybeSingle(),
      sb.from("points_log").select("kind,points,created_at,division").eq("user_id", data.id).order("created_at", { ascending: false }).limit(50),
      sb.from("event_participants").select("event_id,role,events(name,event_date,location)").eq("user_id", data.id).limit(30),
    ]);
    if (!prof) return { profile: null };
    const totalPoints = (points ?? []).reduce((s, p) => s + (p.points ?? 0), 0);
    return { profile: prof, points: points ?? [], totalPoints, events: events ?? [] };
  });

// ── NEW: search across gallery + projects + announcements ────────
export const searchSite = createServerFn({ method: "GET" })
  .inputValidator((d: { q: string }) => d)
  .handler(async ({ data }) => {
    const q = String(data.q ?? "").replace(/[,()*%\\:."'`]/g, " ").replace(/\s+/g, " ").trim().slice(0, 80);
    if (q.length < 2) return { gallery: [], projects: [], announcements: [], events: [] };
    const sb = publicClient();
    const like = `%${q}%`;
    const [g, p, a, e] = await Promise.all([
      sb.from("gallery_items").select("id,title,image_url,category,media_type").eq("review_status", "approved").is("deleted_at", null).ilike("title", like).limit(20),
      sb.from("projects").select("id,slug,title,summary,cover_image").eq("published", true).eq("review_status", "approved").is("deleted_at", null).or(`publish_at.is.null,publish_at.lte.${new Date().toISOString()}`).or(`title.ilike.${like},summary.ilike.${like}`).limit(20),
      sb.from("announcements").select("id,title,body,created_at").eq("review_status", "approved").is("deleted_at", null).or(`publish_at.is.null,publish_at.lte.${new Date().toISOString()}`).or(`title.ilike.${like},body.ilike.${like}`).limit(20),
      sb.from("events").select("id,name,event_date,location").or(`name.ilike.${like},description.ilike.${like}`).limit(20),
    ]);
    return {
      gallery: g.data ?? [],
      projects: p.data ?? [],
      announcements: a.data ?? [],
      events: e.data ?? [],
    };
  });

// ── NEW: yearly recap ─────────────────────────────────────────────
export const getYearlyRecap = createServerFn({ method: "GET" })
  .inputValidator((d: { year: number }) => d)
  .handler(async ({ data }) => {
    const sb = publicClient();
    const start = `${data.year}-01-01`;
    const end = `${data.year}-12-31`;
    const [g, p, e, s] = await Promise.all([
      sb.from("gallery_items").select("id,title,image_url,category,media_type,video_url,event_date,created_at").eq("review_status", "approved").is("deleted_at", null)
        .gte("created_at", start).lte("created_at", `${end}T23:59:59`).order("created_at", { ascending: false }).limit(24),
      sb.from("projects").select("id,slug,title,summary,cover_image,event_date").eq("published", true).eq("review_status", "approved").is("deleted_at", null)
        .or(`publish_at.is.null,publish_at.lte.${new Date().toISOString()}`)
        .gte("event_date", start).lte("event_date", end).order("event_date", { ascending: false }).limit(20),
      sb.from("events").select("id,name,event_date,location,category")
        .gte("event_date", start).lte("event_date", end).order("event_date", { ascending: true }),
      sb.from("site_stats").select("*").eq("id", 1).maybeSingle(),
    ]);
    return {
      year: data.year,
      gallery: g.data ?? [],
      projects: p.data ?? [],
      events: e.data ?? [],
      stats: s.data,
    };
  });

// ── NEW: analytics feed for admin dashboard ──────────────────────
export const getBookingAnalytics = createServerFn({ method: "GET" }).handler(async () => {
  const sb = publicClient();
  // Bookings table has an anon-safe minimal projection? Actually bookings are staff-only.
  // We rely on RLS; anon may not access. Return empty and let admin fetch client-side instead.
  return { placeholder: true } as { placeholder: true };
});

// ── Event coverage page (public, only when the event is marked public) ──
export const getEventPage = createServerFn({ method: "GET" })
  .inputValidator((d: { slug: string }) => ({ slug: String(d?.slug ?? "").slice(0, 120) }))
  .handler(async ({ data }) => {
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { data: ev } = await supabaseAdmin
      .from("events")
      .select("id,name,event_date,location,description,category,slug,cover_image,highlight_video_url,livestream_url,album_url,is_public")
      .eq("slug", data.slug).eq("is_public", true).maybeSingle();
    if (!ev) return { event: null, photos: [], team: [] };
    const [{ data: photos }, { data: parts }] = await Promise.all([
      supabaseAdmin.from("gallery_items").select("id,title,image_url,media_type,video_url,external_url")
        .eq("event_id", ev.id).eq("featured", true).eq("review_status", "approved").is("deleted_at", null)
        .order("created_at").limit(60),
      supabaseAdmin.from("event_participants").select("user_id,division,role").eq("event_id", ev.id).eq("status", "approved"),
    ]);
    const ids = [...new Set((parts ?? []).map((p) => p.user_id))];
    const { data: profs } = ids.length
      ? await supabaseAdmin.from("profiles").select("id,full_name,primary_division").in("id", ids)
      : { data: [] as any[] };
    const team = (parts ?? []).map((p) => {
      const pr = (profs ?? []).find((x: any) => x.id === p.user_id);
      return { name: pr?.full_name ?? "Member", division: (p.division ?? pr?.primary_division ?? "other") as string, role: p.role };
    });
    return { event: ev, photos: photos ?? [], team };
  });

// ── Active booking services (public, only key/label of active rows) ──
export const getBookingServices = createServerFn({ method: "GET" }).handler(async () => {
  const sb = publicClient();
  const { data, error } = await sb.from("services").select("key,label").eq("active", true).order("display_order");
  if (error) return { data: [] as { key: string; label: string }[], error: "Services could not be loaded." };
  return { data: (data ?? []) as { key: string; label: string }[], error: null as string | null };
});
