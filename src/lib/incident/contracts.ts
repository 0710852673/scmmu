import { hasPermission, type AuthorizationSubject } from "../security/authorization";
import { sanitizeIncidentMetadata, sanitizeIncidentText, type SafeIncidentMetadata } from "./sanitize";

export const INCIDENT_SEVERITIES = ["low", "medium", "high", "critical"] as const;
export const INCIDENT_STATUSES = ["open", "acknowledged", "resolved"] as const;
export type IncidentSeverity = (typeof INCIDENT_SEVERITIES)[number];
export type IncidentStatus = (typeof INCIDENT_STATUSES)[number];

export type SafeIncident = {
  id: string;
  title: string;
  description: string;
  severity: IncidentSeverity;
  status: IncidentStatus;
  metadata: SafeIncidentMetadata;
  createdAt: string;
  createdBy: string;
};

export function createSafeIncident(input: {
  id: string;
  title: unknown;
  description: unknown;
  severity: IncidentSeverity;
  status?: IncidentStatus;
  metadata?: Record<string, unknown>;
  createdAt: string;
  createdBy: string;
}): SafeIncident {
  if (!INCIDENT_SEVERITIES.includes(input.severity)) throw new Error("INVALID_INCIDENT_SEVERITY");
  if (input.status !== undefined && !INCIDENT_STATUSES.includes(input.status)) throw new Error("INVALID_INCIDENT_STATUS");
  if (!Number.isFinite(Date.parse(input.createdAt))) throw new Error("INVALID_INCIDENT_DATE");
  const id = sanitizeIncidentText(input.id, 80);
  const title = sanitizeIncidentText(input.title, 160);
  const createdBy = sanitizeIncidentText(input.createdBy, 100);
  if (!id || !title || !createdBy) throw new Error("INVALID_INCIDENT_FIELDS");
  return {
    id, title,
    description: sanitizeIncidentText(input.description, 1000),
    severity: input.severity,
    status: input.status ?? "open",
    metadata: sanitizeIncidentMetadata(input.metadata),
    createdAt: new Date(input.createdAt).toISOString(),
    createdBy,
  };
}

export function canReadIncidents(subject: AuthorizationSubject | null | undefined): boolean {
  return hasPermission(subject, "incidents.read");
}
