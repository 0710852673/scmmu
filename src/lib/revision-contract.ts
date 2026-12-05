export type RevisionRecord<T extends Record<string, unknown> = Record<string, unknown>> = {
  revisionId: string;
  entityType: string;
  entityId: string;
  revisionNumber: number;
  status: "draft" | "under_review" | "published" | "archived";
  authorId?: string | null;
  createdAt: string;
  snapshot: T;
};

export type RevisionDifference = {
  field: string;
  before: unknown;
  after: unknown;
};

export function compareRevisionSnapshots(
  before: Record<string, unknown>,
  after: Record<string, unknown>,
): RevisionDifference[] {
  const keys = new Set([...Object.keys(before), ...Object.keys(after)]);
  return [...keys].sort().flatMap((field) => {
    if (Object.is(before[field], after[field])) return [];
    return [{ field, before: before[field] ?? null, after: after[field] ?? null }];
  });
}

export function nextRevisionNumber(records: readonly RevisionRecord[]): number {
  return records.reduce((max, record) => Math.max(max, record.revisionNumber), 0) + 1;
}

export function restoreAsDraft<T extends Record<string, unknown>>(
  revision: RevisionRecord<T>,
  now = new Date().toISOString(),
): RevisionRecord<T> {
  return {
    ...revision,
    revisionId: `${revision.entityType}:${revision.entityId}:${revision.revisionNumber + 1}`,
    revisionNumber: revision.revisionNumber + 1,
    status: "draft",
    createdAt: now,
  };
}
