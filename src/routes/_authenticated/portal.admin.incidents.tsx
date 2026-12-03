import { createFileRoute, redirect } from "@tanstack/react-router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { PortalPage, Card, Empty, FormField, SectionTitle, StatusBadge } from "@/components/portal/PortalUI";
import { getPortalAccess } from "@/lib/access";
import { canAccessPortalModule } from "@/lib/portal-modules";
import { createOperationalIncident, listOperationalIncidents, updateOperationalIncident } from "@/lib/incident/incident.functions";

export const Route = createFileRoute("/_authenticated/portal/admin/incidents")({
  beforeLoad: async ({ context }) => {
    const access = await getPortalAccess(context.user.id);
    if (!canAccessPortalModule(access.roles, "/portal/admin/incidents")) throw redirect({ to: "/portal" });
  },
  head: () => ({ meta: [
    { title: "Incident Register · SCCMU Portal" },
    { name: "description", content: "Review and manage SCCMU operational incidents." },
    { property: "og:title", content: "Incident Register · SCCMU Portal" },
    { property: "og:description", content: "Review and manage SCCMU operational incidents." },
    { property: "og:type", content: "website" },
    { name: "twitter:card", content: "summary" },
  ] }),
  component: IncidentsPage,
});

const inputCls = "w-full rounded-lg border border-border bg-background px-3 py-2.5 text-sm outline-none focus:border-foreground";

function IncidentsPage() {
  const { user } = Route.useRouteContext();
  const [status, setStatus] = useState("all");
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [severity, setSeverity] = useState("medium");
  const [feedback, setFeedback] = useState<{ kind: "success" | "error"; text: string } | null>(null);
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
      setTitle(""); setDescription("");
      setFeedback({ kind: "success", text: "Incident recorded." });
      void qc.invalidateQueries({ queryKey: ["operational-incidents"] });
    },
    onError: (error) => setFeedback({ kind: "error", text: error.message }),
  });
  const update = useMutation({
    mutationFn: (input: { id: string; status: string }) => updateOperationalIncident({ data: input }),
    onSuccess: () => {
      setFeedback({ kind: "success", text: "Incident status updated." });
      void qc.invalidateQueries({ queryKey: ["operational-incidents"] });
    },
    onError: (error) => setFeedback({ kind: "error", text: error.message }),
  });

  return (
    <PortalPage eyebrow="OPERATIONS" title="Incident Register" description="Record and follow up operational issues without including private member details.">
      {isAdmin && <Card className="mb-5">
        <SectionTitle sub="Use a short, factual summary. Do not include passwords or private member details.">Record an incident</SectionTitle>
        <div className="grid gap-4 sm:grid-cols-2">
          <FormField label="Incident title">
            <input value={title} onChange={(e) => setTitle(e.target.value)} maxLength={160}
              placeholder="Short incident title" className={inputCls} />
          </FormField>
          <FormField label="Severity">
            <select value={severity} onChange={(e) => setSeverity(e.target.value)} className={inputCls}>
              {["low", "medium", "high", "critical"].map((value) => <option key={value} value={value}>{value.toUpperCase()}</option>)}
            </select>
          </FormField>
          <div className="sm:col-span-2">
            <FormField label="What happened?" hint="optional">
              <textarea value={description} onChange={(e) => setDescription(e.target.value)} maxLength={1000} rows={3} className={inputCls} />
            </FormField>
          </div>
        </div>
        <button type="button" disabled={!title.trim() || create.isPending}
          onClick={() => { setFeedback(null); create.mutate(); }} className="mt-4 min-h-10 rounded-lg bg-foreground px-4 text-xs font-bold text-background disabled:opacity-50">
          {create.isPending ? "Saving…" : "Record incident"}
        </button>
      </Card>}
      <Card className="mb-5">
        <FormField label="Filter by status">
          <select value={status} onChange={(e) => setStatus(e.target.value)} className={inputCls}>
            <option value="all">All statuses</option>
            <option value="open">Open</option><option value="acknowledged">Acknowledged</option><option value="resolved">Resolved</option>
          </select>
        </FormField>
      </Card>
      {feedback && <p role={feedback.kind === "error" ? "alert" : "status"} className="mb-4 rounded-lg border border-border bg-card px-4 py-3 text-sm text-muted-foreground">{feedback.text}</p>}
      {query.isLoading ? <Empty>Loading incidents…</Empty> :
        query.isError ? <Empty>Could not load incidents. Check migration 0011 and incident permissions.</Empty> :
        !(query.data ?? []).length ? <Empty>No incidents match this filter.</Empty> :
        <div className="space-y-3">
          {(query.data as any[]).map((incident) => (
            <Card key={incident.id}>
              <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <StatusBadge tone={incident.severity === "critical" || incident.severity === "high" ? "brand" : "muted"}>{incident.severity}</StatusBadge>
                    <StatusBadge tone={incident.status === "resolved" ? "muted" : "outline"}>{incident.status}</StatusBadge>
                  </div>
                  <div className="mt-3 font-semibold break-words">{incident.title}</div>
                  <div className="mt-1 text-xs text-muted-foreground">Recorded {new Date(incident.createdAt).toLocaleString()}</div>
                  {incident.description && <p className="mt-3 whitespace-pre-wrap text-sm text-muted-foreground">{incident.description}</p>}
                </div>
                {isAdmin && incident.status !== "resolved" && (
                  <div className="flex flex-wrap gap-2">
                    {incident.status === "open" && <button disabled={update.isPending} onClick={() => { setFeedback(null); update.mutate({ id: incident.id, status: "acknowledged" }); }}
                      className="min-h-9 rounded-lg border border-border px-3 text-xs font-semibold disabled:opacity-50">Acknowledge</button>}
                    <button disabled={update.isPending} onClick={() => {
                      if (window.confirm("Mark this incident as resolved?")) {
                        setFeedback(null);
                        update.mutate({ id: incident.id, status: "resolved" });
                      }
                    }} className="min-h-9 rounded-lg border border-border px-3 text-xs font-semibold disabled:opacity-50">
                      {update.isPending ? "Updating…" : "Resolve"}
                    </button>
                  </div>
                )}
              </div>
            </Card>
          ))}
        </div>}
    </PortalPage>
  );
}
