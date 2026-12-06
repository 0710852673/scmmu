import { normalizePermissionKeys, SUPER_ADMIN_ROLE } from "./permissions";

export type AuthorizationActor = {
  userId: string | null;
  role: string | null;
  permissions?: readonly string[];
};

export type AuthorizationRequirement = {
  permission?: string;
  allowRoles?: readonly string[];
  allowSuperAdmin?: boolean;
};

export type AuthorizationDecision = {
  allowed: boolean;
  reason: "missing_actor" | "missing_requirement" | "role_allowed" | "permission_allowed" | "super_admin_allowed" | "denied";
};

export function authorizeRoute(
  actor: AuthorizationActor | null | undefined,
  requirement: AuthorizationRequirement | null | undefined,
): AuthorizationDecision {
  if (!actor?.userId) return { allowed: false, reason: "missing_actor" };
  if (!requirement || (!requirement.permission && !requirement.allowRoles?.length && !requirement.allowSuperAdmin)) {
    return { allowed: false, reason: "missing_requirement" };
  }
  const role = String(actor.role ?? "").trim().toLowerCase();
  if (requirement.allowSuperAdmin && role === SUPER_ADMIN_ROLE) {
    return { allowed: true, reason: "super_admin_allowed" };
  }
  if (requirement.allowRoles?.some((value) => String(value).trim().toLowerCase() === role)) {
    return { allowed: true, reason: "role_allowed" };
  }
  const permissions = normalizePermissionKeys(actor.permissions);
  if (requirement.permission && permissions.includes(requirement.permission)) {
    return { allowed: true, reason: "permission_allowed" };
  }
  return { allowed: false, reason: "denied" };
}
