export const TEMPLATE_PRESETS = ["classic", "modern", "minimal"] as const;
export type TemplatePreset = (typeof TEMPLATE_PRESETS)[number];
export type ReleaseLetterTemplate = {
  id: string; name: string; preset: TemplatePreset; version: number;
  page: { widthMm: number; heightMm: number; marginMm: number };
  fields: readonly { key: string; label: string; required: boolean; xMm: number; yMm: number; widthMm: number; heightMm: number }[];
  letterheadAssetId?: string; active?: boolean;
};
export type TemplateValidationError = { path: string; message: string };
const KEY = /^[a-z][a-z0-9_.-]{1,63}$/i;
const finitePositive = (value: number) => Number.isFinite(value) && value > 0;

export function validateReleaseLetterTemplate(input: ReleaseLetterTemplate): TemplateValidationError[] {
  const errors: TemplateValidationError[] = [];
  if (!input || typeof input !== "object") return [{ path: "template", message: "template must be an object" }];
  if (typeof input.id !== "string" || !input.id.trim()) errors.push({ path: "id", message: "id is required" });
  if (typeof input.name !== "string" || !input.name.trim()) errors.push({ path: "name", message: "name is required" });
  if (!TEMPLATE_PRESETS.includes(input.preset)) errors.push({ path: "preset", message: "unsupported preset" });
  if (!Number.isInteger(input.version) || input.version < 1) errors.push({ path: "version", message: "version must be a positive integer" });
  const page = input.page;
  if (!page || !finitePositive(page.widthMm) || !finitePositive(page.heightMm)) {
    errors.push({ path: "page", message: "page dimensions must be finite positive values" });
  } else {
    if (!Number.isFinite(page.marginMm) || page.marginMm < 0 || page.marginMm * 2 >= Math.min(page.widthMm, page.heightMm)) {
      errors.push({ path: "page.marginMm", message: "margin leaves no printable area" });
    }
  }
  if (!Array.isArray(input.fields)) return [...errors, { path: "fields", message: "fields must be an array" }];
  const keys = new Set<string>();
  for (const [index, field] of input.fields.entries()) {
    if (!field || typeof field !== "object") { errors.push({ path: `fields[${index}]`, message: "field must be an object" }); continue; }
    if (typeof field.key !== "string" || !KEY.test(field.key)) errors.push({ path: `fields[${index}].key`, message: "invalid field key" });
    if (typeof field.key === "string" && keys.has(field.key)) errors.push({ path: `fields[${index}].key`, message: "duplicate field key" });
    if (typeof field.key === "string") keys.add(field.key);
    if (typeof field.label !== "string" || !field.label.trim()) errors.push({ path: `fields[${index}].label`, message: "label is required" });
    if (typeof field.required !== "boolean") errors.push({ path: `fields[${index}].required`, message: "required must be boolean" });
    const values = [field.xMm, field.yMm, field.widthMm, field.heightMm];
    if (!values.every(Number.isFinite) || field.widthMm <= 0 || field.heightMm <= 0) errors.push({ path: `fields[${index}]`, message: "field geometry must be finite and dimensions positive" });
    else if (page && field.xMm >= 0 && field.yMm >= 0 &&
      (field.xMm + field.widthMm > page.widthMm - page.marginMm || field.yMm + field.heightMm > page.heightMm - page.marginMm)) {
      errors.push({ path: `fields[${index}]`, message: "field extends outside printable area" });
    } else if (field.xMm < page?.marginMm || field.yMm < page?.marginMm) {
      errors.push({ path: `fields[${index}]`, message: "field starts outside printable area" });
    }
  }
  return errors;
}

export function exportTemplateConfig(template: ReleaseLetterTemplate): string {
  if (validateReleaseLetterTemplate(template).length) throw new Error("INVALID_TEMPLATE");
  return JSON.stringify({ schema: "sccmu.release-letter-template.v1", template });
}

export function importTemplateConfig(serialized: string): ReleaseLetterTemplate {
  if (typeof serialized !== "string" || serialized.length > 65536) throw new Error("INVALID_TEMPLATE_PACKAGE");
  let parsed: unknown;
  try { parsed = JSON.parse(serialized); } catch { throw new Error("INVALID_TEMPLATE_PACKAGE"); }
  if (!parsed || typeof parsed !== "object" || (parsed as { schema?: unknown }).schema !== "sccmu.release-letter-template.v1") {
    throw new Error("INVALID_TEMPLATE_PACKAGE");
  }
  const template = (parsed as { template?: unknown }).template as ReleaseLetterTemplate;
  if (validateReleaseLetterTemplate(template).length) throw new Error("INVALID_TEMPLATE");
  return template;
}
