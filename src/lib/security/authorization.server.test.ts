import { afterEach, describe, expect, it } from "vitest";
import { getPortalAuthorization, requireSuperAdmin } from "./authorization.server";

const originalOwnerId = process.env.SCCMU_SUPER_ADMIN_USER_ID;

function context(roleRows: { role: string }[], assignments: unknown[] = []) {
  return {
    userId: "signed-in-user",
    supabase: {
      from(table: string) {
        return {
          select() { return this; },
          eq() {
            return Promise.resolve({
              data: table === "user_roles" ? roleRows : assignments,
              error: null,
            });
          },
        };
      },
    },
  };
}

afterEach(() => {
  if (originalOwnerId === undefined) delete process.env.SCCMU_SUPER_ADMIN_USER_ID;
  else process.env.SCCMU_SUPER_ADMIN_USER_ID = originalOwnerId;
});

describe("server authorization resolution", () => {
  it("deduplicates role strings without changing their normalized permissions", async () => {
    const access = await getPortalAuthorization(context([
      { role: "administrator" },
      { role: "administrator" },
      { role: "member" },
    ]));
    expect(access.roles).toEqual(["administrator", "member"]);
    expect(access.normalizedRoles).toEqual(["admin", "member"]);
  });
  it("never trusts a database super_admin role row", async () => {
    process.env.SCCMU_SUPER_ADMIN_USER_ID = "actual-owner";
    const access = await getPortalAuthorization(context([
      { role: "super_admin" },
      { role: "administrator" },
    ]));

    expect(access.isSuperAdmin).toBe(false);
    expect(access.normalizedRoles).toEqual(["admin"]);
  });

  it("grants Super Admin only to the configured owner UUID", async () => {
    process.env.SCCMU_SUPER_ADMIN_USER_ID = "signed-in-user";
    const access = await getPortalAuthorization(context([{ role: "administrator" }]));

    expect(access.isSuperAdmin).toBe(true);
    expect(access.normalizedRoles).toContain("super_admin");
    expect(access.normalizedRoles).toContain("admin");
  });

  it("fails closed when the owner UUID is not configured", async () => {
    delete process.env.SCCMU_SUPER_ADMIN_USER_ID;
    const access = await getPortalAuthorization(context([{ role: "administrator" }]));

    expect(access.isSuperAdmin).toBe(false);
    expect(access.normalizedRoles).not.toContain("super_admin");
  });

  it("denies legacy administrators owner-only permission management", async () => {
    process.env.SCCMU_SUPER_ADMIN_USER_ID = "actual-owner";
    await expect(requireSuperAdmin(context([{ role: "administrator" }]))).rejects.toThrow();
  });

  it("allows owner-only permission management only for the configured owner", async () => {
    process.env.SCCMU_SUPER_ADMIN_USER_ID = "signed-in-user";
    await expect(requireSuperAdmin(context([{ role: "administrator" }]))).resolves.toBeDefined();
  });

  it("accepts only known server permission keys from custom roles", async () => {
    process.env.SCCMU_SUPER_ADMIN_USER_ID = "actual-owner";
    const access = await getPortalAuthorization(context(
      [{ role: "member" }],
      [{ permission_roles: { active: true, permissions: ["members.write", "system.owner", "assistant.use"] } }],
    ));

    expect(access.customPermissions.sort()).toEqual(["assistant.use", "members.write"]);
  });
});
