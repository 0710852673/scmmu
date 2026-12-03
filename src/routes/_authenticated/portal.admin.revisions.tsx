import { createFileRoute, redirect } from "@tanstack/react-router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { PortalPage, Card, Empty } from "@/components/portal/PortalUI";
import { getPortalAccess } from "@/lib/access";
import { listContentRevisions, restoreContentRevision } from "@/lib/content/revision.functions";

export const Route = createFileRoute("/_authenticated/portal/admin/revisions")({
  beforeLoad: async ({ context }) => {
    const access = await getPortalAccess(context.user.id);
    if (!access.roles.some((r) => ["administrator", "super_admin"].includes(r))) throw redirect({ to: "/portal" });
  },
  component: RevisionsPage,
});

function RevisionsPage() {
  const [entityType, setEntityType] = useState("all");
  const [entityId, setEntityId] = useState("");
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
    onSuccess: () => qc.invalidateQueries({ queryKey: ["content-revisions"] }),
  });

  return (
    <PortalPage eyebrow="CONTENT CONTROL" title="Revision history">
      <Card className="mb-5">
        <div className="grid gap-3 sm:grid-cols-[1fr_2fr]">
          <select value={entityType} onChange={(e) => setEntityType(e.target.value)}
            className="h-10 rounded-lg border border-border bg-background px-3 text-sm">
            <option value="all">All content types</option>
            <option value="projects">Projects</option>
            <option value="gallery_items">Gallery</option>
            <option value="announcements">Announcements</option>
          </select>
          <input value={entityId} onChange={(e) => setEntityId(e.target.value)}
            placeholder="Filter by content UUID (optional)"
            className="h-10 rounded-lg border border-border bg-background px-3 text-sm" />
        </div>
      </Card>
      {query.isLoading ? <Empty>Loading revision history…</Empty> :
        query.isError ? <Empty>Could not load revisions. Check the admin permission and migration 0009.</Empty> :
        !(query.data ?? []).length ? <Empty>No content revisions have been recorded yet.</Empty> :
        <div className="space-y-2">
          {(query.data as any[]).map((row) => (
            <Card key={row.id} className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
              <div className="min-w-0">
                <div className="font-semibold">{row.snapshot?.title ?? row.entity_type} · v{row.version}</div>
                <div className="mt-1 text-xs text-muted-foreground">
                  {row.entity_type.replace(/_/g, " ")} · {row.operation} · {new Date(row.created_at).toLocaleString()}
                </div>
                <div className="mt-2 text-xs text-muted-foreground break-all">Content ID: {row.entity_id}</div>
                <details className="mt-2">
                  <summary className="cursor-pointer text-xs font-semibold">View saved snapshot</summary>
                  <pre className="mt-2 max-h-64 overflow-auto rounded-lg bg-muted p-3 text-[11px]">{JSON.stringify(row.snapshot, null, 2)}</pre>
                </details>
              </div>
              <button type="button" disabled={restore.isPending}
                onClick={() => {
                  if (window.confirm(`Restore content to revision v${row.version}?`)) restore.mutate(row.id);
                }}
                className="min-h-10 shrink-0 rounded-lg border border-border px-4 text-xs font-bold disabled:opacity-50">
                {restore.isPending ? "Restoring…" : "Restore this version"}
              </button>
            </Card>
          ))}
        </div>}
      {restore.isError && <p className="mt-3 text-sm text-red-600">{String(restore.error)}</p>}
    </PortalPage>
  );
}
