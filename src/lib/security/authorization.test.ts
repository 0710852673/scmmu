import { describe, expect, it } from "vitest";
import { canManageRole, hasPermission, isSingleSuperAdminInvariant, requirePermission } from "./authorization";

describe("authorization policy", () => {
  const root = { userId: "root", role: "super_admin" as const };
  const admin = { userId: "admin", role: "admin" as const };
  const member = { userId: "member", role: "member" as const };

  it("denies absent, inactive and malformed subjects", () => {
    expect(hasPermission(null, "members.read")).toBe(false);
    expect(hasPermission({ ...admin, isActive: false }, "members.read")).toBe(false);
    expect(hasPermission({ ...admin, userId: " " }, "members.read")).toBe(false);
    expect(() => requirePermission(member, "content.restore")).toThrow("FORBIDDEN");
  });

  it("keeps Super Admin creation and role management exclusive", () => {
    expect(canManageRole(root, "admin")).toBe(true);
    expect(canManageRole(root, "super_admin")).toBe(false);
    expect(canManageRole(admin, "member")).toBe(false);
    expect(isSingleSuperAdminInvariant([root, admin])).toBe(true);
    expect(isSingleSuperAdminInvariant([root, { ...admin, role: "super_admin" }])).toBe(false);
    expect(isSingleSuperAdminInvariant([admin, member])).toBe(false);
  });
});
