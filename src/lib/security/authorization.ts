export const ROLES = ["super_admin", "admin", "head", "member", "tic"] as const;
export type Role = (typeof ROLES)[number];
export const PERMISSIONS = [
  "members.read", "members.write", "board.read", "board.write",
  "release_letters.read", "release_letters.write", "reports.export",
  "incidents.read", "incidents.write", "coverage.manage", "content.review", "content.restore", "assistant.use",
] as const;
export type Permission = (typeof PERMISSIONS)[number];
const ROLE_PERMISSIONS: Record<Role, readonly Permission[]> = {
  super_admin: PERMISSIONS,
  admin: [
    "members.read", "members.write", "board.read", "board.write",
    "release_letters.read", "release_letters.write", "reports.export",
    "incidents.read", "incidents.write", "coverage.manage", "content.review", "content.restore", "assistant.use",
  ],
  head: ["members.read", "board.read", "release_letters.read", "release_letters.write", "incidents.read", "coverage.manage", "content.review", "assistant.use"],
  tic: ["members.read", "board.read", "release_letters.read", "release_letters.write", "incidents.read", "coverage.manage", "content.review", "assistant.use"],
  member: ["members.read", "board.read", "release_letters.read", "assistant.use"],
};
/** Roles currently stored by the live SCCMU portal. Keep administrator distinct from Super Admin. */
export const LEGACY_APP_ROLES = ["administrator", "tic", "executive_board", "section_head", "member"] as const;
export type LegacyAppRole = (typeof LEGACY_APP_ROLES)[number];

/** Translate existing portal roles into policy roles without granting Super Admin implicitly. */
export function normalizeAuthorizationRole(role: string): Role | null {
  switch (role) {
    case "super_admin": return "super_admin";
    case "administrator":
    case "admin": return "admin";
    case "section_head":
    case "executive_board":
    case "head": return "head";
    case "tic": return "tic";
    case "member": return "member";
    default: return null;
  }
}
export type AuthorizationSubject = { userId: string; role: Role | LegacyAppRole; isActive?: boolean };
export function hasPermission(subject: AuthorizationSubject | null | undefined, permission: Permission): boolean {
  if (!subject || !subject.userId.trim() || subject.isActive === false) return false;
  const role = normalizeAuthorizationRole(subject.role);
  return role ? ROLE_PERMISSIONS[role].includes(permission) : false;
}
export function requirePermission(subject: AuthorizationSubject | null | undefined, permission: Permission): void {
  if (!hasPermission(subject, permission)) throw new Error("FORBIDDEN");
}
export function isSingleSuperAdminInvariant(subjects: readonly AuthorizationSubject[]): boolean {
  return subjects.filter((subject) => normalizeAuthorizationRole(subject.role) === "super_admin" && subject.isActive !== false).length === 1;
}
export function canManageRole(actor: AuthorizationSubject | null | undefined, targetRole: Role): boolean {
  return Boolean(actor && actor.isActive !== false && actor.userId.trim() &&
    normalizeAuthorizationRole(actor.role) === "super_admin" && targetRole !== "super_admin");
}


/** Account-management guard: only the configured Super Admin may manage admins; nobody deletes the owner. */
export function canManageMemberAccount(
  actorIsSuperAdmin: boolean,
  targetIsAdministrator: boolean,
  targetIsSuperAdmin: boolean,
): boolean {
  if (targetIsSuperAdmin) return false;
  return !targetIsAdministrator || actorIsSuperAdmin;
}
