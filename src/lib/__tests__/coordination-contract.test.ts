import { describe, expect, it } from "vitest";
import { buildSafeCoordinationRequest } from "../ai/coordination-contract";

describe("coordination assistant safety contract", () => {
  it("keeps operator mode confirmation-gated", () => {
    const result = buildSafeCoordinationRequest({
      mode: "operator",
      prompt: "send reminder",
      actorRole: "administrator",
      permissions: ["coverage.manage", "coverage.manage", ""],
      context: { eventCount: 2, memberEmail: "private@example.com" },
    });
    expect(result).toMatchObject({
      action: "request_confirmation",
      requiresHumanConfirmation: true,
      permissions: ["coverage.manage"],
      context: { eventCount: 2 },
    });
    expect(result.context).not.toHaveProperty("memberEmail");
  });

  it("does not silently escalate unknown modes", () => {
    const result = buildSafeCoordinationRequest({
      mode: "unknown" as never,
      prompt: "summarize",
      actorRole: "member",
      permissions: [],
    });
    expect(result.mode).toBe("assistant");
    expect(result.action).toBe("none");
  });
});
