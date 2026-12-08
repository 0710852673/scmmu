import {
  hasPermission,
  normalizeAuthorizationRole,
  PERMISSIONS,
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
const VALID_PERMISSIONS = new Set<string>(PERMISSIONS);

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

  const roles: string[] = [...new Set<string>((roleRows ?? []).map((row: { role: string }) => row.role))];
  // A database role row must never grant the owner identity. Super Admin is
  // derived exclusively from the server-only owner UUID.
  const normalizedRoles = [...new Set(roles
    .filter((role) => role !== "super_admin")
    .map((role) => normalizeAuthorizationRole(role))
    .filter((role): role is Role => role !== null && role !== "super_admin"))]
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
      // Custom roles may grant only known application permissions. They cannot
      // invent new capability keys or bypass the server's permission catalog.
      if (typeof permission === "string" && VALID_PERMISSIONS.has(permission)) {
        customPermissions.add(permission);
      }
    }
  }

  const configuredOwnerId = process.env.SCCMU_SUPER_ADMIN_USER_ID?.trim();
  const isSuperAdmin = Boolean(configuredOwnerId && configuredOwnerId === context.userId);
  const effectiveRoles: Role[] = isSuperAdmin
    ? ["super_admin", ...normalizedRoles]
    : normalizedRoles;

  return {
    userId: context.userId,
    roles,
    normalizedRoles: effectiveRoles,
    customPermissions: [...customPermissions],
    isSuperAdmin,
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

/** Require the one server-configured owner account. Fails closed until configured. */
export async function requireSuperAdmin(context: PortalContext): Promise<PortalAuthorization> {
  const access = await getPortalAuthorization(context);
  if (!access.isSuperAdmin) throw new Error("FORBIDDEN");
  return access;
}
