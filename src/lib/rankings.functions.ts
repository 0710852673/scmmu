import { createServerFn } from "@tanstack/react-start";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";

const ELITE = ["administrator", "tic", "section_head", "executive_board"];

/**
 * Reads as the authenticated caller: members see only rows allowed by their
 * existing policies, while staff retain their authorized leaderboard access.
 */
export const getMemberRankings = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const [profiles, points, roles] = await Promise.all([
      context.supabase.from("profiles").select("id,full_name,photo_url,primary_division"),
      context.supabase.from("points_log").select("user_id,points"),
      context.supabase.from("user_roles").select("user_id,role"),
    ]);
    if (profiles.error || points.error || roles.error) throw new Error("Could not load authorized rankings.");

    const elite = new Set(
      (roles.data ?? []).filter((r) => ELITE.includes(r.role as string)).map((r) => r.user_id),
    );
    const totals = new Map<string, number>();
    for (const p of points.data ?? []) {
      totals.set(p.user_id, (totals.get(p.user_id) ?? 0) + (p.points ?? 0));
    }

    return (profiles.data ?? [])
      .filter((u) => !elite.has(u.id))
      .map((u) => ({
        id: u.id,
        full_name: u.full_name,
        photo_url: u.photo_url,
        primary_division: u.primary_division,
        points: totals.get(u.id) ?? 0,
      }))
      .sort((a, b) => b.points - a.points);
  });
