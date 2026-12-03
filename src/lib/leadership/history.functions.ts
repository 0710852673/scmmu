import { createServerFn } from "@tanstack/react-start";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { requirePortalPermission } from "@/lib/security/authorization.server";
import { validateLeadershipHistory, type LeadershipTerm, type LeadershipAssignment } from "./history-contracts";
import { recordActivity } from "@/lib/audit.server";

export const listLeadershipHistory = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    await requirePortalPermission(context, "board.read");
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const admin = supabaseAdmin as any;
    const [terms, assignments, profiles] = await Promise.all([
      admin.from("leadership_terms").select("*").order("starts_on", { ascending: false }),
      admin.from("leadership_assignments").select("*").order("starts_on", { ascending: false }),
      admin.from("profiles").select("id,full_name,admission_number").order("full_name"),
    ]);
    if (terms.error || assignments.error || profiles.error) throw new Error("Could not load leadership history.");
    const nameById = new Map((profiles.data ?? []).map((p: any) => [p.id, p.full_name]));
    return {
      terms: terms.data ?? [],
      assignments: (assignments.data ?? []).map((a: any) => ({
        ...a, member_name: nameById.get(a.member_id) ?? "Unknown member",
      })),
      members: profiles.data ?? [],
    };
  });

export const saveLeadershipTerm = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: { id?: string; academic_year: string; starts_on: string; ends_on?: string | null; status: "planned" | "active" | "closed"; notes?: string | null }) => input)
  .handler(async ({ data, context }) => {
    await requirePortalPermission(context, "board.write");
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const admin = supabaseAdmin as any;
    const current = await admin.from("leadership_terms").select("*");
    const currentAssignments = await admin.from("leadership_assignments").select("*");
    if (current.error || currentAssignments.error) throw new Error("Could not validate current leadership history.");
    const term: LeadershipTerm = {
      id: data.id ?? "new-term",
      academicYear: data.academic_year,
      startsOn: data.starts_on,
      endsOn: data.ends_on ?? undefined,
      status: data.status,
    };
    const terms = [...(current.data ?? []).filter((t: any) => t.id !== data.id), term];
    const assignments = (currentAssignments.data ?? []).map((a: any): LeadershipAssignment => ({
      id: a.id, termId: a.term_id, memberId: a.member_id, position: a.position,
      startsOn: a.starts_on, endsOn: a.ends_on ?? undefined,
      handoverFromAssignmentId: a.handover_from_assignment_id ?? undefined,
      handoverNote: a.handover_note ?? undefined,
    }));
    const errors = validateLeadershipHistory(terms, assignments);
    if (errors.length) throw new Error(errors.map((e) => e.message).join("; "));
    const payload = {
      academic_year: data.academic_year, starts_on: data.starts_on, ends_on: data.ends_on || null,
      status: data.status, notes: data.notes?.trim().slice(0, 1000) || null,
      updated_at: new Date().toISOString(),
    };
    const result = data.id
      ? await admin.from("leadership_terms").update(payload).eq("id", data.id).select("*").single()
      : await admin.from("leadership_terms").insert({ ...payload, created_by: context.userId }).select("*").single();
    if (result.error) throw new Error("Could not save leadership term.");
    await recordActivity(admin, context.userId, {
      action: data.id ? "update" : "create", entity: "leadership_term", entity_id: result.data.id,
      summary: `${data.id ? "Updated" : "Created"} leadership term ${data.academic_year}`,
    });
    return result.data;
  });

export const saveLeadershipAssignment = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: { id?: string; term_id: string; member_id: string; position: string; starts_on: string; ends_on?: string | null; handover_from_assignment_id?: string | null; handover_note?: string | null }) => input)
  .handler(async ({ data, context }) => {
    await requirePortalPermission(context, "board.write");
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const admin = supabaseAdmin as any;
    const [termsResult, assignmentsResult] = await Promise.all([
      admin.from("leadership_terms").select("*"),
      admin.from("leadership_assignments").select("*"),
    ]);
    if (termsResult.error || assignmentsResult.error) throw new Error("Could not validate current leadership history.");
    const assignment: LeadershipAssignment = {
      id: data.id ?? "new-assignment", termId: data.term_id, memberId: data.member_id,
      position: data.position, startsOn: data.starts_on, endsOn: data.ends_on ?? undefined,
      handoverFromAssignmentId: data.handover_from_assignment_id ?? undefined,
      handoverNote: data.handover_note ?? undefined,
    };
    const assignments = [...(assignmentsResult.data ?? [])
      .filter((a: any) => a.id !== data.id)
      .map((a: any): LeadershipAssignment => ({
        id: a.id, termId: a.term_id, memberId: a.member_id, position: a.position,
        startsOn: a.starts_on, endsOn: a.ends_on ?? undefined,
        handoverFromAssignmentId: a.handover_from_assignment_id ?? undefined,
        handoverNote: a.handover_note ?? undefined,
      })), assignment];
    const terms: LeadershipTerm[] = (termsResult.data ?? []).map((t: any) => ({
      id: t.id, academicYear: t.academic_year, startsOn: t.starts_on,
      endsOn: t.ends_on ?? undefined, status: t.status,
    }));
    const errors = validateLeadershipHistory(terms, assignments);
    if (errors.length) throw new Error(errors.map((e) => e.message).join("; "));
    const payload = {
      term_id: data.term_id, member_id: data.member_id, position: data.position.trim().slice(0, 120),
      starts_on: data.starts_on, ends_on: data.ends_on || null,
      handover_from_assignment_id: data.handover_from_assignment_id || null,
      handover_note: data.handover_note?.trim().slice(0, 500) || null,
    };
    const result = data.id
      ? await admin.from("leadership_assignments").update(payload).eq("id", data.id).select("*").single()
      : await admin.from("leadership_assignments").insert({ ...payload, created_by: context.userId }).select("*").single();
    if (result.error) throw new Error("Could not save leadership assignment.");
    await recordActivity(admin, context.userId, {
      action: data.id ? "update" : "create", entity: "leadership_assignment", entity_id: result.data.id,
      summary: `${data.id ? "Updated" : "Created"} leadership assignment: ${data.position}`,
    });
    return result.data;
  });
