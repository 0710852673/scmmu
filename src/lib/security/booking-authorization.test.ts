import { describe, expect, it } from "vitest";
import { hasPermission } from "./authorization";

describe("booking management authorization", () => {
  it("allows designated staff roles to manage bookings", () => {
    for (const role of ["administrator", "tic", "section_head", "executive_board"] as const) {
      expect(hasPermission({ userId: "staff-user", role }, "coverage.manage")).toBe(true);
    }
  });

  it("denies members and unauthenticated subjects booking management", () => {
    expect(hasPermission({ userId: "member-user", role: "member" }, "coverage.manage")).toBe(false);
    expect(hasPermission(null, "coverage.manage")).toBe(false);
  });
});
