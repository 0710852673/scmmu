const SECRET_KEYS = /(token|secret|password|authorization|cookie|api[-_]?key|credential)/i;
const PII_KEYS = /(email|phone|mobile|address|ip)/i;

export type SafeIncidentMetadata = Record<string, string | number | boolean>;

export function sanitizeIncidentMetadata(input: Record<string, unknown> | null | undefined): SafeIncidentMetadata {
  const output: SafeIncidentMetadata = {};
  if (!input) return output;
  for (const [key, value] of Object.entries(input)) {
    if (SECRET_KEYS.test(key) || PII_KEYS.test(key)) continue;
    if (typeof value !== "string" && typeof value !== "number" && typeof value !== "boolean") continue;
    const normalized = typeof value === "string" ? value.slice(0, 160) : value;
    output[key.slice(0, 64)] = normalized;
  }
  return output;
}

export function sanitizeIncidentText(value: unknown, maxLength = 240): string {
  if (typeof value !== "string") return "";
  return value.replace(/[\u0000-\u001F\u007F]/g, " ").trim().slice(0, maxLength);
}
