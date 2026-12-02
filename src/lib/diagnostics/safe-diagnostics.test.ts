import { describe, expect, it } from "vitest";
import { sanitizeDiagnostic } from "./safe-diagnostics";

describe("safe diagnostics", () => {
  it("removes sensitive metadata and bounds message size", () => {
    const result = sanitizeDiagnostic({
      code: " auth-failure ",
      severity: "warning",
      message: "x".repeat(800),
      metadata: { route: "/admin", token: "secret", email: "hidden@example.com", retry: 2 },
    });
    expect(result.code).toBe("auth-failure");
    expect(result.message).toHaveLength(500);
    expect(result.metadata).toEqual({ route: "/admin", retry: 2 });
  });
});
