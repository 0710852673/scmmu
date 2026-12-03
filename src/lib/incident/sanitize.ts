const SECRET_KEY = /(token|secret|password|authorization|cookie|api[-_]?key|credential)/i;
const PRIVATE_KEY = /(email|phone|mobile|address|ip|nic|national.?id|birth.?date)/i;
const EMAIL_VALUE = /\b[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}\b/i;
const IPV4_VALUE = /\b(?:\d{1,3}\.){3}\d{1,3}\b/;
const PHONE_VALUE = /(?:\+?\d[\d ()-]{7,}\d)/;

export type SafeIncidentMetadata = Record<string, string | number | boolean>;

export function sanitizeIncidentMetadata(
  input: Record<string, unknown> | null | undefined,
): SafeIncidentMetadata {
  const output: SafeIncidentMetadata = {};
  if (!input) return output;
  for (const [rawKey, value] of Object.entries(input).slice(0, 30)) {
    const key = rawKey.slice(0, 64);
    if (SECRET_KEY.test(key) || PRIVATE_KEY.test(key)) continue;
    if (typeof value === "string") {
      const safe = value.replace(/[\u0000-\u001F\u007F]/g, " ").trim().slice(0, 160);
      if (EMAIL_VALUE.test(safe) || IPV4_VALUE.test(safe) || PHONE_VALUE.test(safe)) continue;
      output[key] = safe;
    } else if (typeof value === "number" && Number.isFinite(value)) {
      output[key] = value;
    } else if (typeof value === "boolean") {
      output[key] = value;
    }
  }
  return output;
}

export function sanitizeIncidentText(value: unknown, maxLength = 240): string {
  if (typeof value !== "string") return "";
  return value.replace(/[\u0000-\u001F\u007F]/g, " ").replace(/\s+/g, " ").trim().slice(0, maxLength);
}
