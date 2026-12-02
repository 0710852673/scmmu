import { describe, expect, it } from "vitest";
import { validateReleaseLetterTemplate, importTemplateConfig } from "./release-letters/template-contracts";
import { validateLeadershipHistory } from "./leadership/history-contracts";
import { validateBooking } from "./services/booking-contracts";
import { createRevision } from "./content/revision-contracts";

describe("SCCMU 2.0 edge-case regression coverage", () => {
  it("rejects release-letter fields outside printable bounds and malformed packages", () => {
    const template = {
      id: "t1", name: "Classic", preset: "classic" as const, version: 1,
      page: { widthMm: 210, heightMm: 297, marginMm: 18 },
      fields: [{ key: "member.name", label: "Name", required: true, xMm: 180, yMm: 30, widthMm: 40, heightMm: 8 }],
    };
    expect(validateReleaseLetterTemplate(template).some((error) => error.message.includes("printable"))).toBe(true);
    expect(() => importTemplateConfig("{broken")).toThrow("INVALID_TEMPLATE_PACKAGE");
    expect(() => importTemplateConfig(" ".repeat(65537))).toThrow("INVALID_TEMPLATE_PACKAGE");
  });

  it("rejects impossible dates and self-referential leadership handovers", () => {
    const errors = validateLeadershipHistory(
      [{ id: "t", academicYear: "2026", startsOn: "2026-02-30", status: "active" }],
      [{ id: "a", termId: "t", memberId: "m", position: "Director", startsOn: "2026-03-01", handoverFromAssignmentId: "a" }],
    );
    expect(errors.some((error) => error.path === "terms[0].startsOn")).toBe(true);
    expect(errors.some((error) => error.path === "assignments[0].handoverFromAssignmentId")).toBe(true);
  });

  it("rejects timezone-free and impossible booking dates", () => {
    const base = { id: "b", service: "Camera", requestedBy: "m", status: "confirmed" as const };
    expect(validateBooking({ ...base, startsAt: "2026-12-02T09:00", endsAt: "2026-12-02T10:00" }).some((error) => error.path === "time")).toBe(true);
    expect(validateBooking({ ...base, startsAt: "2026-02-30T09:00:00Z", endsAt: "2026-03-01T10:00:00Z" }).some((error) => error.path === "time")).toBe(true);
  });

  it("rejects revision chains that cross content entities", () => {
    const previous = { id: "r1", entityType: "page", entityId: "one", createdAt: "2026-12-01T00:00:00Z", summary: "first", snapshot: {}, version: 1 };
    expect(() => createRevision({ id: "r2", entityType: "page", entityId: "two", createdAt: "2026-12-02T00:00:00Z", summary: "next", snapshot: {}, previous })).toThrow("REVISION_ENTITY_MISMATCH");
  });
});
