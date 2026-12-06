export type CoordinationAuditEvent = {
  requestId: string;
  mode: "assistant" | "coordinator" | "operator";
  actorRole: string;
  action: "none" | "draft" | "request_confirmation";
  confirmed: boolean;
  outcome: "prepared" | "approved" | "rejected" | "failed";
  createdAt: string;
};

export function createCoordinationAuditEvent(input: Omit<CoordinationAuditEvent, "createdAt"> & { createdAt?: string }): CoordinationAuditEvent {
  return {
    ...input,
    requestId: String(input.requestId).trim().slice(0, 80),
    actorRole: String(input.actorRole).trim().slice(0, 80),
    createdAt: input.createdAt ?? new Date().toISOString(),
  };
}

export function canExecuteCoordinationAction(event: CoordinationAuditEvent): boolean {
  return event.mode !== "operator" || (event.action === "request_confirmation" && event.confirmed && event.outcome === "approved");
}
