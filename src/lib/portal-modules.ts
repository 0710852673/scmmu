export const PORTAL_MODULE_PATHS = [
  "/portal/admin/release-letters",
  "/portal/admin/leadership-history",
  "/portal/admin/revisions",
  "/portal/admin/incidents",
  "/portal/admin/reports",
] as const;

export type PortalModulePath = (typeof PORTAL_MODULE_PATHS)[number];

const MODULE_ROLES: Record<PortalModulePath, readonly string[]> = {
  "/portal/admin/release-letters": ["administrator", "tic", "section_head", "executive_board"],
  "/portal/admin/leadership-history": ["administrator", "tic", "section_head", "executive_board", "super_admin"],
  "/portal/admin/revisions": ["administrator", "super_admin"],
  "/portal/admin/incidents": ["administrator", "tic", "super_admin"],
  "/portal/admin/reports": ["administrator", "super_admin"],
};

export function canAccessPortalModule(roles: readonly string[] | undefined, path: PortalModulePath) {
  return Boolean(roles?.some((role) => MODULE_ROLES[path].includes(role)));
}
