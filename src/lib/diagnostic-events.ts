export const DIAGNOSTIC_SEVERITIES = ["info", "warning", "error", "critical"] as const;
export type DiagnosticSeverity = (typeof DIAGNOSTIC_SEVERITIES)[number];

export const DIAGNOSTIC_STATUSES = ["open", "acknowledged", "resolved", "ignored"] as const;
export type DiagnosticStatus = (typeof DIAGNOSTIC_STATUSES)[number];

const PRIVATE_KEYS = /password|token|secret|authorization|cookie|email|phone|ip|address|member|user/i;

export type DiagnosticEventInput = {
  code: string;
  message: string;
  severity?: DiagnosticSeverity;
  status?: DiagnosticStatus;
  source?: string;
  route?: string;
  metadata?: Record<string, unknown>;
};

export type DiagnosticEvent = {
  code: string;
  message: string;
  severity: DiagnosticSeverity;
  status: DiagnosticStatus;
  source: string;
  route: string | null;
  metadata: Record<string, string | number | boolean | null>;
};

function safeScalar(value: unknown): string | number | boolean | null {
  if (typeof value === "string") return value.slice(0, 240);
  if (typeof value === "number" && Number.isFinite(value)) return value;
  if (typeof value === "boolean") return value;
  return null;
}

export function sanitizeDiagnosticMetadata(input?: Record<string, unknown>): Record<string, string | number | boolean | null> {
  const output: Record<string, string | number | boolean | null> = {};
  for (const [key, value] of Object.entries(input ?? {})) {
    if (PRIVATE_KEYS.test(key)) continue;
    const scalar = safeScalar(value);
    if (scalar !== null) output[key.slice(0, 60)] = scalar;
  }
  return output;
}

export function normalizeDiagnosticEvent(input: DiagnosticEventInput): DiagnosticEvent {
  const severity = DIAGNOSTIC_SEVERITIES.includes(input.severity ?? "error") ? (input.severity ?? "error") : "error";
  const status = DIAGNOSTIC_STATUSES.includes(input.status ?? "open") ? (input.status ?? "open") : "open";
  return {
    code: String(input.code ?? "unknown").trim().slice(0, 80) || "unknown",
    message: String(input.message ?? "Unknown diagnostic event").trim().slice(0, 240),
    severity,
    status,
    source: String(input.source ?? "server").trim().slice(0, 80) || "server",
    route: input.route ? String(input.route).trim().slice(0, 160) : null,
    metadata: sanitizeDiagnosticMetadata(input.metadata),
  };
}
