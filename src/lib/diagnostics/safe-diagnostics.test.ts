import { describe, expect, it } from "vitest";
import { sanitizeDiagnostic } from "./safe-diagnostics";

describe("safe diagnostics", () => {
  it("removes sensitive keys and redacts identifiers inside otherwise safe values", () => {
    const result = sanitizeDiagnostic({
      code: "portal.failure", severity: "error",
      message: "Request failed for user@example.com from 192.168.1.5",
      metadata: { token: "secret", route: "/admin", note: "contact user@example.com", attempt: 2, ipAddress: "192.168.1.5" },
    });
    expect(result.metadata).toEqual({ route: "/admin", note: "contact [redacted]", attempt: 2 });
    expect(result.message).not.toContain("user@example.com");
    expect(result.message).not.toContain("192.168.1.5");
  });
});
