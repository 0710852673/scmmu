import { createServerFn } from "@tanstack/react-start";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { requirePortalPermission } from "@/lib/security/authorization.server";
import { buildReportExport, sanitizeReportFields, type ReportKind } from "./export-contracts";

const REPORT_KINDS: ReportKind[] = ["members", "board", "activity", "points", "release_letters"];

export const exportPortalReport = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: { kind: string; format: "csv" | "json"; fields: string[] }) => {
    if (!input || !REPORT_KINDS.includes(input.kind as ReportKind)) throw new Error("Unsupported report type");
    if (input.format !== "csv" && input.format !== "json") throw new Error("Unsupported export format");
    if (!Array.isArray(input.fields) || input.fields.length > 50) throw new Error("Invalid report fields");
    const fields = sanitizeReportFields(input.fields);
    if (!fields.length) throw new Error("Choose at least one allowed report field");
    return { kind: input.kind as ReportKind, format: input.format, fields };
  })
  .handler(async ({ data, context }) => {
    await requirePortalPermission(context, "reports.export");
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const admin = supabaseAdmin as any;
    let rows: Record<string, unknown>[] = [];

    if (data.kind === "members") {
      const { data: members, error } = await admin.from("profiles")
        .select("id,full_name,created_at").order("created_at", { ascending: false }).limit(2000);
      if (error) throw new Error("Could not load member report.");
      rows = (members ?? []).map((m: any) => ({
        memberId: m.id, name: m.full_name ?? "", status: "registered",
        division: "", joinedAt: m.created_at ?? "",
      }));
    } else if (data.kind === "board") {
      const [assignments, terms, profiles] = await Promise.all([
        admin.from("leadership_assignments").select("*").order("starts_on", { ascending: false }).limit(1000),
        admin.from("leadership_terms").select("id,academic_year"),
        admin.from("profiles").select("id,full_name"),
      ]);
      if (assignments.error || terms.error || profiles.error) throw new Error("Could not load leadership report.");
      const termById = new Map((terms.data ?? []).map((t: any) => [t.id, t.academic_year]));
      const nameById = new Map((profiles.data ?? []).map((p: any) => [p.id, p.full_name]));
      rows = (assignments.data ?? []).map((a: any) => ({
        position: a.position, memberName: nameById.get(a.member_id) ?? "",
        term: termById.get(a.term_id) ?? "", startsAt: a.starts_on ?? "", endsAt: a.ends_on ?? "",
      }));
    } else if (data.kind === "activity") {
      const { data: activity, error } = await admin.from("activity_logs")
        .select("action,entity,summary,created_at").order("created_at", { ascending: false }).limit(2000);
      if (error) throw new Error("Could not load activity report.");
      rows = (activity ?? []).map((a: any) => ({
        event: a.summary ?? a.action, date: a.created_at ?? "", category: a.entity ?? a.action, points: "",
      }));
    } else if (data.kind === "points") {
      const [points, profiles] = await Promise.all([
        admin.from("points_log").select("points,created_at,member_id").order("created_at", { ascending: false }).limit(2000),
        admin.from("profiles").select("id,full_name"),
      ]);
      if (points.error || profiles.error) throw new Error("Could not load points report.");
      const nameById = new Map((profiles.data ?? []).map((p: any) => [p.id, p.full_name]));
      rows = (points.data ?? []).map((p: any) => ({
        memberName: nameById.get(p.member_id) ?? "", total: p.points ?? 0,
        period: p.created_at ? String(p.created_at).slice(0, 10) : "",
      }));
    } else if (data.kind === "release_letters") {
      const [letters, members] = await Promise.all([
        admin.from("release_letters").select("id,ref_no,event_name,letter_date,status").order("created_at", { ascending: false }).limit(1000),
        admin.from("release_letter_members").select("letter_id,full_name"),
      ]);
      if (letters.error || members.error) throw new Error("Could not load release-letter report.");
      const memberByLetter = new Map<string, string[]>();
      for (const member of members.data ?? []) {
        const names = memberByLetter.get(member.letter_id) ?? [];
        names.push(member.full_name);
        memberByLetter.set(member.letter_id, names);
      }
      rows = (letters.data ?? []).map((letter: any) => ({
        reference: letter.ref_no, memberName: (memberByLetter.get(letter.id) ?? []).join("; "),
        event: letter.event_name, issuedAt: letter.letter_date, status: letter.status,
      }));
    }

    return {
      filename: `sccmu-${data.kind}-${new Date().toISOString().slice(0, 10)}.${data.format}`,
      mimeType: data.format === "csv" ? "text/csv;charset=utf-8" : "application/json;charset=utf-8",
      content: buildReportExport({
        kind: data.kind, role: "admin", format: data.format,
        requestedFields: data.fields, isActive: true,
      }, rows),
      rowCount: rows.length,
    };
  });
