export type Revision<T> = {
  id: string; entityType: string; entityId: string; version: number;
  createdAt: string; createdBy?: string; summary: string; snapshot: T;
};

export function createRevision<T>(
  revision: Omit<Revision<T>, "version"> & { previous?: Revision<T> },
): Revision<T> {
  const { previous, ...next } = revision;
  if (!next.id.trim() || !next.entityType.trim() || !next.entityId.trim()) throw new Error("INVALID_REVISION_IDENTITY");
  if (!Number.isFinite(Date.parse(next.createdAt))) throw new Error("INVALID_REVISION_DATE");
  if (previous && (previous.entityType !== next.entityType || previous.entityId !== next.entityId)) {
    throw new Error("REVISION_ENTITY_MISMATCH");
  }
  if (previous && (!Number.isInteger(previous.version) || previous.version < 1)) throw new Error("INVALID_PREVIOUS_VERSION");
  return { ...next, version: (previous?.version ?? 0) + 1, summary: next.summary.trim().slice(0, 240) };
}

export function compareRevisionKeys<T extends Record<string, unknown>>(
  before: T, after: T,
): readonly string[] {
  return [...new Set([...Object.keys(before), ...Object.keys(after)])]
    .filter((key) => JSON.stringify(before[key]) !== JSON.stringify(after[key])).sort();
}

export function canRestoreRevision(
  actor: { role: "super_admin" | "admin" | "head" | "tic" | "member"; isActive?: boolean } | null | undefined,
): boolean {
  return Boolean(actor && actor.isActive !== false &&
    (actor.role === "super_admin" || actor.role === "admin"));
}


const RESTORABLE_CONTENT_FIELDS = [
  "title", "description", "body", "caption", "image_url", "media_url",
  "category", "published", "review_status", "review_note", "deleted_at",
] as const;

/** Restore historical content as a draft; history must never silently republish it. */
export function buildDraftRestorePatch(
  entityType: "projects" | "gallery_items" | "announcements",
  snapshot: Record<string, unknown>,
  operation: string,
): Record<string, unknown> {
  const fields = RESTORABLE_CONTENT_FIELDS.filter((key) =>
    key !== "published" || entityType !== "announcements",
  );
  const patch = Object.fromEntries(
    Object.entries(snapshot).filter(([key]) => fields.includes(key as (typeof fields)[number])),
  );
  if (operation === "delete") patch.deleted_at = null;
  patch.review_status = "draft";
  patch.review_note = null;
  patch.reviewed_by = null;
  patch.reviewed_at = null;
  if (entityType !== "announcements") patch.published = false;
  return patch;
}
