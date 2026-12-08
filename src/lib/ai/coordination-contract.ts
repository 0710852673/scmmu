export const COORDINATION_MODES = ["assistant", "coordinator", "operator"] as const;
export type CoordinationMode = (typeof COORDINATION_MODES)[number];

export const COORDINATION_ACTIONS = ["none", "draft", "request_confirmation"] as const;
export type CoordinationAction = (typeof COORDINATION_ACTIONS)[number];

const PRIVATE_KEYS = /password|token|secret|authorization|cookie|email|phone|ip|address|member|user/i;

export type CoordinationRequest = {
  mode: CoordinationMode;
  prompt: string;
  actorRole: string;
  permissions: readonly string[];
  context?: Record<string, unknown>;
};

export type SafeCoordinationRequest = {
  mode: CoordinationMode;
  prompt: string;
  actorRole: string;
  permissions: string[];
  context: Record<string, string | number | boolean | null>;
  action: CoordinationAction;
  requiresHumanConfirmation: boolean;
};

function scalar(value: unknown): string | number | boolean | null {
  if (typeof value === "string") return value.slice(0, 500);
  if (typeof value === "number" && Number.isFinite(value)) return value;
  if (typeof value === "boolean") return value;
  return null;
}

function safeContext(input?: Record<string, unknown>): Record<string, string | number | boolean | null> {
  const output: Record<string, string | number | boolean | null> = {};
  for (const [key, value] of Object.entries(input ?? {})) {
    if (PRIVATE_KEYS.test(key)) continue;
    const normalized = scalar(value);
    if (normalized !== null) output[key.slice(0, 80)] = normalized;
  }
  return output;
}

export function buildSafeCoordinationRequest(input: CoordinationRequest): SafeCoordinationRequest {
  const mode = COORDINATION_MODES.includes(input.mode) ? input.mode : "assistant";
  const action: CoordinationAction = mode === "operator" ? "request_confirmation" : mode === "coordinator" ? "draft" : "none";
  return {
    mode,
    prompt: String(input.prompt ?? "").trim().slice(0, 4000),
    actorRole: String(input.actorRole ?? "unknown").trim().slice(0, 80) || "unknown",
    permissions: [...new Set(input.permissions.map((permission) => String(permission).trim()).filter(Boolean))].sort(),
    context: safeContext(input.context),
    action,
    requiresHumanConfirmation: mode === "operator",
  };
}
