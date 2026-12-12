import { createFileRoute, redirect } from "@tanstack/react-router";
import { useState } from "react";
import { useMutation, useQuery } from "@tanstack/react-query";
import { Bot, CalendarDays, ClipboardList, FileCheck2, Send, Sparkles, RefreshCw, ShieldCheck, ShieldAlert, UsersRound, Workflow, Wrench, MessageCircle, ArrowUpRight } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { PortalPage, Card } from "@/components/portal/PortalUI";
import { hasPermission } from "@/lib/security/authorization";
import { askSccmuAssistant, generateSccmuDailyBriefing, getAssistantWorkspaceAccess, getNovaOperatorOptions, executeNovaOperatorAction } from "@/lib/assistant/assistant.functions";

export const Route = createFileRoute("/_authenticated/portal/assistant")({
  head: () => ({ meta: [
    { title: "Nova · SCCMU Portal" },
    { name: "description", content: "Meet Nova, the SCCMU AI assistant and operations coordinator." },
  ] }),
  beforeLoad: async () => {
    const assistantAccess = await getAssistantWorkspaceAccess();
    if (!assistantAccess.allowed) throw redirect({ to: "/portal" });
    return { assistantAccess };
  },
  component: AssistantPage,
});

const TOPICS = [
  { value: "procedures", label: "SCCMU guidance", description: "Procedures and responsibilities", icon: ShieldCheck },
  { value: "upcoming_events", label: "Upcoming events", description: "Verified event schedule", icon: CalendarDays },
  { value: "pending_content", label: "Review queue", description: "Content awaiting review", icon: FileCheck2 },
  { value: "coverage_overview", label: "Production coverage", description: "Bookings and assignments", icon: ClipboardList },
  { value: "open_incidents", label: "Open incidents", description: "Operational issues", icon: ShieldAlert },
  { value: "leadership_status", label: "Leadership", description: "Terms and handovers", icon: UsersRound },
] as const;
type Topic = (typeof TOPICS)[number]["value"];
type Mode = "assistant" | "coordinator" | "operator";
type NovaMessage = { role: "user" | "assistant"; content: string; asOf?: string };
const BRIEFING_COUNT_LABELS: Record<string, string> = {
  upcomingEvents: "Upcoming events", activeBookings: "Active bookings", openIncidents: "Open incidents",
  pendingContent: "Pending content", activeLeadershipTerms: "Active leadership terms",
  activeLeadershipPositions: "Leadership positions", positionsWithoutHandoverRecord: "Missing handover records",
};

