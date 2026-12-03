import { createFileRoute, redirect } from "@tanstack/react-router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { useEffect, useMemo, useRef, useState } from "react";
import { toast } from "sonner";
import {
  FileText, Plus, Search, Trash2, ArrowUp, ArrowDown, Download, Eye, Pencil,
  Archive, RefreshCw, CheckCircle2, X, Loader2, Upload,
} from "lucide-react";
import { PortalPage, Card, SectionTitle, Empty } from "@/components/portal/PortalUI";
import { getPortalAccess } from "@/lib/access";
import { canAccessPortalModule } from "@/lib/portal-modules";
import {
  listReleaseLetters, saveReleaseLetter, deleteReleaseLetter, archiveReleaseLetter,
  generateReleaseLetterDocx, listLetterMemberOptions, listLetterTemplates,
  uploadLetterTemplate, setActiveTemplate,
  type LetterRecord, type LetterMemberOption,
} from "@/lib/letters.functions";
import { DEFAULT_LETTER_BODY, validateLetter, type LetterStudent } from "@/lib/letter-doc";
import { releaseLetterPdfObjectUrl, downloadReleaseLetterPdf } from "@/lib/release-letter-pdf";
import { DEFAULT_LETTER_PDF_LAYOUT, LETTER_PDF_LAYOUT_PRESETS_STORAGE_KEY, LETTER_PDF_LAYOUT_STORAGE_KEY, normalizeLetterPdfLayout, normalizeLetterPdfLayoutPreset, normalizeLetterPdfLayoutPresets, type LetterPdfLayout, type LetterPdfLayoutPreset } from "@/lib/letter-pdf-layout";

export const Route = createFileRoute("/_authenticated/portal/admin/release-letters")({
  beforeLoad: async ({ context }) => {
    const access = await getPortalAccess(context.user.id);
    if (!canAccessPortalModule(access.roles, "/portal/admin/release-letters")) throw redirect({ to: "/portal" });
    return { access };
  },
  head: () => ({ meta: [
    { title: "Release Letter Designer · SCCMU Portal" },
    { name: "description", content: "Design, preview and manage SCCMU official release letters." },
    { property: "og:title", content: "Release Letter Designer · SCCMU Portal" },
    { property: "og:description", content: "Design, preview and manage SCCMU official release letters." },
    { property: "og:type", content: "website" },
    { name: "twitter:card", content: "summary" },
  ] }),
  component: ReleaseLettersPage,
});

const today = () => new Date().toISOString().slice(0, 10);

type Draft = {
  id: string | null;
  ref_no: string | null;
  letter_date: string;
  event_name: string;
  body: string;
  students: LetterStudent[];
};

const emptyDraft = (): Draft => ({
  id: null, ref_no: null, letter_date: today(), event_name: "", body: DEFAULT_LETTER_BODY, students: [],
});

