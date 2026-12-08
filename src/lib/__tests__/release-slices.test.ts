import { describe, expect, it } from "vitest";
import { authorizeRoute } from "../route-authorization";
import { normalizePermissionKeys } from "../permissions";
import { canExportReport, getReportDefinition } from "../report-contract";
import { canExecuteCoordinationAction, createCoordinationAuditEvent } from "../ai/coordination-audit";

describe("release slices", () => {
  it("fails closed for missing route actor and allows scoped permission", () => {
    expect(authorizeRoute(null, { permission: "members.view" }).allowed).toBe(false);
    expect(authorizeRoute({ userId: "u1", role: "administrator", permissions: ["members.view"] }, { permission: "members.view" }).allowed).toBe(true);
  });

  it("does not expose unknown report kinds or bypass report permissions", () => {
    expect(getReportDefinition("secrets")).toBeNull();
    expect(normalizePermissionKeys(["reports.export", "unknown.permission"])).toEqual(["reports.export"]);
    for (const kind of ["members", "leadership", "points", "release_letters", "activity"]) {
      expect(canExportReport(kind, ["reports.export"])).toBe(true);
    }
    expect(canExportReport("members", [])).toBe(false);
  });

  it("requires approval for operator actions", () => {
    const pending = createCoordinationAuditEvent({ requestId: "r1", mode: "operator", actorRole: "administrator", action: "request_confirmation", confirmed: false, outcome: "prepared" });
    const approved = createCoordinationAuditEvent({ requestId: "r2", mode: "operator", actorRole: "administrator", action: "request_confirmation", confirmed: true, outcome: "approved" });
    expect(canExecuteCoordinationAction(pending)).toBe(false);
    expect(canExecuteCoordinationAction(approved)).toBe(true);
  });
});
