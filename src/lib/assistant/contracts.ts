import { hasPermission, type AuthorizationSubject } from "../security/authorization";

export type AssistantProvider = "openai-compatible" | "mock";
export type AssistantContext = {
  purpose: "coordination";
  organization: "SCCMU";
  allowedTopics: readonly string[];
};

export type AssistantRequest = {
  subject: AuthorizationSubject | null | undefined;
  provider: AssistantProvider;
  prompt: string;
  context: AssistantContext;
  toolsEnabled?: boolean;
};

export type AssistantAudit = {
  actorUserId: string;
  provider: AssistantProvider;
  toolCalls: readonly string[];
  createdAt: string;
};

export function assertAssistantRequest(request: AssistantRequest): void {
  if (!hasPermission(request.subject, "assistant.use")) throw new Error("FORBIDDEN");
  if (request.context.organization !== "SCCMU") throw new Error("INVALID_CONTEXT");
  if (!request.prompt.trim()) throw new Error("EMPTY_PROMPT");
  if (request.prompt.length > 4000) throw new Error("PROMPT_TOO_LARGE");
  if (request.toolsEnabled) throw new Error("TOOLS_DISABLED");
}
