export type BriefingTopic =
  | "upcoming_events"
  | "active_bookings"
  | "pending_content"
  | "open_incidents"
  | "leadership_status";

export type BriefingSource = {
  topic: BriefingTopic;
  label: string;
  generatedAt: string;
  itemCount: number;
  summary: string;
};

export type CoordinationBriefing = {
  generatedAt: string;
  role: string;
  sources: BriefingSource[];
  text: string;
};

const topicLabels: Record<BriefingTopic, string> = {
  upcoming_events: "Upcoming events",
  active_bookings: "Active bookings",
  pending_content: "Pending content",
  open_incidents: "Open incidents",
  leadership_status: "Leadership status",
};

export function buildBriefingPrompt(input: {
  role: string;
  nowIso: string;
  sources: BriefingSource[];
}): { system: string; user: string } {
  const safeRole = input.role.trim().slice(0, 80) || "member";
  const safeSources = input.sources.map((source) => ({
    topic: source.topic,
    label: topicLabels[source.topic],
    generatedAt: source.generatedAt,
    itemCount: Math.max(0, Math.min(source.itemCount, 500)),
    summary: source.summary.replace(/(password|token|secret|api[_-]?key|email|phone|nic|address)/gi, "[redacted]").slice(0, 500),
  }));
  return {
    system:
      "You are the SCCMU Coordinator. Produce a concise operational briefing from the supplied aggregate sources only. Do not invent facts, private member data, contact details, identifiers, permissions, or actions. If a source is empty, say so. Do not recommend changing records.",
    user: JSON.stringify({ role: safeRole, nowIso: input.nowIso, sources: safeSources }),
  };
}

export function canUseBriefing(role: string): boolean {
  return ["administrator", "tic", "executive_board", "section_head"].includes(role);
}
