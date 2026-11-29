import { describe, expect, it } from "vitest";
import { sanitizeIncidentMetadata, sanitizeIncidentText } from "./sanitize";

describe("incident sanitization", () => {
  it("drops secrets and direct personal identifiers", () => {
    expect(sanitizeIncidentMetadata({
      token: "secret",
      email: "member@example.com",
      ip: "127.0.0.1",
      feature: "release-letter",
      retryCount: 2,
    })).toEqual({ feature: "release-letter", retryCount: 2 });
  });

  it("bounds and normalizes incident text", () => {
    expect(sanitizeIncidentText("  hello\nworld\u0000 ")).toBe("hello world");
    expect(sanitizeIncidentText(42)).toBe("");
  });
});
