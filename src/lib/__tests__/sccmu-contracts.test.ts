import { describe, expect, it } from "vitest";
import { isLeadershipTermValid, validateLeadershipTerm } from "../leadership-contract";
import { compareRevisionSnapshots, nextRevisionNumber, restoreAsDraft } from "../revision-contract";
import { serializeCsv } from "../export-safety";

describe("leadership contract", () => {
  it("rejects duplicate positions and invalid ranges", () => {
    const errors = validateLeadershipTerm({
      academicYear: "2026/2027",
      startsOn: "2026-01-01",
      endsOn: "2025-12-31",
      assignments: [
        { memberId: "m1", positionKey: "director", startsOn: "2026-01-01" },
        { memberId: "m2", positionKey: "director", startsOn: "2026-01-01" },
      ],
    });
    expect(errors.length).toBeGreaterThan(0);
    expect(isLeadershipTermValid({
      academicYear: "2026/2027",
      startsOn: "2026-01-01",
      endsOn: "2027-01-01",
      assignments: [{ memberId: "m1", positionKey: "director", startsOn: "2026-01-01" }],
    })).toBe(true);
  });
});

describe("revision contract", () => {
  it("compares snapshots and restores as draft", () => {
    expect(compareRevisionSnapshots({ title: "A" }, { title: "B" })).toEqual([
      { field: "title", before: "A", after: "B" },
    ]);
    const revision = { revisionId: "a:1:1", entityType: "announcement", entityId: "1", revisionNumber: 1, status: "published" as const, createdAt: "2026-12-05T00:00:00Z", snapshot: { title: "A" } };
    expect(nextRevisionNumber([revision])).toBe(2);
    expect(restoreAsDraft(revision, "2026-12-05T01:00:00Z").status).toBe("draft");
  });
});

describe("export safety", () => {
  it("escapes formula-like cells and quotes", () => {
    const csv = serializeCsv([{ title: "=HYPERLINK(1)", note: 'a"b' }]);
    expect(csv).toContain("'=HYPERLINK(1)");
    expect(csv).toContain('a""b');
  });
});
