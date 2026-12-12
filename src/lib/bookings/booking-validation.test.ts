import { describe, expect, it } from "vitest";
import { validateBookingId, validateBookingStatusInput } from "./booking-validation";

describe("booking mutation validation", () => {
  const id = "9c2d1f30-3a2e-4b1a-8f30-1e3d2c4b5a60";

  it("accepts canonical UUIDs and rejects malformed identifiers", () => {
    expect(validateBookingId(id)).toBe(id);
    for (const invalid of ["", "a".repeat(36), "9c2d1f30-3a2e-4b1a-8f30-1e3d2c4b5a6z", null]) {
      expect(() => validateBookingId(invalid)).toThrow("Invalid booking ID");
    }
  });

  it("requires a reason for rejection and trims accepted input", () => {
    expect(() => validateBookingStatusInput({ id, status: "rejected" })).toThrow("A rejection reason is required");
    expect(validateBookingStatusInput({ id, status: "rejected", reason: "  Duplicate request  " })).toEqual({
      id, status: "rejected", reason: "Duplicate request",
    });
  });

  it("rejects unknown statuses, malformed reasons, and oversized reasons", () => {
    expect(() => validateBookingStatusInput({ id, status: "deleted" })).toThrow("Invalid booking status");
    expect(() => validateBookingStatusInput({ id, status: "confirmed", reason: 42 })).toThrow("Invalid rejection reason");
    expect(() => validateBookingStatusInput({ id, status: "rejected", reason: "x".repeat(501) })).toThrow("Rejection reason is too long");
  });
});
