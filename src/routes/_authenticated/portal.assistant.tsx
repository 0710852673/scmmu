import { createFileRoute, redirect } from "@tanstack/react-router";
import { useState } from "react";
import { useMutation } from "@tanstack/react-query";
import { Bot, CalendarDays, ClipboardList, FileCheck2, Send, Sparkles, RefreshCw, ShieldCheck, ShieldAlert, UsersRound } from "lucide-react";
import { toast } from "sonner";
import { PortalPage, Card } from "@/components/portal/PortalUI";
import { askSccmuAssistant, generateSccmuDailyBriefing, getAssistantWorkspaceAccess } from "@/lib/assistant/assistant.functions";

export const Route = createFileRoute("/_authenticated/portal/assistant")({
  head: () => ({ meta: [
    {"title": "AI Coordinator \u00b7 SCCMU Portal"} ,
    {"name": "description", "content": "SCCMU portal: AI Coordinator."} ,
    {"property": "og:title", "content": "AI Coordinator \u00b7 SCCMU Portal"} ,
    {"property": "og:description", "content": "SCCMU portal: AI Coordinator."} ,
    {"property": "og:type", "content": "website"} ,
    {"name": "twitter:card", "content": "summary"} ,
  ] }),

  beforeLoad: async () => {
    const assistantAccess = await getAssistantWorkspaceAccess();
    if (!assistantAccess.allowed) throw redirect({ to: "/portal" });
    return { assistantAccess };
  },
  component: AssistantPage,
});

const TOPICS = [
  { value: "procedures", label: "Procedures & guidance", description: "How SCCMU workflows work", icon: ShieldCheck },
  { value: "upcoming_events", label: "Upcoming events", description: "Verified event schedule", icon: CalendarDays },
  { value: "pending_content", label: "Pending content", description: "Review queue overview", icon: FileCheck2 },
  { value: "coverage_overview", label: "Coverage overview", description: "Bookings and production workload", icon: ClipboardList },
  { value: "open_incidents", label: "Open incidents", description: "Active operational issues", icon: ShieldAlert },
  { value: "leadership_status", label: "Leadership & handover", description: "Current terms and role coverage", icon: UsersRound },
] as const;

type Topic = (typeof TOPICS)[number]["value"];
const BRIEFING_COUNT_LABELS: Record<string, string> = {
  upcomingEvents: "Upcoming events",
  activeBookings: "Active bookings",
  openIncidents: "Open incidents",
  pendingContent: "Pending content",
  activeLeadershipTerms: "Active leadership terms",
  activeLeadershipPositions: "Leadership positions",
  positionsWithoutHandoverRecord: "Positions without a handover record",
};

