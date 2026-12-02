export type AssistantRole = "super_admin" | "admin" | "head" | "tic" | "member";
export type AssistantIntent = "summarize" | "draft" | "recommend" | "lookup";

export type AssistantContext = {
  role: AssistantRole;
  requestId: string;
  allowedTopics: readonly string[];
  containsPrivateMemberData?: boolean;
};

export type AssistantRequest = {
  intent: AssistantIntent;
  prompt: string;
  context: AssistantContext;
  requestedAction?: "none" | "prepare_telegram_draft";
};

export type AssistantDecision =
  | { allowed: true; auditEvent: "assistant.request.accepted"; safePrompt: string }
  | { allowed: false; reason: "EMPTY_PROMPT" | "PRIVATE_DATA_BLOCKED" | "ACTION_REQUIRES_APPROVAL" | "ROLE_NOT_ALLOWED" };

const MAX_PROMPT_LENGTH = 2000;

export function authorizeAssistantRequest(request: AssistantRequest): AssistantDecision {
  const prompt = request.prompt.trim();
  if (!prompt) return { allowed: false, reason: "EMPTY_PROMPT" };
  if (prompt.length > MAX_PROMPT_LENGTH) {
    return { allowed: false, reason: "ROLE_NOT_ALLOWED" };
  }
  if (request.context.containsPrivateMemberData && request.context.role !== "super_admin" && request.context.role !== "admin") {
    return { allowed: false, reason: "PRIVATE_DATA_BLOCKED" };
  }
  if (request.requestedAction === "prepare_telegram_draft" && !["super_admin", "admin", "head"].includes(request.context.role)) {
    return { allowed: false, reason: "ROLE_NOT_ALLOWED" };
  }
  if (request.requestedAction === "prepare_telegram_draft") {
    return { allowed: false, reason: "ACTION_REQUIRES_APPROVAL" };
  }
  return {
    allowed: true,
    auditEvent: "assistant.request.accepted",
    safePrompt: prompt.slice(0, MAX_PROMPT_LENGTH),
  };
}

export function buildAssistantSystemBoundary(allowedTopics: readonly string[]): string {
  const topics = allowedTopics.map((topic) => topic.trim()).filter(Boolean).slice(0, 20);
  return [
    "You are the SCCMU coordination assistant.",
    "Do not send messages, mutate records, change roles, or expose credentials.",
    "Answer only from the supplied context and allowed topics.",
    `Allowed topics: ${topics.join(", ") || "none"}.`,
  ].join(" ");
}
