import { describe, expect, it } from "vitest";
import {
  ALL_PERMISSIONS,
  SUPER_ADMIN_ROLE,
  isDelegatedRoleAssignable,
  normalizePermissionKeys,
} from "../permissions";

describe("permission safety helpers", () => {
  it("never permits delegation of the owner-only Super Admin role", () => {
    expect(isDelegatedRoleAssignable(SUPER_ADMIN_ROLE)).toBe(false);
    expect(isDelegatedRoleAssignable(" super_admin ")).toBe(false);
    expect(isDelegatedRoleAssignable("administrator")).toBe(true);
  });

  it("normalizes and allowlists permission keys deterministically", () => {
    expect(normalizePermissionKeys([
      " projects.edit ",
      "unknown.permission",
      "projects.edit",
      ALL_PERMISSIONS[0],
    ])).toEqual([ALL_PERMISSIONS[0], "projects.edit"].sort());
  });

  it("handles empty input without throwing", () => {
    expect(normalizePermissionKeys(undefined)).toEqual([]);
    expect(normalizePermissionKeys(null)).toEqual([]);
  });
});
