export const TEMPLATE_PRESETS = ["classic","modern","minimal"] as const;
export type TemplatePreset = (typeof TEMPLATE_PRESETS)[number];

export type ReleaseLetterTemplate = {
  id: string;
  name: string;
  preset: TemplatePreset;
  version: number;
  page: { widthMm: number; heightMm: number; marginMm: number };
  fields: readonly { key: string; label: string; required: boolean; xMm: number; yMm: number; widthMm: number; heightMm: number }[];
  letterheadAssetId?: string;
  active?: boolean;
};

export type TemplateValidationError = { path: string; message: string };

const KEY = /^[a-z][a-z0-9_.-]{1,63}$/i;

export function validateReleaseLetterTemplate(input: ReleaseLetterTemplate): TemplateValidationError[] {
  const errors: TemplateValidationError[] = [];
  if (!input.id.trim()) errors.push({ path: "id", message: "id is required" });
  if (!input.name.trim()) errors.push({ path: "name", message: "name is required" });
  if (!TEMPLATE_PRESETS.includes(input.preset)) errors.push({ path: "preset", message: "unsupported preset" });
  if (!Number.isInteger(input.version) || input.version < 1) errors.push({ path: "version", message: "version must be a positive integer" });
  if (input.page.widthMm <= 0 || input.page.heightMm <= 0) errors.push({ path: "page", message: "page dimensions must be positive" });
  if (input.page.marginMm < 0 || input.page.marginMm * 2 >= Math.min(input.page.widthMm, input.page.heightMm)) errors.push({ path: "page.marginMm", message: "margin leaves no printable area" });
  const keys = new Set<string>();
  for (const [index, field] of input.fields.entries()) {
    if (!KEY.test(field.key)) errors.push({ path: `fields[${index}].key`, message: "invalid field key" });
    if (keys.has(field.key)) errors.push({ path: `fields[${index}].key`, message: "duplicate field key" });
    keys.add(field.key);
    if (field.widthMm <= 0 || field.heightMm <= 0) errors.push({ path: `fields[${index}]`, message: "field dimensions must be positive" });
    if (field.xMm < input.page.marginMm || field.yMm < input.page.marginMm) errors.push({ path: `fields[${index}]`, message: "field starts outside printable area" });
  }
  return errors;
}

export function exportTemplateConfig(template: ReleaseLetterTemplate): string {
  const errors = validateReleaseLetterTemplate(template);
  if (errors.length) throw new Error("INVALID_TEMPLATE");
  return JSON.stringify({ schema: "sccmu.release-letter-template.v1", template });
}

export function importTemplateConfig(serialized: string): ReleaseLetterTemplate {
  const parsed = JSON.parse(serialized) as { schema?: string; template?: ReleaseLetterTemplate };
  if (parsed.schema !== "sccmu.release-letter-template.v1" || !parsed.template) throw new Error("INVALID_TEMPLATE_PACKAGE");
  if (validateReleaseLetterTemplate(parsed.template).length) throw new Error("INVALID_TEMPLATE");
  return parsed.template;
}
