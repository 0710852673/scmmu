import { describe, expect, it } from "vitest";
import { canReadIncidents, createSafeIncident } from "./contracts";
import { sanitizeIncidentMetadata } from "./sanitize";

describe("incident safety contracts", () => {
  it("normalizes records and rejects malformed status or dates", () => {
    const record = createSafeIncident({
      id: "inc-1", title: "  Release letter failure ", description: "stack\ntrace",
      severity: "high", metadata: { token: "secret", module: "release-letter" },
      createdAt: "2026-12-02T00:00:00Z", createdBy: "admin-1",
    });
    expect(record).toMatchObject({ title: "Release letter failure", description: "stack trace", status: "open", metadata: { module: "release-letter" } });
    expect(() => createSafeIncident({ id: "x", title: "bad", description: "", severity: "high", status: "unknown" as never, createdAt: "bad", createdBy: "u" })).toThrow();
  });

  it("filters sensitive keys and sensitive values", () => {
    expect(sanitizeIncidentMetadata({
      token: "secret", email: "a@b.com", harmless: "member@example.com",
      route: "/portal/admin/errors", attempts: 2, ip: "127.0.0.1",
    })).toEqual({ route: "/portal/admin/errors", attempts: 2 });
  });

  it("limits incident reads to authorized roles", () => {
    expect(canReadIncidents({ userId: "a", role: "admin" })).toBe(true);
    expect(canReadIncidents({ userId: "m", role: "member" })).toBe(false);
    expect(canReadIncidents({ userId: "a", role: "admin", isActive: false })).toBe(false);
  });
});