function AssistantPage() {
  const [prompt, setPrompt] = useState("");
  const [topic, setTopic] = useState<Topic>("procedures");
  const [mode, setMode] = useState<Mode>("assistant");
  const [messages, setMessages] = useState<NovaMessage[]>([]);
  const [briefing, setBriefing] = useState("");
  const [briefingDate, setBriefingDate] = useState("");
  const [briefingCounts, setBriefingCounts] = useState<Record<string, number> | null>(null);
  const [operatorAction, setOperatorAction] = useState<"booking_status" | "incident_create" | "incident_status" | "contribution_review">("booking_status");
  const [bookingId, setBookingId] = useState("");
  const [bookingStatus, setBookingStatus] = useState<"contacted" | "confirmed" | "completed" | "rejected">("confirmed");
  const [rejectionReason, setRejectionReason] = useState("");
  const [incidentId, setIncidentId] = useState("");
  const [incidentStatus, setIncidentStatus] = useState<"open" | "acknowledged" | "resolved">("acknowledged");
  const [incidentTitle, setIncidentTitle] = useState("");
  const [incidentDescription, setIncidentDescription] = useState("");
  const [incidentSeverity, setIncidentSeverity] = useState<"low" | "medium" | "high" | "critical">("medium");
  const [contributionId, setContributionId] = useState("");
  const [contributionStatus, setContributionStatus] = useState<"approved" | "rejected" | "pending">("approved");
  const [contributionNote, setContributionNote] = useState("");
  const operatorOptions = useQuery({ queryKey: ["nova-operator-options"], queryFn: () => getNovaOperatorOptions(), enabled: mode === "operator" });
  const { assistantAccess } = Route.useRouteContext();
  const roles = assistantAccess.roles;
  const isAdministrator = roles.includes("administrator") || assistantAccess.isSuperAdmin;
  const can = (permission: "content.review" | "coverage.manage" | "incidents.read" | "board.read") =>
    assistantAccess.normalizedRoles.some((role) => hasPermission({ userId: "current", role }, permission)) ||
    assistantAccess.customPermissions.includes(permission);
  const canReview = can("content.review");
  const canViewCoverage = can("coverage.manage");
  const canViewIncidents = can("incidents.read");
  const canViewLeadership = can("board.read");
  const availableTopics = TOPICS.filter((item) => item.value !== "coverage_overview" || canViewCoverage)
    .filter((item) => item.value !== "pending_content" || canReview)
    .filter((item) => item.value !== "open_incidents" || canViewIncidents)
    .filter((item) => item.value !== "leadership_status" || canViewLeadership);

  const ask = useMutation({
    mutationFn: async () => askSccmuAssistant({ data: { prompt: prompt.trim(), topic, mode, history: messages.slice(-8).map(({ role, content }) => ({ role, content })) } }),
    onSuccess: (result) => {
      if (!result.ok) { toast.error(result.error); return; }
      setMessages((current) => [...current, { role: "assistant", content: result.answer, asOf: result.asOf }]);
      setPrompt("");
    },
    onError: () => toast.error("Nova couldn't complete that request. Please try again."),
  });
  const operator = useMutation({
    mutationFn: async () => {
      if (operatorAction === "booking_status") {
        if (!bookingId) throw new Error("Select a booking first.");
        return executeNovaOperatorAction({ data: { type: "booking_status", id: bookingId, status: bookingStatus, ...(bookingStatus === "rejected" ? { reason: rejectionReason } : {}), confirmed: true } });
      }
      if (operatorAction === "contribution_review") {
        if (!contributionId) throw new Error("Select a contribution first.");
        return executeNovaOperatorAction({ data: { type: "contribution_review", id: contributionId, status: contributionStatus, ...(contributionNote.trim() ? { review_note: contributionNote.trim() } : {}), confirmed: true } });
      }
      if (operatorAction === "incident_create") {
        return executeNovaOperatorAction({ data: { type: "incident_create", title: incidentTitle, description: incidentDescription, severity: incidentSeverity, confirmed: true } });
      }
      if (!incidentId) throw new Error("Select an incident first.");
      return executeNovaOperatorAction({ data: { type: "incident_status", id: incidentId, status: incidentStatus, confirmed: true } });
    },
    onSuccess: (result) => { toast.success(result.message); setIncidentTitle(""); setIncidentDescription(""); operatorOptions.refetch(); },
    onError: (error) => toast.error(error instanceof Error ? error.message : "Nova could not complete that action."),
  });
  const daily = useMutation({
    mutationFn: () => generateSccmuDailyBriefing(),
    onSuccess: (result) => {
      if (!result.ok) { toast.error(result.error); return; }
      setBriefing(result.summary); setBriefingDate(result.asOf); setBriefingCounts(result.counts);
      toast.success("Operations briefing ready.");
    },
    onError: () => toast.error("Nova couldn't prepare the briefing."),
  });
  const selectedTopic = availableTopics.find((item) => item.value === topic) ?? availableTopics[0];
  function requestOperatorConfirmation() {
    const bookingName = operatorOptions.data?.bookings.find((item: any) => item.id === bookingId)?.event_name ?? "Selected booking";
    const incidentName = operatorOptions.data?.incidents.find((item: any) => item.id === incidentId)?.title ?? "Selected incident";
    const contribution = operatorOptions.data?.contributions.find((item: any) => item.id === contributionId);
    const contributionName = contribution ? `${contribution.member_name} · ${String(contribution.kind).replace(/_/g, " ")}` : "Selected contribution";
    const summary = operatorAction === "booking_status"
      ? `Update "${bookingName}" to status: ${bookingStatus}?`
      : operatorAction === "incident_create"
        ? `Create incident "${incidentTitle}" with severity ${incidentSeverity}?`
        : operatorAction === "contribution_review"
          ? `${contributionStatus} contribution: ${contributionName}?`
          : `Change "${incidentName}" to status: ${incidentStatus}?`;
    const details = operatorAction === "booking_status" && bookingStatus === "rejected"
      ? `\nReason: ${rejectionReason}`
      : operatorAction === "incident_create"
        ? `\nDetails: ${incidentDescription || "None"}`
        : operatorAction === "contribution_review"
          ? `\nReview note: ${contributionNote.trim() || "None"}`
          : "";
    if (window.confirm(`${summary}${details}\n\nThis updates the live SCCMU portal and records an audit entry. Continue?`)) operator.mutate();
  }

  const modeCopy = {
    assistant: "Ask me about SCCMU, the portal, procedures or your responsibilities.",
    coordinator: "I can review available operational information and help you prioritise what needs attention.",
    operator: "I can prepare action plans, checklists and message drafts. Actions that change records or contact people always need authorised human approval.",
  }[mode];

  function submitPrompt() {
    if (!prompt.trim() || ask.isPending) return;
    setMessages((current) => [...current, { role: "user", content: prompt.trim() }]);
    ask.mutate();
  }

  return (
    <PortalPage eyebrow="SCCMU INTELLIGENCE" title="Nova">
      <div className="nova-workspace mx-auto min-w-0 max-w-5xl space-y-5">
        <Card className="nova-main overflow-hidden border-border p-0">
          <div className="nova-intro relative border-b border-border p-5 sm:p-8">
            <div className="relative grid grid-cols-[auto_minmax(0,1fr)] items-start gap-3 sm:gap-5">
              <div className="grid h-11 w-11 shrink-0 place-items-center rounded-lg border border-brand/25 bg-background/80 text-brand sm:h-14 sm:w-14">
                <Bot className="h-7 w-7" />
              </div>
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-2">
                  <p className="text-[10px] font-bold uppercase tracking-[0.12em] text-brand">SCCMU AI ASSISTANT</p>
                  <span className="inline-flex items-center gap-1 rounded-full border border-success/25 bg-success/10 px-2 py-1 text-[10px] font-semibold text-success"><span className="h-1.5 w-1.5 rounded-full bg-success" /> Ready to help</span>
                </div>
                <h2 className="mt-2 font-display text-2xl font-semibold tracking-normal sm:text-3xl">Hey, I’m Nova.</h2>
                <p className="mt-2 max-w-2xl text-sm leading-relaxed text-muted-foreground">SCCMU’s new AI assistant. How can I help today?</p>
              </div>
            </div>
          </div>

          <div className="space-y-6 p-4 sm:p-7">
            <div role="group" aria-label="Nova mode" className="nova-mode-grid grid grid-cols-3 gap-1.5 rounded-lg border border-border bg-background/60 p-1.5">
              {([
                { id: "assistant", label: "Assistant", icon: MessageCircle },
                { id: "coordinator", label: "Coordinator", icon: Workflow },
                { id: "operator", label: "Operator", icon: Wrench },
              ] as const).map((item) => (
                <Button variant="outline" key={item.id} type="button" onClick={() => { setMode(item.id); setMessages([]); }}
                  aria-pressed={mode === item.id}
                  className={`nova-mode flex h-auto min-h-12 min-w-0 flex-col items-center justify-center gap-1.5 whitespace-normal rounded-md border px-1 py-2 text-[11px] font-semibold sm:flex-row sm:gap-2 sm:text-sm ${mode === item.id ? "border-brand/40 bg-brand/10 text-foreground ring-1 ring-brand/20" : "border-border text-muted-foreground hover:bg-muted/60"}`}>
                  <item.icon className="h-4 w-4" />{item.label}
                </Button>
              ))}
            </div>
            <div className="border-l-2 border-brand/40 pl-3 text-sm leading-6 text-muted-foreground">{modeCopy}</div>

            {mode === "operator" && (
              <section className="nova-operator space-y-4 rounded-lg border border-border bg-background/50 p-4 sm:p-5">
                <div>
                  <p className="text-[10px] font-bold uppercase tracking-[0.18em] text-brand">Approved actions</p>
                  <h3 className="mt-1 font-display text-lg font-bold">Operator console</h3>
                  <p className="mt-1 text-xs leading-relaxed text-muted-foreground">Review and confirm an authorised portal action.</p>
                </div>
                {operatorOptions.isLoading ? <p role="status" className="text-sm text-muted-foreground">Loading permitted actions…</p> : operatorOptions.isError ? <div role="alert" className="flex flex-wrap items-center gap-3 text-sm text-destructive"><p>Could not load available actions.</p><Button type="button" variant="outline" onClick={() => operatorOptions.refetch()}><RefreshCw className="h-4 w-4" />Try again</Button></div> : (
                  <>
                    <div className="grid gap-2 sm:grid-cols-3">
                      {operatorOptions.data?.canManageBookings && <Button variant="outline" type="button" onClick={() => setOperatorAction("booking_status")} className={`h-auto min-h-11 justify-start whitespace-normal rounded-md border p-3 text-left text-xs font-semibold ${operatorAction === "booking_status" ? "border-brand bg-brand/10 text-brand" : "border-border"}`}>Update booking</Button>}
                      {operatorOptions.data?.canWriteIncidents && <Button variant="outline" type="button" onClick={() => setOperatorAction("incident_create")} className={`h-auto min-h-11 justify-start whitespace-normal rounded-md border p-3 text-left text-xs font-semibold ${operatorAction === "incident_create" ? "border-brand bg-brand/10 text-brand" : "border-border"}`}>Record incident</Button>}
                      {operatorOptions.data?.canWriteIncidents && <Button variant="outline" type="button" onClick={() => setOperatorAction("incident_status")} className={`h-auto min-h-11 justify-start whitespace-normal rounded-md border p-3 text-left text-xs font-semibold ${operatorAction === "incident_status" ? "border-brand bg-brand/10 text-brand" : "border-border"}`}>Update incident</Button>}
                      {operatorOptions.data?.canReviewContributions && <Button variant="outline" type="button" onClick={() => setOperatorAction("contribution_review")} className={`h-auto min-h-11 justify-start whitespace-normal rounded-md border p-3 text-left text-xs font-semibold ${operatorAction === "contribution_review" ? "border-brand bg-brand/10 text-brand" : "border-border"}`}>Review contribution</Button>}
                    </div>
                    {operatorAction === "booking_status" && operatorOptions.data?.canManageBookings && <div className="grid gap-3 sm:grid-cols-2">
                      <label className="text-xs font-medium">Booking<select value={bookingId} onChange={(e) => setBookingId(e.target.value)} className="mt-1.5 w-full rounded-lg border border-border bg-background p-3"><option value="">Select a booking…</option>{operatorOptions.data.bookings.map((b: any) => <option key={b.id} value={b.id}>{b.event_name} · {b.event_date} · {b.status}</option>)}</select></label>
                      <label className="text-xs font-medium">New status<select value={bookingStatus} onChange={(e) => setBookingStatus(e.target.value as typeof bookingStatus)} className="mt-1.5 w-full rounded-lg border border-border bg-background p-3"><option value="contacted">Contacted</option><option value="confirmed">Confirmed</option><option value="completed">Completed</option><option value="rejected">Rejected</option></select></label>
                      {bookingStatus === "rejected" && <label className="text-xs font-medium sm:col-span-2">Reason<input value={rejectionReason} onChange={(e) => setRejectionReason(e.target.value)} maxLength={500} className="mt-1.5 w-full rounded-lg border border-border bg-background p-3" /></label>}
                    </div>}
                    {operatorAction === "incident_create" && operatorOptions.data?.canWriteIncidents && <div className="grid gap-3 sm:grid-cols-2">
                      <label className="text-xs font-medium sm:col-span-2">Incident title<input value={incidentTitle} onChange={(e) => setIncidentTitle(e.target.value)} maxLength={160} placeholder="Briefly describe the issue" className="mt-1.5 w-full rounded-lg border border-border bg-background p-3" /></label>
                      <label className="text-xs font-medium">Severity<select value={incidentSeverity} onChange={(e) => setIncidentSeverity(e.target.value as typeof incidentSeverity)} className="mt-1.5 w-full rounded-lg border border-border bg-background p-3"><option value="low">Low</option><option value="medium">Medium</option><option value="high">High</option><option value="critical">Critical</option></select></label>
                      <label className="text-xs font-medium sm:col-span-2">Details<textarea value={incidentDescription} onChange={(e) => setIncidentDescription(e.target.value)} maxLength={1000} rows={3} className="mt-1.5 w-full rounded-lg border border-border bg-background p-3" /></label>
                    </div>}
                    {operatorAction === "contribution_review" && operatorOptions.data?.canReviewContributions && <div className="grid gap-3 sm:grid-cols-2">
                      <label className="text-xs font-medium sm:col-span-2">Contribution<select value={contributionId} onChange={(e) => setContributionId(e.target.value)} className="mt-1.5 w-full rounded-lg border border-border bg-background p-3"><option value="">Select a contribution…</option>{operatorOptions.data.contributions.map((item: any) => <option key={item.id} value={item.id}>{item.member_name} · {String(item.kind).replace(/_/g, " ")} · {item.status} · {new Date(item.created_at).toLocaleDateString()}</option>)}</select></label>
                      <label className="text-xs font-medium">Review decision<select value={contributionStatus} onChange={(e) => setContributionStatus(e.target.value as typeof contributionStatus)} className="mt-1.5 w-full rounded-lg border border-border bg-background p-3"><option value="approved">Approve</option><option value="rejected">Reject</option><option value="pending">Reopen</option></select></label>
                      <label className="text-xs font-medium sm:col-span-2">Review note (optional)<textarea value={contributionNote} onChange={(e) => setContributionNote(e.target.value)} maxLength={500} rows={2} className="mt-1.5 w-full rounded-lg border border-border bg-background p-3" /></label>
                    </div>}
                    {operatorAction === "incident_status" && operatorOptions.data?.canWriteIncidents && <div className="grid gap-3 sm:grid-cols-2">
                      <label className="text-xs font-medium">Open incident<select value={incidentId} onChange={(e) => setIncidentId(e.target.value)} className="mt-1.5 w-full rounded-lg border border-border bg-background p-3"><option value="">Select an incident…</option>{operatorOptions.data.incidents.map((i: any) => <option key={i.id} value={i.id}>{i.title} · {i.severity}</option>)}</select></label>
                      <label className="text-xs font-medium">New status<select value={incidentStatus} onChange={(e) => setIncidentStatus(e.target.value as typeof incidentStatus)} className="mt-1.5 w-full rounded-lg border border-border bg-background p-3"><option value="open">Open</option><option value="acknowledged">Acknowledged</option><option value="resolved">Resolved</option></select></label>
                    </div>}
                    <div className="flex flex-col gap-2 border-t border-border/70 pt-3 sm:flex-row sm:items-center sm:justify-between">
                      <p className="text-xs leading-relaxed text-muted-foreground">Execution is immediate after confirmation. The action and approving account are audited.</p>
                      <Button variant="outline" type="button" disabled={operator.isPending || (operatorAction === "booking_status" && (!operatorOptions.data?.canManageBookings || !bookingId)) || ((operatorAction === "incident_create" || operatorAction === "incident_status") && !operatorOptions.data?.canWriteIncidents || (operatorAction === "contribution_review" && !operatorOptions.data?.canReviewContributions)) || (operatorAction === "incident_create" && incidentTitle.trim().length < 3) || (operatorAction === "incident_status" && !incidentId) || (operatorAction === "contribution_review" && !contributionId) || (operatorAction === "booking_status" && bookingStatus === "rejected" && !rejectionReason.trim())} onClick={requestOperatorConfirmation} className="inline-flex min-h-11 items-center justify-center gap-2 rounded-md brand-gradient px-5 py-2.5 text-sm font-semibold text-brand-foreground disabled:opacity-50">
                        <ShieldCheck className="h-4 w-4" />{operator.isPending ? "Applying…" : "Confirm & execute"}
                      </Button>
                    </div>
                    {!operatorOptions.data?.canManageBookings && !operatorOptions.data?.canWriteIncidents && !operatorOptions.data?.canReviewContributions && <p className="text-xs text-muted-foreground">Your account has no actions enabled in this workspace. You can still ask Nova to prepare plans and drafts.</p>}
                  </>
                )}
              </section>
            )}

            {mode !== "assistant" && (
              <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
                {availableTopics.map((item) => (
                  <Button variant="outline" key={item.value} type="button" onClick={() => setTopic(item.value)} aria-pressed={topic === item.value}
                    className={`flex h-auto min-h-16 min-w-0 items-start justify-start gap-3 whitespace-normal rounded-lg border p-3 text-left ${topic === item.value ? "border-brand/50 bg-brand/5 ring-1 ring-brand/20" : "border-border hover:bg-muted/60"}`}>
                    <item.icon className={`mt-0.5 h-4 w-4 shrink-0 ${topic === item.value ? "text-brand" : "text-muted-foreground"}`} />
                    <span className="min-w-0"><span className="block text-xs font-semibold">{item.label}</span><span className="mt-1 block text-xs leading-relaxed text-muted-foreground">{item.description}</span></span>
                  </Button>
                ))}
              </div>
            )}

            {messages.length > 0 && <section aria-live="polite" aria-label="Conversation with Nova" className="nova-transcript space-y-4 border-t border-border pt-5">
              <div className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-2">
                <div className="flex min-w-0 items-center gap-2 text-xs font-semibold text-muted-foreground"><Sparkles className="h-4 w-4" /> Conversation</div>
                <Button variant="outline" type="button" onClick={() => setMessages([])} disabled={ask.isPending} className="min-h-11 whitespace-normal px-3 text-xs font-medium text-muted-foreground hover:text-foreground">New conversation</Button>
              </div>
              {messages.map((message, index) => <div key={index} className={`min-w-0 max-w-[95%] rounded-lg p-4 sm:max-w-[88%] ${message.role === "user" ? "ml-auto border border-brand/25 bg-brand/10 text-foreground" : "mr-auto border border-border bg-card"}`}>
                <div className={`mb-1 text-[9px] font-bold uppercase tracking-[0.16em] ${message.role === "user" ? "opacity-75" : "text-brand"}`}>{message.role === "user" ? "You" : "Nova"}</div>
                <div className="whitespace-pre-wrap [overflow-wrap:anywhere] text-sm leading-6">{message.content}</div>
                {message.asOf && <div className="mt-2 text-[11px] text-muted-foreground">Portal context checked {new Date(message.asOf).toLocaleString()}</div>}
              </div>)}
            </section>}

            <form onSubmit={(event) => { event.preventDefault(); submitPrompt(); }} className="nova-composer space-y-3 rounded-lg border border-border bg-background/60 p-3 sm:p-4">
              <label htmlFor="nova-prompt" className="text-xs font-semibold">Message Nova</label>
              <textarea id="nova-prompt" value={prompt} onChange={(event) => setPrompt(event.target.value)}
                onKeyDown={(event) => { if (event.key === "Enter" && !event.shiftKey && !event.nativeEvent.isComposing) { event.preventDefault(); submitPrompt(); } }}
                aria-describedby="nova-prompt-count" aria-busy={ask.isPending} maxLength={2000} rows={3} placeholder={mode === "assistant" ? "Type your message…" : mode === "coordinator" ? "What should I review or help coordinate?" : "Describe the task you want me to prepare…"}
                className="min-h-28 w-full resize-y rounded-md border border-input bg-background p-3 text-sm leading-relaxed outline-none transition placeholder:text-muted-foreground/70 focus:border-brand/60 focus:ring-2 focus:ring-brand/15" />
              <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                <p id="nova-prompt-count" className="text-xs tabular-nums text-muted-foreground">{prompt.length.toLocaleString()}/2,000</p>
                <Button variant="outline" type="submit" disabled={!prompt.trim() || ask.isPending}
                  className="inline-flex min-h-11 items-center justify-center gap-2 rounded-md brand-gradient px-5 py-2.5 text-sm font-semibold text-brand-foreground transition hover:brightness-105 disabled:cursor-not-allowed disabled:opacity-50">
                  {ask.isPending ? <RefreshCw className="h-4 w-4 animate-spin motion-reduce:animate-none" /> : <Send className="h-4 w-4" />}
                  {ask.isPending ? "Nova is thinking…" : "Send message"}
                </Button>
              </div>
            </form>
          </div>
        </Card>

        {isAdministrator && <Card className="nova-briefing">
          <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
            <div><p className="text-[10px] font-bold uppercase tracking-[0.18em] text-brand">Coordinator tools</p><h3 className="mt-1 font-display text-lg font-bold">Daily operations briefing</h3><p className="mt-1 text-xs leading-relaxed text-muted-foreground">A verified snapshot of events, bookings, incidents, pending content and leadership handovers.</p></div>
            <Button variant="outline" type="button" onClick={() => daily.mutate()} disabled={daily.isPending} className="inline-flex min-h-11 shrink-0 items-center justify-center gap-2 rounded-md border border-border px-4 py-2.5 text-sm font-semibold transition hover:bg-muted disabled:opacity-50">
              <RefreshCw className={`h-4 w-4 ${daily.isPending ? "animate-spin motion-reduce:animate-none" : ""}`} />{daily.isPending ? "Preparing…" : "Generate briefing"}<ArrowUpRight className="h-3.5 w-3.5" />
            </Button>
          </div>
          {briefing && <div aria-live="polite" className="mt-5 rounded-xl border border-border bg-muted/30 p-4 sm:p-5">
            <div className="mb-3 text-[10px] font-bold uppercase tracking-[0.16em] text-muted-foreground">Generated {briefingDate}</div>
            {briefingCounts && <div className="mb-5 grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-4">{Object.entries(briefingCounts).map(([key, value]) => <div key={key} className="min-w-0 rounded-lg border border-border/70 bg-background/60 p-3"><div className="text-xs font-medium leading-relaxed text-muted-foreground">{BRIEFING_COUNT_LABELS[key] ?? key}</div><div className="mt-1 text-xl font-bold tabular-nums">{value}</div></div>)}</div>}
            <div className="whitespace-pre-wrap [overflow-wrap:anywhere] text-sm leading-7">{briefing}</div>
          </div>}
        </Card>}
        <p className="px-1 text-xs leading-relaxed text-muted-foreground">Nova respects your portal permissions. AI responses can be incomplete or mistaken; verify important details in the relevant SCCMU module. Nova does not bypass approval or permission checks.</p>
      </div>
    </PortalPage>
  );
}
