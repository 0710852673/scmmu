import { describe, expect, it } from "vitest";
import { canAccessPortalModule } from "./portal-modules";

describe("portal module navigation access", () => {
  it("keeps release letters available to the existing letter roles only", () => {
    expect(canAccessPortalModule(["section_head"], "/portal/admin/release-letters")).toBe(true);
    expect(canAccessPortalModule(["member"], "/portal/admin/release-letters")).toBe(false);
  });

  it("shows leadership history to TICs and heads but not ordinary members", () => {
    expect(canAccessPortalModule(["tic"], "/portal/admin/leadership-history")).toBe(true);
    expect(canAccessPortalModule(["executive_board"], "/portal/admin/leadership-history")).toBe(true);
    expect(canAccessPortalModule(["member"], "/portal/admin/leadership-history")).toBe(false);
  });

  it("limits revision history to administrators and super admins", () => {
    expect(canAccessPortalModule(["administrator"], "/portal/admin/revisions")).toBe(true);
    expect(canAccessPortalModule(["tic"], "/portal/admin/revisions")).toBe(false);
  });

  it("allows TICs to read incidents without exposing the register to heads", () => {
    expect(canAccessPortalModule(["tic"], "/portal/admin/incidents")).toBe(true);
    expect(canAccessPortalModule(["section_head"], "/portal/admin/incidents")).toBe(false);
  });

  it("limits exports to administrators and super admins", () => {
    expect(canAccessPortalModule(["super_admin"], "/portal/admin/reports")).toBe(true);
    expect(canAccessPortalModule(["section_head"], "/portal/admin/reports")).toBe(false);
  });

  it("does not expose modules while roles are still loading", () => {
    expect(canAccessPortalModule(undefined, "/portal/admin/incidents")).toBe(false);
  });
});
