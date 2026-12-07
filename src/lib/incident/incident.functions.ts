import { createServerFn } from "@tanstack/react-start";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { requirePortalPermission } from "@/lib/security/authorization.server";
import { recordActivity } from "@/lib/audit.server";
import { INCIDENT_SEVERITIES, INCIDENT_STATUSES, createSafeIncident } from "./contracts";

export const listOperationalIncidents = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: { status?: string } | undefined) => {
    const value = input ?? {};
    if (value.status && value.status !== "all" && !INCIDENT_STATUSES.includes(value.status as any)) {
      throw new Error("Invalid incident status");
    }
    return value;
  })
  .handler(async ({ data, context }) => {
    await requirePortalPermission(context, "incidents.read");
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    let query = (supabaseAdmin as any).from("operational_incidents").select("*")
      .order("created_at", { ascending: false }).limit(250);
    if (data.status && data.status !== "all") query = query.eq("status", data.status);
    const { data: rows, error } = await query;
    if (error) throw new Error("Could not load operational incidents.");
    return (rows ?? []).map((row: any) => createSafeIncident({
      id: row.id, title: row.title, description: row.description,
      severity: row.severity, status: row.status, metadata: row.metadata,
      createdAt: row.created_at, createdBy: row.created_by,
    }));
  });

export const createOperationalIncident = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: { title: string; description?: string; severity: string; metadata?: Record<string, unknown> }) => {
    if (!input || typeof input.title !== "string" || typeof input.description !== "string" && input.description !== undefined) {
      throw new Error("Invalid incident details");
    }
    if (!INCIDENT_SEVERITIES.includes(input.severity as any)) throw new Error("Invalid incident severity");
    return input;
  })
  .handler(async ({ data, context }) => {
    await requirePortalPermission(context, "incidents.write");
    const safe = createSafeIncident({
      id: crypto.randomUUID(), title: data.title, description: data.description ?? "",
      severity: data.severity as any, metadata: data.metadata,
      createdAt: new Date().toISOString(), createdBy: context.userId,
    });
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { data: row, error } = await (supabaseAdmin as any).from("operational_incidents")
      .insert({
        title: safe.title, description: safe.description, severity: safe.severity,
        status: "open", metadata: safe.metadata, created_by: context.userId,
      }).select("*").single();
    if (error || !row) throw new Error("Could not create incident.");
    await recordActivity(supabaseAdmin as any, context.userId, {
      action: "incident.created",
      entity: "operational_incident",
      entity_id: row.id,
      summary: "Operational incident recorded",
      meta: { severity: row.severity, status: row.status },
    });
    return createSafeIncident({
      id: row.id, title: row.title, description: row.description, severity: row.severity,
      status: row.status, metadata: row.metadata, createdAt: row.created_at, createdBy: row.created_by,
    });
  });

export const updateOperationalIncident = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: { id: string; status: string }) => {
    if (!input?.id || !/^[0-9a-f-]{36}$/i.test(input.id)) throw new Error("Invalid incident ID");
    if (!INCIDENT_STATUSES.includes(input.status as any)) throw new Error("Invalid incident status");
    return input;
  })
  .handler(async ({ data, context }) => {
    await requirePortalPermission(context, "incidents.write");
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const patch: Record<string, unknown> = {
      status: data.status, updated_at: new Date().toISOString(),
      resolved_by: data.status === "resolved" ? context.userId : null,
      resolved_at: data.status === "resolved" ? new Date().toISOString() : null,
    };
    const { data: row, error } = await (supabaseAdmin as any).from("operational_incidents")
      .update(patch).eq("id", data.id).select("*").single();
    if (error || !row) throw new Error("Could not update incident.");
    await recordActivity(supabaseAdmin as any, context.userId, {
      action: "incident.status_changed",
      entity: "operational_incident",
      entity_id: row.id,
      summary: "Operational incident status updated",
      meta: { status: row.status },
    });
    return createSafeIncident({
      id: row.id, title: row.title, description: row.description, severity: row.severity,
      status: row.status, metadata: row.metadata, createdAt: row.created_at, createdBy: row.created_by,
    });
  });
