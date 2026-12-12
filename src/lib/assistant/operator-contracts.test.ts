import { describe, expect, it } from "vitest";
import { NovaOperatorActionSchema } from "./operator-contracts";

describe("Nova Operator action contract", () => {
  it("requires explicit confirmation for every action", () => {
    expect(NovaOperatorActionSchema.safeParse({
      type: "incident_create", title: "Cable issue", severity: "medium", confirmed: false,
    }).success).toBe(false);
  });

  it("rejects actions outside the allowlist", () => {
    expect(NovaOperatorActionSchema.safeParse({
      type: "send_message", recipient: "unknown", confirmed: true,
    }).success).toBe(false);
  });

  it("accepts a valid booking status proposal", () => {
    expect(NovaOperatorActionSchema.safeParse({
      type: "booking_status",
      id: "123e4567-e89b-12d3-a456-426614174000",
      status: "confirmed",
      confirmed: true,
    }).success).toBe(true);
  });

  it("accepts only explicit contribution review decisions", () => {
    expect(NovaOperatorActionSchema.safeParse({
      type: "contribution_review",
      id: "123e4567-e89b-12d3-a456-426614174000",
      status: "approved",
      confirmed: true,
    }).success).toBe(true);
    expect(NovaOperatorActionSchema.safeParse({
      type: "contribution_review",
      id: "123e4567-e89b-12d3-a456-426614174000",
      status: "approved",
      confirmed: false,
    }).success).toBe(false);
  });

  it("rejects invalid record identifiers and status values", () => {
    expect(NovaOperatorActionSchema.safeParse({
      type: "incident_status", id: "not-a-uuid", status: "resolved", confirmed: true,
    }).success).toBe(false);
    expect(NovaOperatorActionSchema.safeParse({
      type: "incident_status", id: "123e4567-e89b-12d3-a456-426614174000", status: "deleted", confirmed: true,
    }).success).toBe(false);
  });
});
