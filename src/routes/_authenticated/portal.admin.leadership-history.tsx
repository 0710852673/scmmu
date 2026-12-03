import { createFileRoute, redirect } from "@tanstack/react-router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { PortalPage, Card, Empty, FormField, SectionTitle, StatusBadge } from "@/components/portal/PortalUI";
import { getPortalAccess } from "@/lib/access";
import { canAccessPortalModule } from "@/lib/portal-modules";
import { listLeadershipHistory, saveLeadershipAssignment, saveLeadershipTerm } from "@/lib/leadership/history.functions";

export const Route = createFileRoute("/_authenticated/portal/admin/leadership-history")({
  beforeLoad: async ({ context }) => {
    const access = await getPortalAccess(context.user.id);
    if (!canAccessPortalModule(access.roles, "/portal/admin/leadership-history")) throw redirect({ to: "/portal" });
  },
  head: () => ({ meta: [
    { title: "Leadership & Handover · SCCMU Portal" },
    { name: "description", content: "Manage SCCMU leadership terms, assignments and handover history." },
    { property: "og:title", content: "Leadership & Handover · SCCMU Portal" },
    { property: "og:description", content: "Manage SCCMU leadership terms, assignments and handover history." },
    { property: "og:type", content: "website" },
    { name: "twitter:card", content: "summary" },
  ] }),
  component: LeadershipHistoryPage,
});

const inputCls = "h-10 w-full rounded-lg border border-border bg-background px-3 text-sm outline-none focus:border-foreground";
const buttonCls = "min-h-10 rounded-lg bg-foreground px-4 py-2 text-xs font-bold text-background disabled:opacity-50";