function ReleaseLettersPage() {
  const { access } = Route.useRouteContext();
  const isAdmin = access.roles.includes("administrator");
  const qc = useQueryClient();

  const fetchLetters = useServerFn(listReleaseLetters);
  const fetchMembers = useServerFn(listLetterMemberOptions);
  const save = useServerFn(saveReleaseLetter);
  const remove = useServerFn(deleteReleaseLetter);
  const archive = useServerFn(archiveReleaseLetter);
  const generate = useServerFn(generateReleaseLetterDocx);

  const letters = useQuery({ queryKey: ["release-letters"], queryFn: () => fetchLetters({} as never) });
  const members = useQuery({ queryKey: ["letter-members"], queryFn: () => fetchMembers({} as never) });

  const actionLock = useRef(false);
  const [actionBusy, setActionBusy] = useState(false);
  async function runAction(action: () => Promise<unknown>) {
    if (actionLock.current) return;
    actionLock.current = true;
    setActionBusy(true);
    try { await action(); }
    catch (error) { toast.error(error instanceof Error ? error.message : "Letter action failed"); }
    finally { actionLock.current = false; setActionBusy(false); }
  }

  const [mode, setMode] = useState<"history" | "builder">("history");
  const [step, setStep] = useState(1);
  const [draft, setDraft] = useState<Draft>(emptyDraft);
  const [generated, setGenerated] = useState<{ ref_no: string; event: string } | null>(null);
  const [pdfLayout, setPdfLayout] = useState<LetterPdfLayout>(DEFAULT_LETTER_PDF_LAYOUT);
  const [layoutReady, setLayoutReady] = useState(false);

  useEffect(() => {
    try {
      const saved = localStorage.getItem(LETTER_PDF_LAYOUT_STORAGE_KEY);
      if (saved) setPdfLayout(normalizeLetterPdfLayout(JSON.parse(saved)));
    } catch {
      // Ignore invalid or unavailable browser storage and keep the official defaults.
    }
    setLayoutReady(true);
  }, []);

  useEffect(() => {
    if (!layoutReady) return;
    try {
      localStorage.setItem(LETTER_PDF_LAYOUT_STORAGE_KEY, JSON.stringify(pdfLayout));
    } catch {
      // PDF generation still works when browser storage is disabled or full.
    }
  }, [layoutReady, pdfLayout]);

  const startNew = () => { setDraft(emptyDraft()); setStep(1); setGenerated(null); setMode("builder"); };
  const editLetter = (l: LetterRecord) => {
    setDraft({
      id: l.id, ref_no: l.ref_no, letter_date: l.letter_date, event_name: l.event_name,
      body: l.body ?? "",
      students: l.students.map((s) => ({ full_name: s.full_name, class_name: s.class_name, member_user_id: s.member_user_id })),
    });
    setStep(1); setGenerated(null); setMode("builder");
  };

  const saveMut = useMutation({
    mutationFn: async () => save({ data: { id: draft.id, letter_date: draft.letter_date, event_name: draft.event_name, body: draft.body, students: draft.students } }),
    onError: (error) => toast.error(error.message ?? "Could not save the draft"),
    onSuccess: (row: any) => {
      setDraft((d) => ({ ...d, id: row?.id ?? d.id, ref_no: row?.ref_no ?? d.ref_no }));
      qc.invalidateQueries({ queryKey: ["release-letters"] });
    },
  });

  const generateMut = useMutation({
    mutationFn: async () => {
      const row: any = await save({ data: { id: draft.id, letter_date: draft.letter_date, event_name: draft.event_name, body: draft.body, students: draft.students } });
      const id = row?.id ?? draft.id;
      if (!id) throw new Error("Letter could not be saved");
      // Preserve the saved draft ID even if generation fails, avoiding duplicate retry drafts.
      setDraft((d) => ({ ...d, id, ref_no: row?.ref_no ?? d.ref_no }));
      const docx = await generate({ data: { id } });
      return { id, ref_no: row?.ref_no ?? draft.ref_no ?? "", docx };
    },
    onSuccess: async (res: any) => {
      setDraft((d) => ({ ...d, id: res.id, ref_no: res.ref_no }));
      setGenerated({ ref_no: res.ref_no, event: draft.event_name });
      qc.invalidateQueries({ queryKey: ["release-letters"] });
      toast.success("Release letter generated");
    },
    onError: (e: any) => toast.error(e?.message ?? "Could not generate the letter"),
  });

  async function downloadDocxFor(id: string, refNo: string, eventName: string) {
    try {
      const res: any = await generate({ data: { id } });
      const bin = atob(res.base64);
      const bytes = new Uint8Array(bin.length);
      for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
      const url = URL.createObjectURL(new Blob([bytes], { type: "application/vnd.openxmlformats-officedocument.wordprocessingml.document" }));
      const a = document.createElement("a");
      a.href = url; a.download = res.filename ?? `${refNo} - ${eventName}.docx`; a.click();
      URL.revokeObjectURL(url);
      qc.invalidateQueries({ queryKey: ["release-letters"] });
    } catch (e: any) {
      toast.error(e?.message ?? "Could not build the Word document");
    }
  }

  const errors = validateLetter({ letter_date: draft.letter_date, event_name: draft.event_name, students: draft.students });

  return (
    <PortalPage
      title="Release Letter Designer"
      eyebrow="Official correspondence"
      description="Create, preview and manage official release letters while preserving the master Word document."
      action={
        mode === "history" ? (
          <button onClick={startNew} className="inline-flex items-center gap-2 rounded-full bg-foreground px-4 py-2 text-xs font-bold uppercase tracking-[0.16em] text-background">
            <Plus className="h-3.5 w-3.5" /> New letter
          </button>
        ) : (
          <button onClick={() => setMode("history")} className="inline-flex items-center gap-2 rounded-full border border-border px-4 py-2 text-xs font-bold uppercase tracking-[0.16em]">
            <X className="h-3.5 w-3.5" /> Close builder
          </button>
        )
      }
    >
      {mode === "builder" ? (
        <div className="space-y-6">
          <Steps step={step} />

          {step === 1 && (
            <Card>
              <SectionTitle sub="These appear on the official letterhead.">Letter details</SectionTitle>
              <div className="grid gap-4 md:grid-cols-2">
                <Field label="Date">
                  <input type="date" value={draft.letter_date} onChange={(e) => setDraft({ ...draft, letter_date: e.target.value })} className={inputCls} />
                </Field>
                <Field label="Event name">
                  <input value={draft.event_name} placeholder="SCCMU Media Coverage - NONIMI 2026"
                    onChange={(e) => setDraft({ ...draft, event_name: e.target.value })} className={inputCls} />
                </Field>
              </div>
              <div className="mt-4">
                <Field label="Body / additional details (optional)">
                  <textarea rows={5} value={draft.body} onChange={(e) => setDraft({ ...draft, body: e.target.value })} className={inputCls} />
                </Field>
              </div>
              <div className="mt-5 flex justify-end">
                <button onClick={() => setStep(2)} disabled={!draft.event_name.trim() || !draft.letter_date}
                  className="rounded-full bg-foreground px-5 py-2.5 text-xs font-bold uppercase tracking-[0.16em] text-background disabled:opacity-40">
                  Next: select students
                </button>
              </div>
            </Card>
          )}

          {step === 2 && (
            <StudentStep
              members={members.data ?? []}
              membersLoading={members.isLoading}
              membersError={members.isError}
              students={draft.students}
              setStudents={(students) => setDraft({ ...draft, students })}
              onBack={() => setStep(1)}
              onNext={() => setStep(3)}
            />
          )}

          {step === 3 && (
            <PreviewStep
              draft={draft} errors={errors}
              layout={pdfLayout}
              onLayoutChange={(patch) => setPdfLayout((current) => normalizeLetterPdfLayout({ ...current, ...patch }))}
              onBack={() => setStep(2)}
              onEditField={(patch) => setDraft({ ...draft, ...patch })}
              onGenerate={() => runAction(() => generateMut.mutateAsync())}
              generating={generateMut.isPending || actionBusy || saveMut.isPending}
              generated={generated}
              onDownloadDocx={() => runAction(async () => { if (draft.id) await downloadDocxFor(draft.id, draft.ref_no ?? "letter", draft.event_name); })}
              onAnother={startNew}
              saving={saveMut.isPending || actionBusy || generateMut.isPending}
              onSaveDraft={() => runAction(async () => { await saveMut.mutateAsync(); toast.success("Draft saved"); })}
            />
          )}
        </div>
      ) : (
        <div className="space-y-6">
          <Card>
            <SectionTitle sub="Every generated letter is kept with its students and reference number.">Letter history</SectionTitle>
            {letters.isLoading ? (
              <div className="flex items-center gap-2 text-sm text-muted-foreground"><Loader2 className="h-4 w-4 animate-spin" /> Loading…</div>
            ) : letters.isError ? (
              <Empty>Could not load release letters. Check your connection and try again.</Empty>
            ) : !(letters.data ?? []).length ? (
              <Empty>No release letters yet. Create your first one.</Empty>
            ) : (
              <div className="space-y-3">
                {(letters.data as LetterRecord[]).map((l) => (
                  <div key={l.id} className="rounded-xl border border-border p-4">
                    <div className="flex flex-wrap items-start justify-between gap-3">
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="rounded-full bg-muted px-2.5 py-1 text-[10px] font-bold tracking-[0.14em]">{l.ref_no}</span>
                          <span className={`rounded-full px-2.5 py-1 text-[10px] font-bold uppercase tracking-[0.14em] ${
                            l.status === "generated" ? "bg-emerald-500/15 text-emerald-600 dark:text-emerald-400"
                            : l.status === "archived" ? "bg-muted text-muted-foreground" : "bg-amber/20 text-amber-700 dark:text-amber-300"}`}>{l.status}</span>
                        </div>
                        <div className="mt-2 font-semibold break-words">{l.event_name}</div>
                        <div className="text-xs text-muted-foreground mt-1">
                          {new Date(`${l.letter_date}T00:00:00`).toLocaleDateString("en-GB", { day: "2-digit", month: "long", year: "numeric" })}
                          {" · "}{l.students.length} student{l.students.length === 1 ? "" : "s"}
                          {l.created_by_name ? ` · by ${l.created_by_name}` : ""}
                        </div>
                      </div>
                      <div className="flex flex-wrap gap-2">
                        <IconBtn onClick={() => editLetter(l)} icon={Pencil} label="Edit" />
                        <IconBtn onClick={async () => {
                          const url = await releaseLetterPdfObjectUrl({ letter_date: l.letter_date, event_name: l.event_name, body: l.body ?? "", students: l.students }, pdfLayout);
                          window.open(url, "_blank");
                        }} icon={Eye} label="View PDF" />
                        <IconBtn onClick={() => downloadReleaseLetterPdf(
                          { letter_date: l.letter_date, event_name: l.event_name, body: l.body ?? "", students: l.students },
                          `${l.ref_no} - ${l.event_name}.pdf`, pdfLayout)} icon={Download} label="PDF" />
                        <IconBtn disabled={actionBusy} onClick={() => runAction(() => downloadDocxFor(l.id, l.ref_no, l.event_name))} icon={RefreshCw} label="Word" />
                        <IconBtn disabled={actionBusy} onClick={() => runAction(async () => { await archive({ data: { id: l.id, archived: l.status !== "archived" } }); qc.invalidateQueries({ queryKey: ["release-letters"] }); })}
                          icon={Archive} label={l.status === "archived" ? "Unarchive" : "Archive"} />
                        <IconBtn disabled={actionBusy} danger onClick={() => runAction(async () => {
                          if (!confirm(`Delete ${l.ref_no}?`)) return;
                          await remove({ data: { id: l.id } });
                          qc.invalidateQueries({ queryKey: ["release-letters"] });
                          toast.success("Letter deleted");
                        })} icon={Trash2} label="Delete" />
                      </div>
                    </div>
                    {l.students.length ? (
                      <div className="mt-3 flex flex-wrap gap-1.5">
                        {l.students.map((s, i) => (
                          <span key={i} className="rounded-md bg-muted px-2 py-1 text-[11px]">{s.full_name} — {s.class_name}</span>
                        ))}
                      </div>
                    ) : null}
                  </div>
                ))}
              </div>
            )}
          </Card>

          {isAdmin ? <TemplateCard /> : null}
        </div>
      )}
    </PortalPage>
  );
}

