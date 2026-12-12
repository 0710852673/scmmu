import { describe, expect, it } from "vitest";
import { canManageMemberAccount, canManageRole, hasPermission, isSingleSuperAdminInvariant, normalizeAuthorizationRole, requirePermission } from "./authorization";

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

  it("maps the existing portal role names without promoting administrators to Super Admin", () => {
    expect(normalizeAuthorizationRole("administrator")).toBe("admin");
    expect(normalizeAuthorizationRole("executive_board")).toBe("head");
    expect(normalizeAuthorizationRole("section_head")).toBe("head");
    expect(normalizeAuthorizationRole("tic")).toBe("tic");
    expect(normalizeAuthorizationRole("unknown")).toBeNull();
    expect(hasPermission({ userId: "legacy-admin", role: "administrator" }, "reports.export")).toBe(true);
    expect(hasPermission({ userId: "legacy-admin", role: "administrator" }, "incidents.write")).toBe(true);
    expect(isSingleSuperAdminInvariant([{ userId: "legacy-admin", role: "administrator" }])).toBe(false);
  });

  it("allows Nova access to every portal role while preserving action permissions", () => {
    expect(hasPermission(root, "assistant.use")).toBe(true);
    expect(hasPermission(admin, "assistant.use")).toBe(true);
    expect(hasPermission({ userId: "head", role: "head" }, "assistant.use")).toBe(true);
    expect(hasPermission({ userId: "tic", role: "tic" }, "assistant.use")).toBe(true);\n    expect(hasPermission({ userId: "tic", role: "tic" }, "incidents.write")).toBe(false);
    expect(hasPermission(member, "assistant.use")).toBe(true);\n    expect(hasPermission(member, "incidents.write")).toBe(false);
  });

  it("limits award writes to member writers and contribution review to reviewers", () => {
    expect(hasPermission(admin, "members.write")).toBe(true);
    expect(hasPermission({ userId: "head", role: "head" }, "members.write")).toBe(false);
    expect(hasPermission({ userId: "head", role: "head" }, "content.review")).toBe(true);
    expect(hasPermission({ userId: "tic", role: "tic" }, "content.review")).toBe(true);
    expect(hasPermission(member, "content.review")).toBe(false);
  });

  it("protects administrator accounts and the single Super Admin account", () => {
    expect(canManageMemberAccount(false, false, false)).toBe(true);
    expect(canManageMemberAccount(false, true, false)).toBe(false);
    expect(canManageMemberAccount(true, true, false)).toBe(true);
    expect(canManageMemberAccount(true, false, true)).toBe(false);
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
