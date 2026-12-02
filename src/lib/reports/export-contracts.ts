export type ReportRole = "super_admin" | "admin" | "head" | "tic" | "member";
export type ReportKind = "members" | "board" | "activity" | "points" | "release_letters";

const REPORT_PERMISSIONS: Record<ReportKind, readonly ReportRole[]> = {
  members: ["super_admin", "admin"],
  board: ["super_admin", "admin", "head", "tic"],
  activity: ["super_admin", "admin", "head", "tic"],
  points: ["super_admin", "admin", "head", "tic"],
  release_letters: ["super_admin", "admin"],
};

export type ExportRequest = {
  kind: ReportKind;
  role: ReportRole;
  format: "csv" | "json";
  requestedFields: readonly string[];
};

export function canExportReport(request: ExportRequest): boolean {
  return REPORT_PERMISSIONS[request.kind].includes(request.role) && request.requestedFields.length > 0;
}

export function sanitizeReportFields(fields: readonly string[]): string[] {
  return [...new Set(fields.map((field) => field.trim()).filter(Boolean))]
    .filter((field) => !/(email|phone|address|token|password|secret|ip)/i.test(field))
    .slice(0, 50);
}

export function buildReportExport(request: ExportRequest, rows: readonly Record<string, unknown>[]): string {
  if (!canExportReport({ ...request, requestedFields: sanitizeReportFields(request.requestedFields) })) {
    throw new Error("REPORT_EXPORT_NOT_AUTHORIZED");
  }
  const fields = sanitizeReportFields(request.requestedFields);
  const safeRows = rows.map((row) => Object.fromEntries(fields.map((field) => [field, row[field] ?? null])));
  return request.format === "json"
    ? JSON.stringify({ kind: request.kind, fields, rows: safeRows })
    : [fields.join(","), ...safeRows.map((row) => fields.map((field) => JSON.stringify(row[field] ?? "")).join(","))].join("\n");
}
