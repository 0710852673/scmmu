import { describe, expect, it } from "vitest";
import { authorizeAssistantRequest, buildAssistantSystemBoundary } from "./coordination-contracts";

describe("assistant coordination safety", () => {
  const base = { intent: "summarize" as const, prompt: "Summarize this week's board activity", context: { role: "member" as const, requestId: "r1", allowedTopics: ["board activity"] } };
  it("allows bounded read-only requests", () => {
    expect(authorizeAssistantRequest(base)).toMatchObject({ allowed: true });
  });
  it("blocks private data for members", () => {
    expect(authorizeAssistantRequest({ ...base, context: { ...base.context, containsPrivateMemberData: true } })).toEqual({ allowed: false, reason: "PRIVATE_DATA_BLOCKED" });
  });
  it("never sends Telegram directly", () => {
    expect(authorizeAssistantRequest({ ...base, requestedAction: "prepare_telegram_draft" })).toEqual({ allowed: false, reason: "ACTION_REQUIRES_APPROVAL" });
  });
  it("builds a clear system boundary", () => {
    expect(buildAssistantSystemBoundary(["letters", "  "])).toContain("Allowed topics: letters.");
  });
});
