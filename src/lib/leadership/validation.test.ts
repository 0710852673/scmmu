import { describe, expect, it } from "vitest";
import { validateLeadershipAssignment } from "./validation";

describe("leadership assignment validation", () => {
  it("rejects malformed or inverted terms", () => {
    expect(validateLeadershipAssignment({
      memberId: "",
      position: "",
      termStart: "2026/01/01",
      termEnd: "2025-01-01",
    })).toHaveLength(4);
  });

  it("accepts a valid annual assignment", () => {
    expect(validateLeadershipAssignment({
      memberId: "m1",
      position: "Director",
      termStart: "2026-01-01",
      termEnd: "2026-12-31",
    })).toEqual([]);
  });
});