function AssistantPage() {
  const [prompt, setPrompt] = useState("");
  const [topic, setTopic] = useState<Topic>("procedures");
  const [answer, setAnswer] = useState("");
  const [answerAsOf, setAnswerAsOf] = useState<string | null>(null);
  const [briefing, setBriefing] = useState("");
  const [briefingDate, setBriefingDate] = useState("");
  const [briefingCounts, setBriefingCounts] = useState<Record<string, number> | null>(null);
  const { assistantAccess } = Route.useRouteContext();
  const roles = assistantAccess.roles;
  const isAdministrator = roles.includes("administrator") || assistantAccess.isSuperAdmin;
  const canReview = assistantAccess.normalizedRoles.some((role) => ["admin", "head"].includes(role)) ||
    assistantAccess.customPermissions.includes("content.review");
  const canViewCoverage = isAdministrator || assistantAccess.normalizedRoles.includes("head") ||
    assistantAccess.customPermissions.includes("coverage.manage");
  const canViewIncidents = assistantAccess.normalizedRoles.some((role) => ["super_admin", "admin", "head", "tic"].includes(role)) ||
    assistantAccess.customPermissions.includes("incidents.read");
  const canViewLeadership = assistantAccess.normalizedRoles.some((role) => ["super_admin", "admin", "head", "tic", "member"].includes(role)) ||
    assistantAccess.customPermissions.includes("board.read");
  const availableTopics = TOPICS
    .filter((item) => item.value !== "coverage_overview" || canViewCoverage)
    .filter((item) => item.value !== "pending_content" || canReview)
    .filter((item) => item.value !== "open_incidents" || canViewIncidents)
    .filter((item) => item.value !== "leadership_status" || canViewLeadership);

  const ask = useMutation({
    mutationFn: async () => askSccmuAssistant({ data: { prompt: prompt.trim(), topic } }),
    onSuccess: (result) => {
      if (!result.ok) {
        toast.error(result.error);
        return;
      }
      setAnswer(result.answer);
      setAnswerAsOf(result.asOf);
      setPrompt("");
    },
    onError: () => toast.error("The coordinator could not answer. Please try again."),
  });

  const daily = useMutation({
    mutationFn: () => generateSccmuDailyBriefing(),
    onSuccess: (result) => {
      if (!result.ok) {
        toast.error(result.error);
        return;
      }
      setBriefing(result.summary);
      setBriefingDate(result.asOf);
      setBriefingCounts(result.counts);
      toast.success("Daily briefing generated.");
    },
    onError: () => toast.error("Could not generate the daily briefing."),
  });

  const selectedTopic = availableTopics.find((item) => item.value === topic) ?? availableTopics[0];

  return (
    <PortalPage eyebrow="SCCMU INTELLIGENCE" title="AI Coordinator">
      <div className="mx-auto max-w-5xl space-y-6">
        <Card className="overflow-hidden border-brand/20 p-0">
          <div className="border-b border-border bg-gradient-to-r from-brand/10 via-transparent to-amber/10 p-5 sm:p-7">
            <div className="flex items-start gap-4">
              <div className="grid h-12 w-12 shrink-0 place-items-center rounded-2xl bg-brand text-brand-foreground shadow-lg shadow-brand/20">
                <Bot className="h-6 w-6" />
              </div>
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-2">
                  <h2 className="font-display text-xl font-bold">SCCMU Coordinator</h2>
                  <span className="inline-flex items-center gap-1 rounded-full border border-emerald-500/25 bg-emerald-500/10 px-2.5 py-1 text-[10px] font-semibold text-emerald-600">
                    <ShieldCheck className="h-3 w-3" /> Read-only assistant
                  </span>
                </div>
                <p className="mt-1 max-w-2xl text-sm leading-relaxed text-muted-foreground">
                  Ask about SCCMU procedures or request summaries from information your role is allowed to view. The coordinator cannot edit records, change permissions or send messages.
                </p>
              </div>
            </div>
          </div>

          <div className="space-y-5 p-5 sm:p-7">
            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
              {availableTopics.map((item) => (
                <button key={item.value} type="button" onClick={() => setTopic(item.value)}
                  aria-pressed={topic === item.value}
                  className={`flex min-w-0 items-start gap-3 rounded-xl border p-3 text-left transition ${topic === item.value ? "border-brand/50 bg-brand/5 ring-1 ring-brand/20" : "border-border hover:bg-muted/60"}`}>
                  <item.icon className={`mt-0.5 h-4 w-4 shrink-0 ${topic === item.value ? "text-brand" : "text-muted-foreground"}`} />
                  <span className="min-w-0">
                    <span className="block text-xs font-semibold">{item.label}</span>
                    <span className="mt-1 block text-[10px] leading-relaxed text-muted-foreground">{item.description}</span>
                  </span>
                </button>
              ))}
            </div>

            <form onSubmit={(event) => { event.preventDefault(); if (prompt.trim()) ask.mutate(); }} className="space-y-3">
              <label htmlFor="coordinator-prompt" className="text-xs font-semibold">What do you need help with?</label>
              <textarea id="coordinator-prompt" value={prompt} onChange={(event) => setPrompt(event.target.value)}
                maxLength={2000} rows={4} placeholder={topic === "procedures" ? "Ask about an SCCMU process, responsibility or workflow…" : `Ask for a summary of ${selectedTopic?.label.toLowerCase()}…`}
                className="w-full resize-y rounded-xl border border-border bg-background p-4 text-sm leading-relaxed outline-none transition placeholder:text-muted-foreground/70 focus:border-brand/60 focus:ring-2 focus:ring-brand/15" />
              <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                <p className="text-[10px] text-muted-foreground">{prompt.length}/2,000 · Context is filtered by your portal permissions.</p>
                <button type="submit" disabled={!prompt.trim() || ask.isPending}
                  className="inline-flex min-h-11 items-center justify-center gap-2 rounded-full bg-brand px-5 py-2.5 text-sm font-semibold text-brand-foreground transition hover:brightness-105 disabled:cursor-not-allowed disabled:opacity-50">
                  {ask.isPending ? <RefreshCw className="h-4 w-4 animate-spin" /> : <Send className="h-4 w-4" />}
                  {ask.isPending ? "Thinking…" : "Ask coordinator"}
                </button>
              </div>
            </form>

            {answer && (
              <section aria-live="polite" className="rounded-xl border border-border bg-muted/35 p-4 sm:p-5">
                <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-[0.16em] text-brand">
                    <Sparkles className="h-4 w-4" /> Coordinator response
                  </div>
                  {answerAsOf && <span className="text-[10px] text-muted-foreground">Context as of {new Date(answerAsOf).toLocaleString()}</span>}
                </div>
                <div className="whitespace-pre-wrap break-words text-sm leading-7">{answer}</div>
              </section>
            )}
          </div>
        </Card>

        {isAdministrator && (
          <Card>
            <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <p className="text-[10px] font-bold uppercase tracking-[0.18em] text-brand">Administrator briefing</p>
                <h3 className="mt-1 font-display text-lg font-bold">Daily operations snapshot</h3>
                <p className="mt-1 text-xs leading-relaxed text-muted-foreground">Summarizes verified events, active bookings, incidents and pending content. It does not perform actions.</p>
              </div>
              <button type="button" onClick={() => daily.mutate()} disabled={daily.isPending}
                className="inline-flex min-h-11 shrink-0 items-center justify-center gap-2 rounded-full border border-border px-4 py-2.5 text-sm font-semibold transition hover:bg-muted disabled:opacity-50">
                <RefreshCw className={`h-4 w-4 ${daily.isPending ? "animate-spin" : ""}`} />
                {daily.isPending ? "Preparing…" : "Generate briefing"}
              </button>
            </div>
            {briefing && (
              <div aria-live="polite" className="mt-5 rounded-xl border border-border bg-muted/30 p-4 sm:p-5">
                <div className="mb-3 text-[10px] font-bold uppercase tracking-[0.16em] text-muted-foreground">Generated {briefingDate}</div>
                {briefingCounts && (
                  <div className="mb-5 grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-4">
                    {Object.entries(briefingCounts).map(([key, value]) => (
                      <div key={key} className="min-w-0 rounded-lg border border-border/70 bg-background/60 p-3">
                        <div className="text-[9px] font-semibold leading-relaxed text-muted-foreground">{BRIEFING_COUNT_LABELS[key] ?? key}</div>
                        <div className="mt-1 text-xl font-bold tabular-nums">{value}</div>
                      </div>
                    ))}
                  </div>
                )}
                <div className="whitespace-pre-wrap break-words text-sm leading-7">{briefing}</div>
              </div>
            )}
          </Card>
        )}

        <p className="px-1 text-[10px] leading-relaxed text-muted-foreground">
          AI output can be incomplete or mistaken. Verify important details in the relevant SCCMU module. Access checks are enforced again on the server for every request.
        </p>
      </div>
    </PortalPage>
  );
}
