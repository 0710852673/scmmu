import { describe, expect, it } from "vitest";
import { exportTemplateConfig, importTemplateConfig, validateReleaseLetterTemplate } from "./release-letters/template-contracts";
import { validateLeadershipHistory } from "./leadership/history-contracts";
import { createRevision, compareRevisionKeys, canRestoreRevision } from "./content/revision-contracts";
import { shouldNotifyBooking, validateBooking } from "./services/booking-contracts";

describe("SCCMU 2.0 vertical contracts", () => {
  it("rejects unsafe release-letter templates and round-trips safe packages", () => {
    const template = {
      id: "classic-v1", name: "Classic", preset: "classic" as const, version: 1,
      page: { widthMm: 210, heightMm: 297, marginMm: 18 },
      fields: [{ key: "member.name", label: "Name", required: true, xMm: 20, yMm: 30, widthMm: 80, heightMm: 8 }],
    };
    expect(validateReleaseLetterTemplate(template)).toEqual([]);
    expect(importTemplateConfig(exportTemplateConfig(template))).toEqual(template);
    expect(validateReleaseLetterTemplate({ ...template, fields: [{ ...template.fields[0], key: "member.name" }, { ...template.fields[0], key: "member.name" }] })).not.toEqual([]);
  });

  it("validates leadership history and handover references", () => {
    expect(validateLeadershipHistory(
      [{ id: "t2026", academicYear: "2026", startsOn: "2026-01-01", status: "active" }],
      [{ id: "a1", termId: "t2026", memberId: "m1", position: "Director", startsOn: "2026-01-01", handoverFromAssignmentId: "missing" }],
    )).not.toEqual([]);
  });

  it("increments revisions, detects changes, and protects restore", () => {
    const first = createRevision({ id: "r1", entityType: "page", entityId: "p1", createdAt: "2026-12-01T00:00:00Z", summary: "initial", snapshot: { title: "A" } });
    const second = createRevision({ id: "r2", entityType: "page", entityId: "p1", createdAt: "2026-12-01T00:00:01Z", summary: "edit", snapshot: { title: "B" }, previous: first });
    expect(second.version).toBe(2);
    expect(compareRevisionKeys(first.snapshot, second.snapshot)).toEqual(["title"]);
    expect(canRestoreRevision({ role: "member" })).toBe(false);
    expect(canRestoreRevision({ role: "admin" })).toBe(true);
  });

  it("blocks invalid confirmed bookings and exposes notification eligibility", () => {
    const booking = { id: "b1", service: "Camera", startsAt: "2026-12-02T09:00:00Z", endsAt: "2026-12-02T10:00:00Z", requestedBy: "m1", status: "confirmed" as const, notification: "pending" as const };
    expect(validateBooking(booking)).toEqual([]);
    expect(shouldNotifyBooking(booking)).toBe(true);
    expect(validateBooking({ ...booking, endsAt: booking.startsAt })).not.toEqual([]);
  });
});
