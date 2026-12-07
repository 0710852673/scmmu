import { createServerFn } from "@tanstack/react-start";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { getPortalAuthorization, requireSuperAdmin } from "@/lib/security/authorization.server";
import { ALL_PERMISSIONS } from "@/lib/permissions";

function validatePermissionList(values: unknown): string[] {
  if (!Array.isArray(values) || values.length > ALL_PERMISSIONS.length) throw new Error("Invalid permission list");
  const permissions = [...new Set(values)];
  if (permissions.some((value) => typeof value !== "string" || !ALL_PERMISSIONS.includes(value as any))) {
    throw new Error("Unknown permission requested");
  }
  return permissions as string[];
}

export const getPermissionAdminAccess = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const access = await getPortalAuthorization(context);
    return { ok: access.isSuperAdmin };
  });

export const savePermissionRole = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: { id?: string; key: string; name: string; description?: string | null; permissions: string[]; active: boolean }) => {
    if (!input || typeof input.name !== "string" || !input.name.trim() || input.name.trim().length > 80) {
      throw new Error("Role name must contain 1–80 characters");
    }
    const key = String(input.key || input.name).trim().toLowerCase().replace(/[^a-z0-9]+/g, "_").replace(/^_|_$/g, "").slice(0, 64);
    if (!key) throw new Error("A valid role key is required");
    if (input.description && input.description.length > 300) throw new Error("Description is too long");
    if (typeof input.active !== "boolean") throw new Error("Invalid role state");
    return { ...input, key, name: input.name.trim(), description: input.description?.trim() || null, permissions: validatePermissionList(input.permissions) };
  })
  .handler(async ({ data, context }) => {
    await requireSuperAdmin(context);
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const admin = supabaseAdmin as any;
    const payload = { key: data.key, name: data.name, description: data.description, permissions: data.permissions, active: data.active };
    const result = data.id
      ? await admin.from("permission_roles").update(payload).eq("id", data.id).select("*").single()
      : await admin.from("permission_roles").insert(payload).select("*").single();
    if (result.error) throw new Error("Could not save permission role.");
    return result.data;
  });

export const deletePermissionRole = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: { id: string }) => {
    if (!input?.id || !/^[0-9a-f-]{36}$/i.test(input.id)) throw new Error("Invalid permission role ID");
    return input;
  })
  .handler(async ({ data, context }) => {
    await requireSuperAdmin(context);
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { error } = await (supabaseAdmin as any).from("permission_roles").delete().eq("id", data.id);
    if (error) throw new Error("Could not delete permission role.");
    return { ok: true };
  });

export const assignPermissionRole = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: { userId: string; roleId: string }) => {
    if (!/^[0-9a-f-]{36}$/i.test(input?.userId ?? "") || !/^[0-9a-f-]{36}$/i.test(input?.roleId ?? "")) {
      throw new Error("Choose a valid member and permission role");
    }
    return input;
  })
  .handler(async ({ data, context }) => {
    await requireSuperAdmin(context);
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const admin = supabaseAdmin as any;
    const [member, role, existing] = await Promise.all([
      admin.from("profiles").select("id").eq("id", data.userId).maybeSingle(),
      admin.from("permission_roles").select("id,active").eq("id", data.roleId).maybeSingle(),
      admin.from("user_permission_roles").select("id").eq("user_id", data.userId).eq("role_id", data.roleId).maybeSingle(),
    ]);
    if (member.error || !member.data) throw new Error("Member not found.");
    if (role.error || !role.data?.active) throw new Error("Permission role is unavailable.");
    if (existing.data) return { ok: true, alreadyAssigned: true };
    const { error } = await admin.from("user_permission_roles").insert({
      user_id: data.userId, role_id: data.roleId, assigned_by: context.userId,
    });
    if (error) throw new Error("Could not assign permission role.");
    return { ok: true, alreadyAssigned: false };
  });

export const unassignPermissionRole = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: { assignmentId: string }) => {
    if (!/^[0-9a-f-]{36}$/i.test(input?.assignmentId ?? "")) throw new Error("Invalid assignment ID");
    return input;
  })
  .handler(async ({ data, context }) => {
    await requireSuperAdmin(context);
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { error } = await (supabaseAdmin as any).from("user_permission_roles").delete().eq("id", data.assignmentId);
    if (error) throw new Error("Could not remove permission assignment.");
    return { ok: true };
  });
