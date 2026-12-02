import {
  hasPermission,
  normalizeAuthorizationRole,
  type AuthorizationSubject,
  type Permission,
  type Role,
} from "./authorization";

type PortalContext = { supabase: any; userId: string };

export type PortalAuthorization = {
  userId: string;
  roles: string[];
  normalizedRoles: Role[];
  customPermissions: string[];
  isSuperAdmin: boolean;
};

const ROLE_PRIORITY: Record<Role, number> = {
  super_admin: 5,
  admin: 4,
  tic: 3,
  head: 2,
  member: 1,
};

/**
 * Resolve permissions from the authenticated database session.
 * Never accept role names or permission arrays from browser input.
 */
export async function getPortalAuthorization(context: PortalContext): Promise<PortalAuthorization> {
  const { data: roleRows, error: roleError } = await context.supabase
    .from("user_roles")
    .select("role")
    .eq("user_id", context.userId);
  if (roleError) throw new Error("Could not verify portal role.");

  const roles = [...new Set((roleRows ?? []).map((row: { role: string }) => row.role))];
  const normalizedRoles = [...new Set(roles
    .map((role) => normalizeAuthorizationRole(role))
    .filter((role): role is Role => role !== null))]
    .sort((a, b) => ROLE_PRIORITY[b] - ROLE_PRIORITY[a]);

  const { data: assignments, error: assignmentError } = await context.supabase
    .from("user_permission_roles")
    .select("permission_roles(active,permissions)")
    .eq("user_id", context.userId);
  if (assignmentError) throw new Error("Could not verify custom portal permissions.");

  const customPermissions = new Set<string>();
  for (const assignment of assignments ?? []) {
    const role = assignment.permission_roles as { active?: boolean; permissions?: string[] } | null;
    if (!role?.active || !Array.isArray(role.permissions)) continue;
    for (const permission of role.permissions) {
      if (typeof permission === "string" && /^[a-z][a-z0-9_.]{1,63}$/i.test(permission)) {
        customPermissions.add(permission);
      }
    }
  }

  return {
    userId: context.userId,
    roles,
    normalizedRoles,
    customPermissions: [...customPermissions],
    isSuperAdmin: normalizedRoles.includes("super_admin"),
  };
}

export async function requirePortalPermission(
  context: PortalContext,
  permission: Permission,
): Promise<PortalAuthorization> {
  const access = await getPortalAuthorization(context);
  const roleAllowed = access.normalizedRoles.some((role) =>
    hasPermission({ userId: context.userId, role } satisfies AuthorizationSubject, permission),
  );
  if (!roleAllowed && !access.customPermissions.includes(permission)) {
    throw new Error("FORBIDDEN");
  }
  return access;
}

export async function requireLegacyAdministrator(context: PortalContext): Promise<PortalAuthorization> {
  const access = await getPortalAuthorization(context);
  if (!access.roles.includes("administrator") && !access.isSuperAdmin) {
    throw new Error("FORBIDDEN");
  }
  return access;
}
