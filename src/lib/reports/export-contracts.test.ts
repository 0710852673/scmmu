import { describe, expect, it } from "vitest";
import { buildReportExport, canExportReport, sanitizeReportFields } from "./export-contracts";

describe("report export boundaries", () => {
  it("protects member and release-letter exports", () => {
    expect(canExportReport({ kind: "members", role: "head", format: "json", requestedFields: ["name"] })).toBe(false);
    expect(canExportReport({ kind: "members", role: "admin", format: "json", requestedFields: ["name"] })).toBe(true);
  });
  it("removes sensitive fields and duplicate columns", () => {
    expect(sanitizeReportFields(["name", "email", "name", "ipAddress"])).toEqual(["name"]);
  });
  it("builds a restricted CSV payload", () => {
    expect(buildReportExport({ kind: "activity", role: "head", format: "csv", requestedFields: ["event", "email"] }, [{ event: "login", email: "x@y" }])).toBe("event\n\"login\"");
  });
});
