import { describe, expect, it } from "vitest";
import { isApprovedSccmuStorageImageUrl } from "../approved-image-url";

describe("approved AI image URL boundary", () => {
  const base = "https://sccmu-project.supabase.co";
  it("accepts HTTPS objects from the configured Supabase storage host", () => {
    expect(isApprovedSccmuStorageImageUrl(
      "https://sccmu-project.supabase.co/storage/v1/object/public/gallery/photo.webp",
      base,
    )).toBe(true);
  });

  it("rejects external hosts, insecure URLs, credentials and non-storage paths", () => {
    for (const value of [
      "https://attacker.example/photo.webp",
      "https://sccmu-project.supabase.co:8443/storage/v1/object/public/photo.webp",
      "http://sccmu-project.supabase.co/storage/v1/object/public/photo.webp",
      "https://user:pass@sccmu-project.supabase.co/storage/v1/object/public/photo.webp",
      "https://sccmu-project.supabase.co/rest/v1/profiles",
      "http://127.0.0.1/",
    ]) {
      expect(isApprovedSccmuStorageImageUrl(value, base)).toBe(false);
    }
  });

  it("fails closed when Supabase configuration is missing or malformed", () => {
    expect(isApprovedSccmuStorageImageUrl("https://sccmu-project.supabase.co/storage/v1/object/public/a", undefined)).toBe(false);
    expect(isApprovedSccmuStorageImageUrl("https://sccmu-project.supabase.co/storage/v1/object/public/a", "bad")).toBe(false);
  });
});
