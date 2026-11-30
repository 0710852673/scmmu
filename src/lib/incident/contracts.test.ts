import { describe, expect, it } from "vitest";
import { canReadIncidents, createSafeIncident } from "./contracts";

describe("incident contracts", () => {
  it("creates a privacy-safe incident record", () => {
    expect(createSafeIncident({
      id: "inc-1",
      title: "  Release letter failure ",
      description: "stack\ntrace",
      severity: "high",
      metadata: { token: "hidden", module: "release-letter" },
      createdAt: "2026-11-27T00:00:00.000Z",
      createdBy: "u1",
    })).toMatchObject({
      id: "inc-1",
      title: "Release letter failure",
      description: "stack trace",
      metadata: { module: "release-letter" },
      status: "open",
    });
  });

  it("limits incident visibility to authorized operational roles", () => {
    expect(canReadIncidents({ userId: "u1", role: "admin" })).toBe(true);
    expect(canReadIncidents({ userId: "u2", role: "member" })).toBe(false);
  });
});
