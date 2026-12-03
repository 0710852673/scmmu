import { createFileRoute, redirect } from "@tanstack/react-router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { PortalPage, Card, Empty } from "@/components/portal/PortalUI";
import { getPortalAccess } from "@/lib/access";
import { listLeadershipHistory, saveLeadershipAssignment, saveLeadershipTerm } from "@/lib/leadership/history.functions";

export const Route = createFileRoute("/_authenticated/portal/admin/leadership-history")({
  beforeLoad: async ({ context }) => {
    const access = await getPortalAccess(context.user.id);
    if (!access.roles.some((r) => ["administrator", "tic", "section_head", "executive_board", "super_admin"].includes(r))) throw redirect({ to: "/portal" });
  },
  component: LeadershipHistoryPage,
});

function LeadershipHistoryPage() {
  const { user } = Route.useRouteContext();
  const [year, setYear] = useState(String(new Date().getFullYear()));
  const [termStart, setTermStart] = useState("");
  const [termEnd, setTermEnd] = useState("");
  const [termStatus, setTermStatus] = useState("planned");
  const [termNotes, setTermNotes] = useState("");
  const [termId, setTermId] = useState("");
  const [memberId, setMemberId] = useState("");
  const [position, setPosition] = useState("");
  const [assignmentStart, setAssignmentStart] = useState("");
  const [assignmentEnd, setAssignmentEnd] = useState("");
  const [handoverId, setHandoverId] = useState("");
  const [message, setMessage] = useState("");
  const qc = useQueryClient();
  const access = useQuery({ queryKey: ["leadership-history-access", user.id], queryFn: () => getPortalAccess(user.id) });
  const isAdmin = access.data?.roles.some((r) => ["administrator", "super_admin"].includes(r)) ?? false;
  const query = useQuery({ queryKey: ["leadership-history"], queryFn: () => listLeadershipHistory() });
  const refresh = () => qc.invalidateQueries({ queryKey: ["leadership-history"] });
  const termMutation = useMutation({
    mutationFn: () => saveLeadershipTerm({ data: {
      academic_year: year, starts_on: termStart, ends_on: termEnd || null,
      status: termStatus as "planned" | "active" | "closed", notes: termNotes || null,
    } }),
    onSuccess: () => { setMessage("Leadership term saved."); setTermNotes(""); refresh(); },
    onError: (e) => setMessage(e.message),
  });
  const assignmentMutation = useMutation({
    mutationFn: () => saveLeadershipAssignment({ data: {
      term_id: termId, member_id: memberId, position, starts_on: assignmentStart,
      ends_on: assignmentEnd || null, handover_from_assignment_id: handoverId || null,
    } }),
    onSuccess: () => { setMessage("Leadership assignment saved."); setPosition(""); refresh(); },
    onError: (e) => setMessage(e.message),
  });

  return (
    <PortalPage eyebrow="GOVERNANCE" title="Leadership history">
      {isAdmin && <Card className="mb-5">
        <h2 className="font-semibold">Create an academic-year term</h2>
        <div className="mt-3 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <input value={year} onChange={(e) => setYear(e.target.value)} placeholder="2027" className="h-10 rounded-lg border border-border bg-background px-3 text-sm" />
          <input type="date" value={termStart} onChange={(e) => setTermStart(e.target.value)} className="h-10 rounded-lg border border-border bg-background px-3 text-sm" />
          <input type="date" value={termEnd} onChange={(e) => setTermEnd(e.target.value)} className="h-10 rounded-lg border border-border bg-background px-3 text-sm" />
          <select value={termStatus} onChange={(e) => setTermStatus(e.target.value)} className="h-10 rounded-lg border border-border bg-background px-3 text-sm">
            <option value="planned">Planned</option><option value="active">Active</option><option value="closed">Closed</option>
          </select>
          <input value={termNotes} onChange={(e) => setTermNotes(e.target.value)} placeholder="Notes (optional)" className="h-10 rounded-lg border border-border bg-background px-3 text-sm sm:col-span-2" />
          <button disabled={!/^\d{4}$/.test(year) || !termStart || termMutation.isPending}
            onClick={() => termMutation.mutate()} className="h-10 rounded-lg bg-foreground px-4 text-xs font-bold text-background disabled:opacity-50">Save term</button>
        </div>
      </Card>}

      {isAdmin && <Card className="mb-5">
        <h2 className="font-semibold">Add a leadership assignment</h2>
        <div className="mt-3 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          <select value={termId} onChange={(e) => setTermId(e.target.value)} className="h-10 rounded-lg border border-border bg-background px-3 text-sm">
            <option value="">Choose term</option>
            {(query.data?.terms ?? []).map((t: any) => <option key={t.id} value={t.id}>{t.academic_year}</option>)}
          </select>
          <select value={memberId} onChange={(e) => setMemberId(e.target.value)} className="h-10 rounded-lg border border-border bg-background px-3 text-sm">
            <option value="">Choose member</option>
            {(query.data?.members ?? []).map((m: any) => <option key={m.id} value={m.id}>{m.full_name}</option>)}
          </select>
          <input value={position} onChange={(e) => setPosition(e.target.value)} placeholder="Position / role" className="h-10 rounded-lg border border-border bg-background px-3 text-sm" />
          <input type="date" value={assignmentStart} onChange={(e) => setAssignmentStart(e.target.value)} className="h-10 rounded-lg border border-border bg-background px-3 text-sm" />
          <input type="date" value={assignmentEnd} onChange={(e) => setAssignmentEnd(e.target.value)} className="h-10 rounded-lg border border-border bg-background px-3 text-sm" />
          <select value={handoverId} onChange={(e) => setHandoverId(e.target.value)} className="h-10 rounded-lg border border-border bg-background px-3 text-sm">
            <option value="">No handover reference</option>
            {(query.data?.assignments ?? []).map((a: any) => <option key={a.id} value={a.id}>{a.position} · {a.member_name}</option>)}
          </select>
          <button disabled={!termId || !memberId || !position.trim() || !assignmentStart || assignmentMutation.isPending}
            onClick={() => assignmentMutation.mutate()} className="h-10 rounded-lg bg-foreground px-4 text-xs font-bold text-background disabled:opacity-50">Save assignment</button>
        </div>
      </Card>}

      {message && <p className="mb-4 text-sm text-muted-foreground">{message}</p>}
      {query.isLoading ? <Empty>Loading leadership history…</Empty> :
        query.isError ? <Empty>Could not load leadership history. Check migration 0010 and board permissions.</Empty> :
        <div className="space-y-5">
          <section>
            <h2 className="mb-3 text-sm font-bold uppercase tracking-wider">Terms</h2>
            {(query.data?.terms ?? []).length === 0 ? <Empty>No leadership terms recorded.</Empty> :
              <div className="grid gap-3 sm:grid-cols-2">
                {(query.data?.terms ?? []).map((term: any) => <Card key={term.id}>
                  <div className="font-semibold">{term.academic_year} · {term.status}</div>
                  <div className="mt-1 text-xs text-muted-foreground">{term.starts_on} to {term.ends_on ?? "Open-ended"}</div>
                  {term.notes && <p className="mt-2 text-sm">{term.notes}</p>}
                </Card>)}
              </div>}
          </section>
          <section>
            <h2 className="mb-3 text-sm font-bold uppercase tracking-wider">Assignments and handovers</h2>
            {(query.data?.assignments ?? []).length === 0 ? <Empty>No assignments recorded.</Empty> :
              <div className="space-y-2">
                {(query.data?.assignments ?? []).map((a: any) => <Card key={a.id} className="flex flex-wrap items-center justify-between gap-2">
                  <div><div className="font-semibold">{a.position} · {a.member_name}</div>
                    <div className="text-xs text-muted-foreground">{a.starts_on} to {a.ends_on ?? "Current"} · Term {query.data?.terms.find((t: any) => t.id === a.term_id)?.academic_year ?? "—"}</div></div>
                  {a.handover_from_assignment_id && <span className="text-xs text-muted-foreground">Handover recorded</span>}
                </Card>)}
              </div>}
          </section>
        </div>}
    </PortalPage>
  );
}
