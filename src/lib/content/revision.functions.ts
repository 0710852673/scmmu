import { createServerFn } from "@tanstack/react-start";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { requirePortalPermission } from "@/lib/security/authorization.server";
import { recordActivity } from "@/lib/audit.server";

const REVISION_TABLES = ["projects", "gallery_items", "announcements"] as const;
type RevisionTable = (typeof REVISION_TABLES)[number];

function isRevisionTable(value: unknown): value is RevisionTable {
  return typeof value === "string" && REVISION_TABLES.includes(value as RevisionTable);
}

export const listContentRevisions = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: { entityType?: string; entityId?: string } | undefined) => {
    const value = input ?? {};
    if (value.entityType && !isRevisionTable(value.entityType)) throw new Error("Unsupported content type");
    if (value.entityId && !/^[0-9a-f-]{36}$/i.test(value.entityId)) throw new Error("Invalid content ID");
    return value;
  })
  .handler(async ({ data, context }) => {
    await requirePortalPermission(context, "content.restore");
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    let query = (supabaseAdmin as any).from("content_revisions")
      .select("id,entity_type,entity_id,version,operation,snapshot,created_by,created_at")
      .order("created_at", { ascending: false })
      .limit(250);
    if (data.entityType) query = query.eq("entity_type", data.entityType);
    if (data.entityId) query = query.eq("entity_id", data.entityId);
    const { data: rows, error } = await query;
    if (error) throw new Error("Could not load content history.");
    return rows ?? [];
  });

export const restoreContentRevision = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: { revisionId: string }) => {
    if (!input?.revisionId || !/^[0-9a-f-]{36}$/i.test(input.revisionId)) throw new Error("Invalid revision ID");
    return input;
  })
  .handler(async ({ data, context }) => {
    await requirePortalPermission(context, "content.restore");
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const admin = supabaseAdmin as any;
    const { data: revision, error: revisionError } = await admin.from("content_revisions")
      .select("id,entity_type,entity_id,version,operation,snapshot")
      .eq("id", data.revisionId).single();
    if (revisionError || !revision) throw new Error("Revision not found.");
    if (!isRevisionTable(revision.entity_type) || !revision.snapshot || typeof revision.snapshot !== "object") {
      throw new Error("Revision data is invalid.");
    }

    const allowed = ["title", "description", "body", "caption", "image_url", "media_url", "category", "published", "review_status", "review_note", "deleted_at"];
    const patch = Object.fromEntries(
      Object.entries(revision.snapshot as Record<string, unknown>)
        .filter(([key]) => allowed.includes(key)),
    );
    if (revision.operation === "delete") patch.deleted_at = null;
    if (!Object.keys(patch).length) throw new Error("Revision contains no restorable fields.");

    const { data: restored, error } = await admin.from(revision.entity_type)
      .update(patch).eq("id", revision.entity_id).select("id").maybeSingle();
    if (error) throw new Error("Could not restore this revision.");
    if (!restored) throw new Error("The original content item no longer exists. Restore it from the trash first.");

    await recordActivity(admin, context.userId, {
      action: "restore_revision",
      entity: revision.entity_type,
      entity_id: revision.entity_id,
      summary: `Restored ${revision.entity_type} from revision ${revision.version}`,
      meta: { revision_id: revision.id, revision_version: revision.version },
    });
    return { ok: true, entityType: revision.entity_type, entityId: revision.entity_id };
  });
