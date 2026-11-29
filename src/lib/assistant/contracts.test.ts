import { describe, expect, it } from "vitest";
import { assertAssistantRequest } from "./contracts";

describe("assistant contracts", () => {
  const admin = { userId: "u1", role: "admin" as const };
  const member = { userId: "u2", role: "member" as const };
  const base = { provider: "mock" as const, prompt: "Summarize today's coverage", context: {
    purpose: "coordination" as const, organization: "SCCMU", allowedTopics: ["coverage"],
  }};

  it("allows only authorized coordination requests", () => {
    expect(() => assertAssistantRequest({ ...base, subject: admin })).not.toThrow();
    expect(() => assertAssistantRequest({ ...base, subject: member })).toThrow("FORBIDDEN");
  });

  it("rejects unsafe context and tool execution", () => {
    expect(() => assertAssistantRequest({ ...base, subject: admin, toolsEnabled: true })).toThrow("TOOLS_DISABLED");
    expect(() => assertAssistantRequest({ ...base, subject: admin, context: { ...base.context, organization: "other" } })).toThrow("INVALID_CONTEXT");
  });
});
