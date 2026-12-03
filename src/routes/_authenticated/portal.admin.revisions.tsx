import { createFileRoute, redirect } from "@tanstack/react-router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { PortalPage, Card, Empty, FormField, StatusBadge } from "@/components/portal/PortalUI";
import { getPortalAccess } from "@/lib/access";
import { canAccessPortalModule } from "@/lib/portal-modules";
import { listContentRevisions, restoreContentRevision } from "@/lib/content/revision.functions";

export const Route = createFileRoute("/_authenticated/portal/admin/revisions")({
  beforeLoad: async ({ context }) => {
    const access = await getPortalAccess(context.user.id);
    if (!canAccessPortalModule(access.roles, "/portal/admin/revisions")) throw redirect({ to: "/portal" });
  },
  head: () => ({ meta: [
    { title: "Content Revision History · SCCMU Portal" },
    { name: "description", content: "Review and restore SCCMU content revision history." },
    { property: "og:title", content: "Content Revision History · SCCMU Portal" },
    { property: "og:description", content: "Review and restore SCCMU content revision history." },
    { property: "og:type", content: "website" },
    { name: "twitter:card", content: "summary" },
  ] }),
  component: RevisionsPage,
});

function RevisionsPage() {
  const [entityType, setEntityType] = useState("all");
  const [entityId, setEntityId] = useState("");
  const [feedback, setFeedback] = useState<{ kind: "success" | "error"; text: string } | null>(null);
  const qc = useQueryClient();
  const query = useQuery({
    queryKey: ["content-revisions", entityType, entityId],
    queryFn: () => listContentRevisions({ data: {
      entityType: entityType === "all" ? undefined : entityType,
      entityId: entityId.trim() || undefined,
    } }),
  });
  const restore = useMutation({
    mutationFn: (revisionId: string) => restoreContentRevision({ data: { revisionId } }),
    onSuccess: () => {
      setFeedback({ kind: "success", text: "Revision restored as a draft." });
      void qc.invalidateQueries({ queryKey: ["content-revisions"] });
    },
    onError: (error) => setFeedback({ kind: "error", text: error.message }),
  });

  return (
    <PortalPage eyebrow="CONTENT CONTROL" title="Content Revision History" description="Review saved content snapshots and restore an earlier version as a draft.">
      <Card className="mb-5">
        <div className="grid gap-4 sm:grid-cols-2">
          <FormField label="Content type">
            <select value={entityType} onChange={(e) => setEntityType(e.target.value)}
              className="h-10 w-full rounded-lg border border-border bg-background px-3 text-sm">
              <option value="all">All content types</option>
              <option value="projects">Projects</option>
              <option value="gallery_items">Gallery</option>
              <option value="announcements">Announcements</option>
            </select>
          </FormField>
          <FormField label="Content ID" hint="optional">
            <input value={entityId} onChange={(e) => setEntityId(e.target.value)}
              placeholder="Filter by content UUID"
              className="h-10 w-full rounded-lg border border-border bg-background px-3 text-sm" />
          </FormField>
        </div>
      </Card>
      {feedback && <p role={feedback.kind === "error" ? "alert" : "status"} className="mb-4 rounded-lg border border-border bg-card px-4 py-3 text-sm text-muted-foreground">{feedback.text}</p>}
      {query.isLoading ? <Empty>Loading revision history…</Empty> :
        query.isError ? <Empty>Could not load revisions. Check the admin permission and migration 0009.</Empty> :
        !(query.data ?? []).length ? <Empty>No content revisions match these filters.</Empty> :
        <div className="space-y-3">
          {(query.data as any[]).map((row) => (
            <Card key={row.id} className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-2">
                  <StatusBadge tone="outline">Version {row.version}</StatusBadge>
                  <StatusBadge>{row.operation}</StatusBadge>
                </div>
                <div className="mt-3 font-semibold break-words">{row.snapshot?.title ?? row.entity_type}</div>
                <div className="mt-1 text-xs text-muted-foreground">
                  {row.entity_type.replace(/_/g, " ")} · {new Date(row.created_at).toLocaleString()}
                </div>
                <div className="mt-2 break-all text-xs text-muted-foreground">Content ID: {row.entity_id}</div>
                <details className="mt-3">
                  <summary className="cursor-pointer text-xs font-semibold">View saved snapshot</summary>
                  <pre tabIndex={0} className="mt-2 max-h-64 overflow-auto rounded-lg bg-muted p-3 text-[11px]">{JSON.stringify(row.snapshot, null, 2)}</pre>
                </details>
              </div>
              <button type="button" disabled={restore.isPending}
                onClick={() => {
                  if (window.confirm(`Restore content to revision v${row.version}?`)) {
                    setFeedback(null);
                    restore.mutate(row.id);
                  }
                }}
                className="min-h-10 shrink-0 rounded-lg border border-border px-4 text-xs font-bold disabled:opacity-50">
                {restore.isPending ? "Restoring…" : "Restore this version"}
              </button>
            </Card>
          ))}
        </div>}
    </PortalPage>
  );
}
