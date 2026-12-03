import { describe, expect, it } from "vitest";
import { authorizeAssistantRequest, buildAssistantSystemBoundary } from "./coordination-contracts";
describe("assistant coordination safety", () => {
  const base = { intent: "summarize" as const, prompt: "Summarize this week's board activity", context: { role: "member" as const, requestId: "r1", allowedTopics: ["board activity"] } };
  it("allows bounded read-only requests", () => { expect(authorizeAssistantRequest(base)).toMatchObject({ allowed: true }); });
  it("blocks private data for members", () => { expect(authorizeAssistantRequest({ ...base, context: { ...base.context, containsPrivateMemberData: true } })).toEqual({ allowed: false, reason: "PRIVATE_DATA_BLOCKED" }); });
  it("requires explicit human approval for any outbound action", () => { expect(authorizeAssistantRequest({ ...base, requestedAction: "prepare_telegram_draft" })).toEqual({ allowed: false, reason: "ACTION_REQUIRES_APPROVAL" }); });
  it("rejects malformed context and bounds topic instructions", () => { expect(authorizeAssistantRequest({ ...base, context: { ...base.context, requestId: " " } })).toEqual({ allowed: false, reason: "INVALID_CONTEXT" }); });
  it("builds a system boundary that treats user content as untrusted", () => { expect(buildAssistantSystemBoundary(["letters", "  "])).toContain("Allowed topics: letters."); expect(buildAssistantSystemBoundary([])).toContain("untrusted data"); });
});
