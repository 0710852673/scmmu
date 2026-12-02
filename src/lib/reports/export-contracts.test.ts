import { describe, expect, it } from "vitest";
import { buildReportExport, canExportReport, sanitizeReportFields } from "./export-contracts";

describe("report export boundaries", () => {
  it("denies inactive users and unauthorized report categories", () => {
    expect(canExportReport({ kind: "members", role: "head", format: "json", requestedFields: ["name"] })).toBe(false);
    expect(canExportReport({ kind: "members", role: "admin", isActive: false, format: "json", requestedFields: ["name"] })).toBe(false);
  });
  it("removes sensitive and malformed fields", () => {
    expect(sanitizeReportFields(["name", "email", "name", "ipAddress", "member name"])).toEqual(["name"]);
  });
  it("uses an explicit allowlist and neutralizes spreadsheet formulas", () => {
    expect(buildReportExport({ kind: "activity", role: "head", format: "csv", requestedFields: ["event", "email"] }, [{ event: "=IMPORTXML(1)", email: "x@y" }])).toBe('"event"\n"\'=IMPORTXML(1)"');
    expect(() => buildReportExport({ kind: "activity", role: "head", format: "json", requestedFields: ["notAField"] }, [{}])).toThrow("REPORT_EXPORT_NO_ALLOWED_FIELDS");
  });
});
