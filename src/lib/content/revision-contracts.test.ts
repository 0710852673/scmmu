import { describe, expect, it } from "vitest";
import { buildDraftRestorePatch } from "./revision-contracts";

describe("content revision restoration", () => {
  it("restores historical project content as an unpublished draft", () => {
    const patch = buildDraftRestorePatch("projects", {
      title: "Earlier title", published: true, review_status: "approved",
      review_note: "Approved previously", deleted_at: null,
      unrelated_admin_field: "must not be restored",
    }, "update");
    expect(patch).toMatchObject({
      title: "Earlier title", published: false, review_status: "draft",
      review_note: null, reviewed_by: null, reviewed_at: null,
    });
    expect(patch).not.toHaveProperty("unrelated_admin_field");
  });

  it("does not add a published column when restoring announcements", () => {
    const patch = buildDraftRestorePatch("announcements", {
      title: "Announcement", review_status: "approved", published: true,
    }, "update");
    expect(patch.review_status).toBe("draft");
    expect(patch).not.toHaveProperty("published");
  });

  it("undeletes a deleted item without restoring its previous publication state", () => {
    const patch = buildDraftRestorePatch("gallery_items", {
      title: "Gallery item", published: true, review_status: "approved",
      deleted_at: "2026-12-01T00:00:00.000Z",
    }, "delete");
    expect(patch.deleted_at).toBeNull();
    expect(patch.published).toBe(false);
    expect(patch.review_status).toBe("draft");
  });
});
