const SENSITIVE_KEY = /(authorization|cookie|password|secret|token|email|phone|mobile|address|ip|nic|birth)/i;
const EMAIL = /\b[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}\b/gi;
const IPV4 = /\b(?:\d{1,3}\.){3}\d{1,3}\b/g;
const PHONE = /(?:\+?\d[\d ()-]{7,}\d)/g;
export type SafeDiagnostic = {
  code: string;
  severity: "info" | "warning" | "error" | "critical";
  message: string;
  metadata: Record<string, string | number | boolean>;
};
function redact(value: string): string {
  return value.replace(EMAIL, "[redacted]").replace(IPV4, "[redacted]").replace(PHONE, "[redacted]");
}
export function sanitizeDiagnostic(input: SafeDiagnostic): SafeDiagnostic {
  const metadata: SafeDiagnostic["metadata"] = {};
  for (const [key, value] of Object.entries(input.metadata).slice(0, 20)) {
    if (SENSITIVE_KEY.test(key)) continue;
    if (typeof value === "string") metadata[key.slice(0, 64)] = redact(value).slice(0, 160);
    else if (typeof value === "number" && Number.isFinite(value)) metadata[key.slice(0, 64)] = value;
    else if (typeof value === "boolean") metadata[key.slice(0, 64)] = value;
  }
  const severity = ["info", "warning", "error", "critical"].includes(input.severity) ? input.severity : "info";
  return {
    code: redact(String(input.code ?? "UNKNOWN")).trim().slice(0, 80),
    severity,
    message: redact(String(input.message ?? "Unknown diagnostic")).replace(/[\u0000-\u001F\u007F]/g, " ").trim().slice(0, 500),
    metadata,
  };
}
