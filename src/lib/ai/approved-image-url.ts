export function isApprovedSccmuStorageImageUrl(value: string, supabaseUrl: string | undefined): boolean {
  if (!supabaseUrl) return false;
  try {
    const candidate = new URL(value);
    const trusted = new URL(supabaseUrl);
    return candidate.protocol === "https:" &&
      trusted.protocol === "https:" &&
      candidate.hostname === trusted.hostname &&
      !candidate.username &&
      !candidate.password &&
      candidate.pathname.startsWith("/storage/v1/object/");
  } catch {
    return false;
  }
}
