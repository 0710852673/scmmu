import { describe, expect, it } from "vitest";
import { normalizeDiagnosticEvent, sanitizeDiagnosticMetadata } from "../diagnostic-events";

describe("diagnostic event safety", () => {
  it("redacts private metadata and bounds scalar values", () => {
    const metadata = sanitizeDiagnosticMetadata({
      route: "/portal/admin/errors",
      password: "do-not-log",
      ip: "127.0.0.1",
      attempt: 3,
      nested: { unsafe: true },
    });
    expect(metadata).toEqual({ route: "/portal/admin/errors", attempt: 3 });
  });

  it("normalizes invalid severity and status to safe defaults", () => {
    expect(normalizeDiagnosticEvent({
      code: "  DB_TIMEOUT ",
      message: "  timeout  ",
      severity: "not-real" as never,
      status: "not-real" as never,
    })).toMatchObject({ code: "DB_TIMEOUT", message: "timeout", severity: "error", status: "open" });
  });
});