const inputCls = "w-full rounded-lg border border-border bg-background px-3 py-2.5 text-sm outline-none focus:border-foreground";

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <label className="block">
      <div className="mb-1.5 text-[10px] font-bold uppercase tracking-[0.18em] text-muted-foreground">{label}</div>
      {children}
    </label>
  );
}

function IconBtn({ icon: Icon, label, onClick, danger, disabled }: { icon: any; label: string; onClick: () => void; danger?: boolean; disabled?: boolean }) {
  return (
    <button onClick={onClick} disabled={disabled}
      className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-[11px] font-semibold transition-colors ${
        danger ? "border-red-500/40 text-red-600 hover:bg-red-500 hover:text-white" : "border-border hover:bg-muted"}`}>
      <Icon className="h-3.5 w-3.5" /> {label}
    </button>
  );
}

function Steps({ step }: { step: number }) {
  const labels = ["Letter details", "Select students", "Preview & generate"];
  return (
    <div className="flex flex-wrap gap-2">
      {labels.map((l, i) => (
        <div key={l} className={`flex items-center gap-2 rounded-full border px-3.5 py-1.5 text-[11px] font-bold uppercase tracking-[0.14em] ${
          step === i + 1 ? "border-foreground bg-foreground text-background" : step > i + 1 ? "border-emerald-500/40 text-emerald-600 dark:text-emerald-400" : "border-border text-muted-foreground"}`}>
          <span>{i + 1}</span> {l}
        </div>
      ))}
    </div>
  );
}

function StudentStep({ members, membersLoading, membersError, students, setStudents, onBack, onNext }: {
  members: LetterMemberOption[];
  membersLoading: boolean;
  membersError: boolean;
  students: LetterStudent[];
  setStudents: (s: LetterStudent[]) => void;
  onBack: () => void; onNext: () => void;
}) {
  const [q, setQ] = useState("");
  const selectedIds = new Set(students.map((s) => s.member_user_id).filter(Boolean) as string[]);
  const filtered = useMemo(() => {
    const t = q.trim().toLowerCase();
    return members.filter((m) => !t || m.full_name.toLowerCase().includes(t) || (m.class_name ?? "").toLowerCase().includes(t)).slice(0, 40);
  }, [members, q]);

  const add = (m: LetterMemberOption) => {
    if (selectedIds.has(m.id)) { toast.error(`${m.full_name} is already on the list`); return; }
    setStudents([...students, { full_name: m.full_name, class_name: m.class_name, member_user_id: m.id }]);
  };
  const move = (i: number, dir: -1 | 1) => {
    const next = [...students];
    const j = i + dir;
    if (j < 0 || j >= next.length) return;
    [next[i], next[j]] = [next[j]!, next[i]!];
    setStudents(next);
  };
  const patch = (i: number, p: Partial<LetterStudent>) =>
    setStudents(students.map((s, idx) => (idx === i ? { ...s, ...p } : s)));

  return (
    <div className="grid gap-6 lg:grid-cols-2">
      <Card>
        <SectionTitle sub="Names and classes come straight from the member records.">Add students</SectionTitle>
        <div className="relative">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search by name or class"
            className={`${inputCls} pl-9`} />
        </div>
        <div className="mt-3 max-h-[380px] space-y-1.5 overflow-y-auto">
          {membersLoading ? <div className="flex items-center gap-2 p-4 text-sm text-muted-foreground"><Loader2 className="h-4 w-4 animate-spin" /> Loading members…</div> : null}
          {membersError ? <div className="p-4 text-sm text-muted-foreground">Could not load members. You can still add someone manually.</div> : null}
          {!membersLoading && !membersError && !filtered.length ? <div className="p-4 text-sm text-muted-foreground">No members match that search.</div> : null}
          {!membersError && filtered.map((m) => (
            <button key={m.id} onClick={() => add(m)} disabled={selectedIds.has(m.id)}
              className="flex w-full items-center justify-between gap-3 rounded-lg border border-border px-3 py-2.5 text-left text-sm hover:bg-muted disabled:opacity-40">
              <span className="min-w-0">
                <span className="block truncate font-medium">{m.full_name}</span>
                <span className="text-xs text-muted-foreground">{m.class_name || "No class on record"}</span>
              </span>
              {selectedIds.has(m.id) ? <CheckCircle2 className="h-4 w-4 text-emerald-500" /> : <Plus className="h-4 w-4 text-muted-foreground" />}
            </button>
          ))}
        </div>
        <button onClick={() => setStudents([...students, { full_name: "", class_name: "", member_user_id: null }])}
          className="mt-3 w-full rounded-lg border border-dashed border-border py-2.5 text-xs font-semibold hover:bg-muted">
          + Add someone manually
        </button>
      </Card>

      <Card>
        <SectionTitle sub="Edit or reorder before previewing.">On this letter ({students.length})</SectionTitle>
        {!students.length ? <Empty>No students added yet.</Empty> : (
          <div className="space-y-2">
            {students.map((s, i) => (
              <div key={i} className="rounded-lg border border-border p-3">
                <div className="flex items-center gap-2">
                  <span className="w-6 text-xs font-bold text-muted-foreground">{String(i + 1).padStart(2, "0")}</span>
                  <input value={s.full_name} onChange={(e) => patch(i, { full_name: e.target.value })} placeholder="Full name"
                    className="min-w-0 flex-1 rounded-md border border-border bg-background px-2.5 py-1.5 text-sm" />
                  <input value={s.class_name} onChange={(e) => patch(i, { class_name: e.target.value })} placeholder="Class"
                    className="w-24 rounded-md border border-border bg-background px-2.5 py-1.5 text-sm" />
                </div>
                <div className="mt-2 flex justify-end gap-1.5">
                  <IconBtn icon={ArrowUp} label="Up" onClick={() => move(i, -1)} />
                  <IconBtn icon={ArrowDown} label="Down" onClick={() => move(i, 1)} />
                  <IconBtn danger icon={Trash2} label="Remove" onClick={() => setStudents(students.filter((_, idx) => idx !== i))} />
                </div>
              </div>
            ))}
          </div>
        )}
        <div className="mt-5 flex justify-between gap-3">
          <button onClick={onBack} className="rounded-full border border-border px-5 py-2.5 text-xs font-bold uppercase tracking-[0.16em]">Back</button>
          <button onClick={onNext} disabled={!students.length}
            className="rounded-full bg-foreground px-5 py-2.5 text-xs font-bold uppercase tracking-[0.16em] text-background disabled:opacity-40">
            Next: preview
          </button>
        </div>
      </Card>
    </div>
  );
}

function PreviewStep({ draft, errors, onBack, onEditField, onGenerate, generating, generated, onDownloadDocx, onAnother, onSaveDraft, saving, layout, onLayoutChange }: {
  draft: Draft; errors: string[];
  onBack: () => void;
  onEditField: (p: Partial<Draft>) => void;
  onGenerate: () => void; generating: boolean;
  generated: { ref_no: string; event: string } | null;
  onDownloadDocx: () => void; onAnother: () => void;
  onSaveDraft: () => void; saving: boolean;
  layout: LetterPdfLayout;
  onLayoutChange: (patch: Partial<LetterPdfLayout>) => void;
}) {
  const [url, setUrl] = useState<string | null>(null);
  const [building, setBuilding] = useState(true);
  const [previewError, setPreviewError] = useState(false);
  const [presets, setPresets] = useState<LetterPdfLayoutPreset[]>([]);
  const [presetName, setPresetName] = useState("");
  const [selectedPreset, setSelectedPreset] = useState("");
  const [presetsReady, setPresetsReady] = useState(false);

  useEffect(() => {
    try {
      const saved = localStorage.getItem(LETTER_PDF_LAYOUT_PRESETS_STORAGE_KEY);
      if (saved) setPresets(normalizeLetterPdfLayoutPresets(JSON.parse(saved)));
    } catch {
      // Ignore invalid or unavailable browser storage.
    }
    setPresetsReady(true);
  }, []);

  useEffect(() => {
    if (!presetsReady) return;
    try {
      localStorage.setItem(LETTER_PDF_LAYOUT_PRESETS_STORAGE_KEY, JSON.stringify(presets));
    } catch {
      // Presets remain usable for the current page when storage is unavailable.
    }
  }, [presetsReady, presets]);

  useEffect(() => {
    let dead = false;
    let made: string | null = null;
    setBuilding(true);
    setPreviewError(false);
    releaseLetterPdfObjectUrl({ letter_date: draft.letter_date, event_name: draft.event_name, body: draft.body, students: draft.students }, layout)
      .then((u) => { if (dead) { URL.revokeObjectURL(u); return; } made = u; setUrl(u); })
      .catch(() => {
        if (!dead) {
          setPreviewError(true);
          toast.error("Could not build the preview");
        }
      })
      .finally(() => !dead && setBuilding(false));
    return () => { dead = true; if (made) URL.revokeObjectURL(made); };
  }, [draft.letter_date, draft.event_name, draft.body, JSON.stringify(draft.students), layout]);

  function savePreset() {
    const name = presetName.trim().slice(0, 40);
    if (!name) {
      toast.error("Enter a name for this layout preset");
      return;
    }
    const preset: LetterPdfLayoutPreset = {
      format: "sccmu-release-letter-pdf-layout",
      version: 1,
      name,
      layout: normalizeLetterPdfLayout(layout),
    };
    setPresets((current) =>
      normalizeLetterPdfLayoutPresets([
        preset,
        ...current.filter((item) => item.name.toLocaleLowerCase() !== name.toLocaleLowerCase()),
      ]),
    );
    setSelectedPreset(name);
    toast.success("Layout preset saved");
  }

  function loadPreset() {
    const preset = presets.find((item) => item.name === selectedPreset);
    if (!preset) {
      toast.error("Choose a saved preset first");
      return;
    }
    onLayoutChange(preset.layout);
    setPresetName(preset.name);
    toast.success("Layout preset applied");
  }

  function removePreset() {
    if (!selectedPreset) return;
    setPresets((current) => current.filter((item) => item.name !== selectedPreset));
    setSelectedPreset("");
    toast.success("Layout preset removed");
  }

  function exportPreset() {
    const preset = presets.find((item) => item.name === selectedPreset);
    if (!preset) {
      toast.error("Choose a saved preset first");
      return;
    }
    const blob = new Blob([JSON.stringify(preset, null, 2)], { type: "application/json" });
    const downloadUrl = URL.createObjectURL(blob);
    const anchor = document.createElement("a");
    const safeName = preset.name.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "") || "layout";
    anchor.href = downloadUrl;
    anchor.download = `sccmu-pdf-layout-${safeName}.json`;
    anchor.click();
    URL.revokeObjectURL(downloadUrl);
  }

  async function importPreset(file: File | undefined) {
    if (!file) return;
    if (file.size > 32 * 1024) {
      toast.error("Preset files must be 32 KB or smaller");
      return;
    }
    try {
      const parsed: unknown = JSON.parse(await file.text());
      const preset = normalizeLetterPdfLayoutPreset(parsed);
      if (!preset) throw new Error("This is not a valid SCCMU PDF layout preset");
      setPresets((current) =>
        normalizeLetterPdfLayoutPresets([
          preset,
          ...current.filter((item) => item.name.toLocaleLowerCase() !== preset.name.toLocaleLowerCase()),
        ]),
      );
      setSelectedPreset(preset.name);
      setPresetName(preset.name);
      onLayoutChange(preset.layout);
      toast.success("Preset imported and applied");
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Could not import this preset");
    }
  }

  return (
    <div className="grid gap-6 lg:grid-cols-[1fr_1.15fr]">
      <Card>
        <SectionTitle sub="Any last correction only affects this letter — never the master template.">Final edits</SectionTitle>
        <div className="mb-5 rounded-xl border border-border bg-muted/20 p-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <div className="text-[10px] font-bold uppercase tracking-[0.18em]">PDF layout designer</div>
              <p className="mt-1 text-xs text-muted-foreground">Adjust the printed PDF and watch the preview update.</p>
            </div>
            <button type="button" onClick={() => onLayoutChange(DEFAULT_LETTER_PDF_LAYOUT)}
              className="rounded-full border border-border px-3 py-2 text-[10px] font-bold uppercase tracking-widest">
              Reset layout
            </button>
          </div>
          <div className="mt-4 grid gap-4 sm:grid-cols-2">
            <LayoutRange label="Left margin" unit="mm" value={layout.left} min={60} max={85} step={1}
              onChange={(value) => onLayoutChange({ left: value })} />
            <LayoutRange label="Right edge" unit="mm" value={layout.right} min={175} max={202} step={1}
              onChange={(value) => onLayoutChange({ right: value })} />
            <LayoutRange label="Top start" unit="mm" value={layout.top} min={48} max={90} step={1}
              onChange={(value) => onLayoutChange({ top: value })} />
            <LayoutRange label="Bottom limit" unit="mm" value={layout.bottom} min={220} max={280} step={1}
              onChange={(value) => onLayoutChange({ bottom: value })} />
            <LayoutRange label="Font size" unit="pt" value={layout.fontSize} min={9} max={14} step={0.5}
              onChange={(value) => onLayoutChange({ fontSize: value })} />
            <LayoutRange label="Line spacing" unit="mm" value={layout.lineSpacing} min={4.2} max={8} step={0.1}
              onChange={(value) => onLayoutChange({ lineSpacing: value })} />
            <LayoutRange label="Paragraph gap" unit="mm" value={layout.paragraphSpacing} min={0} max={8} step={0.5}
              onChange={(value) => onLayoutChange({ paragraphSpacing: value })} />
            <LayoutRange label="Signature gap" unit="mm" value={layout.signatureSpacing} min={8} max={20} step={0.5}
              onChange={(value) => onLayoutChange({ signatureSpacing: value })} />
          </div>
          <div className="mt-4 rounded-lg border border-border bg-background/60 p-3">
            <div className="text-[10px] font-bold uppercase tracking-[0.16em]">Saved layout presets</div>
            <div className="mt-2 grid gap-2 sm:grid-cols-3">
              <select value={selectedPreset} onChange={(event) => setSelectedPreset(event.target.value)}
                disabled={!presets.length} className={`${inputCls} sm:col-span-3`}>
                <option value="">Choose a preset</option>
                {presets.map((preset) => <option key={preset.name} value={preset.name}>{preset.name}</option>)}
              </select>
              <button type="button" onClick={loadPreset} disabled={!selectedPreset}
                className="rounded-full border border-border px-3 py-2 text-[10px] font-bold uppercase tracking-widest disabled:opacity-40">Load</button>
              <button type="button" onClick={exportPreset} disabled={!selectedPreset}
                className="rounded-full border border-border px-3 py-2 text-[10px] font-bold uppercase tracking-widest disabled:opacity-40">Export</button>
              <button type="button" onClick={removePreset} disabled={!selectedPreset}
                className="rounded-full border border-border px-3 py-2 text-[10px] font-bold uppercase tracking-widest disabled:opacity-40">Delete</button>
            </div>
            <div className="mt-2 grid gap-2 sm:grid-cols-2">
              <input value={presetName} maxLength={40} onChange={(event) => setPresetName(event.target.value)}
                placeholder="Name this layout" aria-label="Layout preset name" className={`${inputCls} sm:col-span-2`} />
              <button type="button" onClick={savePreset}
                className="rounded-full border border-border px-3 py-2 text-[10px] font-bold uppercase tracking-widest">Save current</button>
              <label className="inline-flex cursor-pointer items-center justify-center rounded-full border border-border px-3 py-2 text-[10px] font-bold uppercase tracking-widest">
                Import JSON
                <input type="file" accept="application/json,.json" className="sr-only"
                  onChange={(event) => {
                    const file = event.currentTarget.files?.[0];
                    if (file) void importPreset(file);
                    event.currentTarget.value = "";
                  }} />
              </label>
            </div>
            <p className="mt-2 text-[11px] text-muted-foreground">
              Keep up to 10 presets in this browser. Export a JSON file to move a layout to another device.
            </p>
          </div>
          <p className="mt-3 text-[11px] text-muted-foreground">
            Layout settings are saved on this device only. The official letterhead artwork and Word master remain unchanged.
          </p>
        </div>
        <div className="space-y-4">
          <Field label="Date"><input type="date" value={draft.letter_date} onChange={(e) => onEditField({ letter_date: e.target.value })} className={inputCls} /></Field>
          <Field label="Event name"><input value={draft.event_name} onChange={(e) => onEditField({ event_name: e.target.value })} className={inputCls} /></Field>
          <Field label="Body"><textarea rows={5} value={draft.body} onChange={(e) => onEditField({ body: e.target.value })} className={inputCls} /></Field>
          <div>
            <div className="mb-1.5 text-[10px] font-bold uppercase tracking-[0.18em] text-muted-foreground">Students</div>
            <div className="space-y-1.5">
              {draft.students.map((s, i) => (
                <div key={i} className="flex items-center gap-2 text-sm">
                  <span className="w-6 text-xs text-muted-foreground">{String(i + 1).padStart(2, "0")}</span>
                  <span className="truncate">{s.full_name}</span>
                  <span className="ml-auto text-muted-foreground">{s.class_name}</span>
                </div>
              ))}
            </div>
          </div>
        </div>

        {errors.length ? (
          <ul className="mt-4 space-y-1 rounded-lg border border-red-500/30 bg-red-500/5 p-3 text-xs text-red-600 dark:text-red-400">
            {errors.map((e) => <li key={e}>• {e}</li>)}
          </ul>
        ) : null}

        <div className="mt-5 flex flex-wrap gap-2">
          <button onClick={onBack} className="rounded-full border border-border px-5 py-2.5 text-xs font-bold uppercase tracking-[0.16em]">Back</button>
          <button onClick={onSaveDraft} disabled={saving || errors.length > 0}
            className="rounded-full border border-border px-5 py-2.5 text-xs font-bold uppercase tracking-[0.16em] disabled:opacity-40">
            {saving ? "Saving…" : "Save draft"}
          </button>
          <button onClick={onGenerate} disabled={generating || errors.length > 0}
            className="inline-flex items-center gap-2 rounded-full bg-foreground px-5 py-2.5 text-xs font-bold uppercase tracking-[0.16em] text-background disabled:opacity-40">
            {generating ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <FileText className="h-3.5 w-3.5" />} Generate letter
          </button>
        </div>

        {generated ? (
          <div className="mt-5 rounded-xl border border-emerald-500/40 bg-emerald-500/10 p-4">
            <div className="flex items-center gap-2 text-sm font-bold text-emerald-700 dark:text-emerald-300">
              <CheckCircle2 className="h-4 w-4" /> Release letter generated successfully
            </div>
            <div className="mt-1 text-xs text-muted-foreground">{generated.ref_no} · {generated.event}</div>
            <div className="mt-3 flex flex-wrap gap-2">
              <IconBtn icon={Download} label="Download PDF" onClick={() => downloadReleaseLetterPdf(
                { letter_date: draft.letter_date, event_name: draft.event_name, body: draft.body, students: draft.students },
                `${generated.ref_no} - ${draft.event_name}.pdf`, layout)} />
              <IconBtn disabled={generating || saving} icon={Download} label="Download Word" onClick={onDownloadDocx} />
              <IconBtn icon={Plus} label="Create another" onClick={onAnother} />
            </div>
          </div>
        ) : null}
      </Card>

      <Card className="p-3 md:p-4">
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2 px-1">
          <div className="text-[10px] font-bold uppercase tracking-[0.18em] text-muted-foreground">A4 document preview</div>
          {url ? <a href={url} target="_blank" rel="noreferrer" className="text-[11px] font-semibold underline">Open full size</a> : null}
        </div>
        <div className="overflow-hidden rounded-xl border border-border bg-muted/40">
          {building ? (
            <div className="grid h-[420px] place-items-center px-4 text-center text-sm text-muted-foreground">
              <span className="inline-flex items-center gap-2"><Loader2 className="h-4 w-4 animate-spin" /> Building A4 preview…</span>
            </div>
          ) : previewError || !url ? (
            <div className="grid h-[420px] place-items-center px-6 text-center text-sm text-muted-foreground">
              The preview could not be built. Adjust a layout control to try again; your letter details are still here.
            </div>
          ) : (
            <iframe title="A4 release letter PDF preview" src={url} className="h-[480px] w-full sm:h-[620px] xl:h-[760px]" />
          )}
        </div>
        <p className="mt-2 px-1 text-[11px] text-muted-foreground">
          Rendered on the official 2026 letterhead artwork. Word download keeps the exact master document.
        </p>
      </Card>
    </div>
  );
}

function LayoutRange({ label, unit, value, min, max, step, onChange }: {
  label: string; unit: string; value: number; min: number; max: number; step: number;
  onChange: (value: number) => void;
}) {
  const display = Number.isInteger(value) ? String(value) : value.toFixed(1);
  return (
    <label className="block min-w-0">
      <span className="flex items-center justify-between gap-2 text-xs">
        <span className="font-medium">{label}</span>
        <span className="tabular-nums text-muted-foreground">{display} {unit}</span>
      </span>
      <div className="mt-2 grid grid-cols-[minmax(0,1fr)_5.5rem] items-center gap-3">
        <input type="range" min={min} max={max} step={step} value={value}
          onChange={(event) => onChange(Number(event.target.value))}
          className="w-full accent-brand" />
        <span className="relative">
          <input type="number" aria-label={`${label} in ${unit}`} min={min} max={max} step={step} value={value}
            onChange={(event) => onChange(Number(event.target.value))}
            className="w-full rounded-md border border-border bg-background py-1.5 pl-2 pr-7 text-right text-xs tabular-nums outline-none focus:border-foreground" />
          <span className="pointer-events-none absolute right-2 top-1/2 -translate-y-1/2 text-[10px] text-muted-foreground">{unit}</span>
        </span>
      </div>
    </label>
  );
}
function TemplateCard() {
  const qc = useQueryClient();
  const list = useServerFn(listLetterTemplates);
  const upload = useServerFn(uploadLetterTemplate);
  const activate = useServerFn(setActiveTemplate);
  const templates = useQuery({ queryKey: ["letter-templates"], queryFn: () => list({} as never) });
  const [busy, setBusy] = useState(false);
  const busyLock = useRef(false);

  async function onActivate(id: string) {
    if (busyLock.current) return;
    busyLock.current = true;
    setBusy(true);
    try {
      await activate({ data: { id } });
      qc.invalidateQueries({ queryKey: ["letter-templates"] });
      toast.success("Master template activated");
    } catch (error) { toast.error(error instanceof Error ? error.message : "Activation failed"); }
    finally { busyLock.current = false; setBusy(false); }
  }

  async function onFile(file: File) {
    if (busyLock.current) return;
    busyLock.current = true;
    setBusy(true);
    try {
      if (!file.size || file.size > 10 * 1024 * 1024) throw new Error("Template must be a non-empty Word file no larger than 10 MB");
      const buf = new Uint8Array(await file.arrayBuffer());
      let bin = "";
      for (let i = 0; i < buf.length; i++) bin += String.fromCharCode(buf[i] ?? 0);
      await upload({ data: { name: file.name.replace(/\.docx$/i, ""), base64: btoa(bin) } });
      qc.invalidateQueries({ queryKey: ["letter-templates"] });
      toast.success("New master template is now active");
    } catch (e: any) {
      toast.error(e?.message ?? "Upload failed");
    } finally { busyLock.current = false; setBusy(false); }
  }

  return (
    <Card>
      <SectionTitle sub="Existing letters keep the template they were made with.">Master template</SectionTitle>
      <div className="space-y-2">
        {templates.isLoading ? <div className="flex items-center gap-2 text-sm text-muted-foreground"><Loader2 className="h-4 w-4 animate-spin" /> Loading templates…</div> : null}
        {templates.isError ? <Empty>Could not load templates. Your existing master is unchanged.</Empty> : null}
        {!templates.isLoading && !templates.isError && !(templates.data ?? []).length ? <Empty>No uploaded templates found.</Empty> : null}
        {(templates.data ?? []).map((t: any) => (
          <div key={t.id} className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-border px-3 py-2.5 text-sm">
            <span className="font-medium">{t.name}</span>
            {t.active ? (
              <span className="rounded-full bg-emerald-500/15 px-2.5 py-1 text-[10px] font-bold uppercase tracking-[0.14em] text-emerald-600 dark:text-emerald-400">Active</span>
            ) : (
              <IconBtn disabled={busy} icon={CheckCircle2} label="Make active" onClick={() => onActivate(t.id)} />
            )}
          </div>
        ))}
      </div>
      <label className="mt-4 flex cursor-pointer items-center justify-center gap-2 rounded-lg border border-dashed border-border py-3 text-xs font-semibold hover:bg-muted">
        {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : <Upload className="h-4 w-4" />}
        Replace master .docx
        <input type="file" accept=".docx" disabled={busy} hidden onChange={(e) => { const f = e.target.files?.[0]; if (f) onFile(f); e.target.value = ""; }} />
      </label>
    </Card>
  );
}