type Feedback = { kind: "success" | "error"; text: string } | null;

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
  const [handoverNote, setHandoverNote] = useState("");
  const [feedback, setFeedback] = useState<Feedback>(null);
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
    onSuccess: () => {
      setFeedback({ kind: "success", text: "Leadership term saved." });
      setTermNotes("");
      void refresh();
    },
    onError: (error) => setFeedback({ kind: "error", text: error.message }),
  });
  const assignmentMutation = useMutation({
    mutationFn: () => saveLeadershipAssignment({ data: {
      term_id: termId, member_id: memberId, position, starts_on: assignmentStart,
      ends_on: assignmentEnd || null, handover_from_assignment_id: handoverId || null,
      handover_note: handoverNote || null,
    } }),
    onSuccess: () => {
      setFeedback({ kind: "success", text: "Leadership assignment saved." });
      setPosition("");
      setHandoverId("");
      setHandoverNote("");
      void refresh();
    },
    onError: (error) => setFeedback({ kind: "error", text: error.message }),
  });

  return (
    <PortalPage eyebrow="GOVERNANCE" title="Leadership & Handover" description="Preserve annual leadership terms, assignments and incoming-role handover references.">
      {isAdmin && <Card className="mb-5">
        <SectionTitle sub="Create a planned, active or closed academic-year term.">Create a leadership term</SectionTitle>
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <FormField label="Academic year">
            <input value={year} onChange={(e) => setYear(e.target.value)} placeholder="2027" inputMode="numeric" className={inputCls} />
          </FormField>
          <FormField label="Term starts">
            <input type="date" value={termStart} onChange={(e) => setTermStart(e.target.value)} className={inputCls} />
          </FormField>
          <FormField label="Term ends" hint="optional">
            <input type="date" value={termEnd} onChange={(e) => setTermEnd(e.target.value)} className={inputCls} />
          </FormField>
          <FormField label="Status">
            <select value={termStatus} onChange={(e) => setTermStatus(e.target.value)} className={inputCls}>
              <option value="planned">Planned</option><option value="active">Active</option><option value="closed">Closed</option>
            </select>
          </FormField>
          <div className="sm:col-span-2 lg:col-span-3">
            <FormField label="Notes" hint="optional">
              <input value={termNotes} onChange={(e) => setTermNotes(e.target.value)} maxLength={1000} className={inputCls} />
            </FormField>
          </div>
          <div className="flex items-end">
            <button disabled={!/^\d{4}$/.test(year) || !termStart || termMutation.isPending}
              onClick={() => { setFeedback(null); termMutation.mutate(); }} className={`${buttonCls} w-full`}>
              {termMutation.isPending ? "Saving…" : "Save term"}
            </button>
          </div>
        </div>
      </Card>}

      {isAdmin && <Card className="mb-5">
        <SectionTitle sub="Link the incoming position to a previous assignment when responsibilities transfer.">Add a leadership assignment</SectionTitle>
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          <FormField label="Leadership term">
            <select value={termId} onChange={(e) => setTermId(e.target.value)} className={inputCls}>
              <option value="">Choose term</option>
              {(query.data?.terms ?? []).map((term: any) => <option key={term.id} value={term.id}>{term.academic_year}</option>)}
            </select>
          </FormField>
          <FormField label="Member">
            <select value={memberId} onChange={(e) => setMemberId(e.target.value)} className={inputCls}>
              <option value="">Choose member</option>
              {(query.data?.members ?? []).map((member: any) => <option key={member.id} value={member.id}>{member.full_name}</option>)}
            </select>
          </FormField>
          <FormField label="Position / role">
            <input value={position} onChange={(e) => setPosition(e.target.value)} maxLength={120} className={inputCls} />
          </FormField>
          <FormField label="Assignment starts">
            <input type="date" value={assignmentStart} onChange={(e) => setAssignmentStart(e.target.value)} className={inputCls} />
          </FormField>
          <FormField label="Assignment ends" hint="optional">
            <input type="date" value={assignmentEnd} onChange={(e) => setAssignmentEnd(e.target.value)} className={inputCls} />
          </FormField>
          <FormField label="Handover from" hint="optional">
            <select value={handoverId} onChange={(e) => setHandoverId(e.target.value)} className={inputCls}>
              <option value="">No previous assignment</option>
              {(query.data?.assignments ?? []).map((assignment: any) => <option key={assignment.id} value={assignment.id}>{assignment.position} · {assignment.member_name}</option>)}
            </select>
          </FormField>
          <div className="sm:col-span-2">
            <FormField label="Handover note" hint="optional">
              <input value={handoverNote} onChange={(e) => setHandoverNote(e.target.value)} maxLength={500} className={inputCls} />
            </FormField>
          </div>
          <div className="flex items-end">
            <button disabled={!termId || !memberId || !position.trim() || !assignmentStart || assignmentMutation.isPending}
              onClick={() => { setFeedback(null); assignmentMutation.mutate(); }} className={`${buttonCls} w-full`}>
              {assignmentMutation.isPending ? "Saving…" : "Save assignment"}
            </button>
          </div>
        </div>
      </Card>}

      {feedback && <p role={feedback.kind === "error" ? "alert" : "status"} className="mb-4 rounded-lg border border-border bg-card px-4 py-3 text-sm text-muted-foreground">{feedback.text}</p>}
      {query.isLoading ? <Empty>Loading leadership history…</Empty> :
        query.isError ? <Empty>Could not load leadership history. Check migration 0010 and board permissions.</Empty> :
        <div className="space-y-6">
          <section>
            <SectionTitle sub="Previous terms remain visible as historical records.">Leadership terms</SectionTitle>
            {(query.data?.terms ?? []).length === 0 ? <Empty>No leadership terms recorded.</Empty> :
              <div className="grid gap-3 sm:grid-cols-2">
                {(query.data?.terms ?? []).map((term: any) => <Card key={term.id}>
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="font-display text-lg font-semibold">{term.academic_year}</div>
                    <StatusBadge tone={term.status === "active" ? "brand" : term.status === "closed" ? "muted" : "outline"}>{term.status}</StatusBadge>
                  </div>
                  <div className="mt-2 text-xs text-muted-foreground">{term.starts_on} to {term.ends_on ?? "Open-ended"}</div>
                  {term.notes && <p className="mt-3 whitespace-pre-wrap text-sm text-muted-foreground">{term.notes}</p>}
                </Card>)}
              </div>}
          </section>
          <section>
            <SectionTitle sub="Each row shows the member, term and any recorded handover.">Assignments and handovers</SectionTitle>
            {(query.data?.assignments ?? []).length === 0 ? <Empty>No assignments recorded.</Empty> :
              <div className="space-y-2">
                {(query.data?.assignments ?? []).map((assignment: any) => <Card key={assignment.id} className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                  <div className="min-w-0">
                    <div className="font-semibold break-words">{assignment.position} · {assignment.member_name}</div>
                    <div className="mt-1 text-xs text-muted-foreground">{assignment.starts_on} to {assignment.ends_on ?? "Current"} · Term {query.data?.terms.find((term: any) => term.id === assignment.term_id)?.academic_year ?? "—"}</div>
                    {assignment.handover_note && <p className="mt-2 text-sm text-muted-foreground">{assignment.handover_note}</p>}
                  </div>
                  {assignment.handover_from_assignment_id && <StatusBadge tone="outline">Handover recorded</StatusBadge>}
                </Card>)}
              </div>}
          </section>
        </div>}
    </PortalPage>
  );
}
