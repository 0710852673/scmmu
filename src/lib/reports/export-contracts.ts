export type ReportRole = "super_admin" | "admin" | "head" | "tic" | "member";
export type ReportKind = "members" | "board" | "activity" | "points" | "release_letters";
const REPORT_PERMISSIONS: Record<ReportKind, readonly ReportRole[]> = {
  members: ["super_admin", "admin"],
  board: ["super_admin", "admin", "head", "tic"],
  activity: ["super_admin", "admin", "head", "tic"],
  points: ["super_admin", "admin", "head", "tic"],
  release_letters: ["super_admin", "admin"],
};
const ALLOWED_FIELDS: Record<ReportKind, readonly string[]> = {
  members: ["memberId", "name", "status", "division", "joinedAt"],
  board: ["position", "memberName", "term", "startsAt", "endsAt"],
  activity: ["event", "date", "category", "points"],
  points: ["memberName", "total", "period"],
  release_letters: ["reference", "memberName", "event", "issuedAt", "status"],
};
export type ExportRequest = {
  kind: ReportKind; role: ReportRole; format: "csv" | "json";
  requestedFields: readonly string[]; isActive?: boolean;
};
export function canExportReport(request: ExportRequest): boolean {
  return request.isActive !== false &&
    Boolean(REPORT_PERMISSIONS[request.kind]?.includes(request.role)) &&
    (request.format === "csv" || request.format === "json") &&
    request.requestedFields.length > 0;
}
export function sanitizeReportFields(fields: readonly string[]): string[] {
  return [...new Set(fields.map((field) => field.trim()).filter(Boolean))]
    .filter((field) => /^[a-zA-Z][a-zA-Z0-9_]{0,39}$/.test(field))
    .filter((field) => !/(email|phone|address|token|password|secret|ip|nic|birth)/i.test(field))
    .slice(0, 50);
}
function csvCell(value: unknown): string {
  const raw = value === null || value === undefined ? "" : String(value);
  const safe = /^[\s]*[=+@-]/.test(raw) ? `'${raw}` : raw;
  return `"${safe.replace(/"/g, '""')}"`;
}
export function buildReportExport(request: ExportRequest, rows: readonly Record<string, unknown>[]): string {
  if (!canExportReport(request)) throw new Error("REPORT_EXPORT_NOT_AUTHORIZED");
  const fields = sanitizeReportFields(request.requestedFields)
    .filter((field) => ALLOWED_FIELDS[request.kind]?.includes(field));
  if (!fields.length) throw new Error("REPORT_EXPORT_NO_ALLOWED_FIELDS");
  const safeRows = rows.map((row) => Object.fromEntries(fields.map((field) => [field, row[field] ?? null])));
  return request.format === "json"
    ? JSON.stringify({ kind: request.kind, fields, rows: safeRows })
    : [fields.map(csvCell).join(","), ...safeRows.map((row) => fields.map((field) => csvCell(row[field])).join(","))].join("\n");
}
