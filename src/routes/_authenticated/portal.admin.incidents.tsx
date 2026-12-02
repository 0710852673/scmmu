import { createFileRoute, redirect } from "@tanstack/react-router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { PortalPage, Card, Empty } from "@/components/portal/PortalUI";
import { getPortalAccess } from "@/lib/access";
import { createOperationalIncident, listOperationalIncidents, updateOperationalIncident } from "@/lib/incident/incident.functions";

export const Route = createFileRoute("/_authenticated/portal/admin/incidents")({
  beforeLoad: async ({ context }) => {
    const access = await getPortalAccess(context.user.id);
    if (!access.roles.some((r) => ["administrator", "tic", "super_admin"].includes(r))) throw redirect({ to: "/portal" });
  },
  component: IncidentsPage,
});

function IncidentsPage() {
  const { user } = Route.useRouteContext();
  const [status, setStatus] = useState("all");
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [severity, setSeverity] = useState("medium");
  const [error, setError] = useState("");
  const qc = useQueryClient();
  const access = useQuery({
    queryKey: ["incident-page-access", user.id],
    queryFn: () => getPortalAccess(user.id),
  });
  const isAdmin = access.data?.roles.some((r) => ["administrator", "super_admin"].includes(r)) ?? false;
  const query = useQuery({
    queryKey: ["operational-incidents", status],
    queryFn: () => listOperationalIncidents({ data: { status } }),
  });
  const create = useMutation({
    mutationFn: () => createOperationalIncident({ data: { title, description, severity } }),
    onSuccess: () => {
      setTitle(""); setDescription(""); setError("");
      qc.invalidateQueries({ queryKey: ["operational-incidents"] });
    },
    onError: (e) => setError(e.message),
  });
  const update = useMutation({
    mutationFn: (input: { id: string; status: string }) => updateOperationalIncident({ data: input }),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["operational-incidents"] }),
    onError: (e) => setError(e.message),
  });

  return (
    <PortalPage eyebrow="OPERATIONS" title="Incident register">
      {isAdmin && <Card className="mb-5">
        <h2 className="font-semibold">Record an incident</h2>
        <div className="mt-3 grid gap-3 sm:grid-cols-2">
          <input value={title} onChange={(e) => setTitle(e.target.value)} maxLength={160}
            placeholder="Short incident title" className="h-10 rounded-lg border border-border bg-background px-3 text-sm" />
          <select value={severity} onChange={(e) => setSeverity(e.target.value)}
            className="h-10 rounded-lg border border-border bg-background px-3 text-sm">
            {["low", "medium", "high", "critical"].map((v) => <option key={v} value={v}>{v.toUpperCase()}</option>)}
          </select>
          <textarea value={description} onChange={(e) => setDescription(e.target.value)} maxLength={1000}
            placeholder="What happened? Do not include private member details." rows={3}
            className="sm:col-span-2 rounded-lg border border-border bg-background px-3 py-2 text-sm" />
        </div>
        <button type="button" disabled={!title.trim() || create.isPending}
          onClick={() => create.mutate()} className="mt-3 h-10 rounded-lg bg-foreground px-4 text-xs font-bold text-background disabled:opacity-50">
          {create.isPending ? "Saving…" : "Record incident"}
        </button>
      </Card>}
      <Card className="mb-5">
        <select value={status} onChange={(e) => setStatus(e.target.value)}
          className="h-10 rounded-lg border border-border bg-background px-3 text-sm">
          <option value="all">All statuses</option>
          <option value="open">Open</option><option value="acknowledged">Acknowledged</option><option value="resolved">Resolved</option>
        </select>
      </Card>
      {query.isLoading ? <Empty>Loading incidents…</Empty> :
        query.isError ? <Empty>Could not load incidents. Check migration 0011 and incident permissions.</Empty> :
        !(query.data ?? []).length ? <Empty>No incidents recorded.</Empty> :
        <div className="space-y-3">
          {(query.data as any[]).map((incident) => (
            <Card key={incident.id}>
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div className="min-w-0">
                  <div className="font-semibold">{incident.title}</div>
                  <div className="mt-1 text-xs uppercase tracking-wider text-muted-foreground">
                    {incident.severity} · {incident.status} · {new Date(incident.createdAt).toLocaleString()}
                  </div>
                  {incident.description && <p className="mt-2 whitespace-pre-wrap text-sm text-muted-foreground">{incident.description}</p>}
                </div>
                {isAdmin && incident.status !== "resolved" && (
                  <div className="flex gap-2">
                    {incident.status === "open" && <button onClick={() => update.mutate({ id: incident.id, status: "acknowledged" })}
                      className="h-9 rounded-lg border border-border px-3 text-xs font-semibold">Acknowledge</button>}
                    <button onClick={() => update.mutate({ id: incident.id, status: "resolved" })}
                      className="h-9 rounded-lg border border-border px-3 text-xs font-semibold">Resolve</button>
                  </div>
                )}
              </div>
            </Card>
          ))}
        </div>}
      {error && <p className="mt-3 text-sm text-red-600">{error}</p>}
    </PortalPage>
  );
}
