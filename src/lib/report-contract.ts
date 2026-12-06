export const REPORT_KINDS = ["members", "leadership", "points", "release_letters", "activity"] as const;
export type ReportKind = (typeof REPORT_KINDS)[number];

export type ReportColumn = {
  key: string;
  label: string;
};

export type ReportDefinition = {
  kind: ReportKind;
  title: string;
  columns: readonly ReportColumn[];
  permission: string;
};

export const REPORT_DEFINITIONS: readonly ReportDefinition[] = [
  { kind: "members", title: "Member directory", permission: "members.view", columns: [
    { key: "member_id", label: "Member ID" }, { key: "name", label: "Name" }, { key: "role", label: "Role" },
  ]},
  { kind: "leadership", title: "Leadership board", permission: "leadership.view", columns: [
    { key: "term", label: "Term" }, { key: "position", label: "Position" }, { key: "member_id", label: "Member ID" },
  ]},
  { kind: "points", title: "Points summary", permission: "points.view", columns: [
    { key: "member_id", label: "Member ID" }, { key: "points", label: "Points" },
  ]},
  { kind: "release_letters", title: "Release letters", permission: "release_letters.view", columns: [
    { key: "letter_id", label: "Letter ID" }, { key: "member_id", label: "Member ID" }, { key: "status", label: "Status" },
  ]},
  { kind: "activity", title: "Activity audit", permission: "audit.view", columns: [
    { key: "action", label: "Action" }, { key: "created_at", label: "Created at" }, { key: "actor_role", label: "Actor role" },
  ]},
];

export function getReportDefinition(kind: string): ReportDefinition | null {
  return REPORT_DEFINITIONS.find((item) => item.kind === kind) ?? null;
}

export function canExportReport(kind: string, permissions: readonly string[]): boolean {
  const definition = getReportDefinition(kind);
  return Boolean(definition && permissions.includes(definition.permission));
}
