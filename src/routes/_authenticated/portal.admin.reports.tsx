import { createFileRoute, redirect } from "@tanstack/react-router";
import { useMutation } from "@tanstack/react-query";
import { useState } from "react";
import { PortalPage, Card } from "@/components/portal/PortalUI";
import { getPortalAccess } from "@/lib/access";
import { canAccessPortalModule } from "@/lib/portal-modules";
import { exportPortalReport } from "@/lib/reports/report.functions";
import { jsPDF } from "jspdf";
import autoTable from "jspdf-autotable";

export const Route = createFileRoute("/_authenticated/portal/admin/reports")({
  beforeLoad: async ({ context }) => {
    const access = await getPortalAccess(context.user.id);
    if (!canAccessPortalModule(access.roles, "/portal/admin/reports")) throw redirect({ to: "/portal" });
  },
  head: () => ({ meta: [
    { title: "Reports & Exports · SCCMU Portal" },
    { name: "description", content: "Generate authorized SCCMU portal reports and data exports." },
    { property: "og:title", content: "Reports & Exports · SCCMU Portal" },
    { property: "og:description", content: "Generate authorized SCCMU portal reports and data exports." },
    { property: "og:type", content: "website" },
    { name: "twitter:card", content: "summary" },
  ] }),
  component: ReportsPage,
});

const REPORTS: Record<string, { label: string; fields: string[] }> = {
  members: { label: "Member directory (non-sensitive fields)", fields: ["memberId", "name", "status", "division", "joinedAt"] },
  board: { label: "Leadership history", fields: ["position", "memberName", "term", "startsAt", "endsAt"] },
  activity: { label: "Activity log", fields: ["event", "date", "category", "points"] },
  points: { label: "Member points", fields: ["memberName", "total", "period"] },
  release_letters: { label: "Release letters", fields: ["reference", "memberName", "event", "issuedAt", "status"] },
};

function ReportsPage() {
  const [kind, setKind] = useState("members");
  const [format, setFormat] = useState<"csv" | "json" | "pdf">("csv");
  const [fields, setFields] = useState<string[]>(REPORTS.members.fields);
  const [message, setMessage] = useState("");
  const exportMutation = useMutation({
    mutationFn: (request: { kind: string; format: "csv" | "json" | "pdf"; fields: string[] }) =>
      exportPortalReport({ data: { kind: request.kind, format: request.format === "pdf" ? "json" : request.format, fields: request.fields } }),
    onMutate: () => setMessage(""),
    onSuccess: (result, request) => {
      if (request.format === "pdf") {
        const rows = JSON.parse(result.content) as Record<string, unknown>[];
        const document = new jsPDF({ orientation: "landscape", unit: "mm", format: "a4" });
        const reportTitle = REPORTS[request.kind]?.label ?? "SCCMU report";
        document.setProperties({ title: reportTitle, subject: "SCCMU portal report" });
        document.setFontSize(15);
        document.text(reportTitle, 14, 16);
        document.setFontSize(8);
        document.text(`Generated ${new Date().toLocaleString()} · ${rows.length} rows`, 14, 22);
        autoTable(document, {
          head: [request.fields],
          body: rows.map((row) => request.fields.map((field) => {
            const value = row[field];
            return value === null || value === undefined ? "" : typeof value === "object" ? JSON.stringify(value) : String(value);
          })),
          startY: 27,
          margin: { left: 14, right: 14 },
          styles: { fontSize: 7, cellPadding: 2, overflow: "linebreak" },
          headStyles: { fontStyle: "bold" },
          didDrawPage: (data) => {
            document.setFontSize(7);
            document.text(`SCCMU · Page ${data.pageNumber}`, 14, document.internal.pageSize.getHeight() - 7);
          },
        });
        document.save(`sccmu-${request.kind}-${new Date().toISOString().slice(0, 10)}.pdf`);
        setMessage(`Exported ${rows.length} rows as PDF.`);
        return;
      }
      const blob = new Blob([result.content], { type: result.mimeType });
      const url = URL.createObjectURL(blob);
      const anchor = document.createElement("a");
      anchor.href = url; anchor.download = result.filename; anchor.click();
      URL.revokeObjectURL(url);
      setMessage(`Exported ${result.rowCount} rows.`);
    },
    onError: (error) => setMessage(error.message),
  });
  const config = REPORTS[kind]!;
  function changeKind(value: string) {
    setKind(value); setFields(REPORTS[value]!.fields);
    setMessage("");
  }
  return (
    <PortalPage eyebrow="REPORTING" title="Reports & Exports" description="Download controlled snapshots of portal data. Choose only the fields needed for your task.">
      <Card className="max-w-3xl">
        <p className="text-sm text-muted-foreground">Generate role-checked CSV or JSON reports. Sensitive member contact and identity fields are excluded by design.</p>
        <div className="mt-5 grid gap-3 sm:grid-cols-2">
          <label className="text-xs font-semibold">Report type
            <select value={kind} onChange={(e) => changeKind(e.target.value)} className="mt-1 h-10 w-full rounded-lg border border-border bg-background px-3 text-sm">
              {Object.entries(REPORTS).map(([value, report]) => <option key={value} value={value}>{report.label}</option>)}
            </select>
          </label>
          <label className="text-xs font-semibold">Format
            <select value={format} onChange={(e) => setFormat(e.target.value as "csv" | "json" | "pdf")} className="mt-1 h-10 w-full rounded-lg border border-border bg-background px-3 text-sm">
              <option value="csv">CSV spreadsheet</option><option value="json">JSON data</option><option value="pdf">PDF report</option>
            </select>
          </label>
        </div>
        <h2 className="mt-6 text-xs font-bold uppercase tracking-wider">Included fields</h2>
        <div className="mt-3 grid gap-2 sm:grid-cols-2">
          {config.fields.map((field) => <label key={field} className="flex items-center gap-2 text-sm">
            <input type="checkbox" checked={fields.includes(field)}
              onChange={(e) => setFields((current) => e.target.checked ? [...current, field] : current.filter((v) => v !== field))} />
            {field}
          </label>)}
        </div>
        <button type="button" disabled={!fields.length || exportMutation.isPending}
          onClick={() => exportMutation.mutate({ kind, format, fields })} className="mt-6 h-11 rounded-lg bg-foreground px-5 text-xs font-bold uppercase tracking-wider text-background disabled:opacity-50">
          {exportMutation.isPending ? "Preparing export…" : "Generate export"}
        </button>
        {message && <p role={exportMutation.isError ? "alert" : "status"} className="mt-3 text-sm text-muted-foreground">{message}</p>}
      </Card>
    </PortalPage>
  );
}
