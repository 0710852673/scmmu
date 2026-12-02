const SENSITIVE_KEY = /(authorization|cookie|password|secret|token|email|phone|address|ip)/i;

export type SafeDiagnostic = {
  code: string;
  severity: "info" | "warning" | "error" | "critical";
  message: string;
  metadata: Record<string, string | number | boolean>;
};

export function sanitizeDiagnostic(input: SafeDiagnostic): SafeDiagnostic {
  const metadata = Object.fromEntries(
    Object.entries(input.metadata)
      .filter(([key]) => !SENSITIVE_KEY.test(key))
      .slice(0, 20),
  );
  return {
    code: input.code.trim().slice(0, 80),
    severity: input.severity,
    message: input.message.trim().slice(0, 500),
    metadata,
  };
}
