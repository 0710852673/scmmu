import { describe, expect, it } from "vitest";
import { memberProfilePatchSchema } from "./member-profile-patch";

describe("privileged member profile patch", () => {
  it("rejects fields outside the declared editor contract", () => {
    for (const field of ["active", "id", "admission_number", "org_position", "created_at", "role"]) {
      expect(memberProfilePatchSchema.safeParse({ [field]: "injected" }).success).toBe(false);
    }
  });
  it("preserves legitimate member edits and nullable fields", () => {
    expect(memberProfilePatchSchema.parse({ full_name: "Member", email: "member@example.org", bio: null, primary_division: "photography" }))
      .toEqual({ full_name: "Member", email: "member@example.org", bio: null, primary_division: "photography" });
  });
  it("rejects invalid field types and malformed email addresses", () => {
    expect(memberProfilePatchSchema.safeParse({ full_name: { active: true } }).success).toBe(false);
    expect(memberProfilePatchSchema.safeParse({ email: "not-an-email" }).success).toBe(false);
  });
});