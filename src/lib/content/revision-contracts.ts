export type Revision<T> = {
  id: string;
  entityType: string;
  entityId: string;
  version: number;
  createdAt: string;
  createdBy?: string;
  summary: string;
  snapshot: T;
};

export function createRevision<T>(
  revision: Omit<Revision<T>, "version"> & { previous?: Revision<T> },
): Revision<T> {
  const { previous, ...next } = revision;
  return { ...next, version: (previous?.version ?? 0) + 1, summary: next.summary.trim().slice(0, 240) };
}

export function compareRevisionKeys<T extends Record<string, unknown>>(
  before: T,
  after: T,
): readonly string[] {
  return [...new Set([...Object.keys(before), ...Object.keys(after)])]
    .filter((key) => JSON.stringify(before[key]) !== JSON.stringify(after[key]))
    .sort();
}

export function canRestoreRevision(
  actor: { role: "super_admin" | "admin" | "head" | "tic" | "member" } | null | undefined,
): boolean {
  return actor?.role === "super_admin" || actor?.role === "admin";
}
