import { describe, expect, it, vi } from "vitest";
import { runAiProvider, validateAiProviderConfig } from "../provider-gateway";
import { buildBriefingPrompt, canUseBriefing, sanitizeBriefingText } from "../coordination-briefing";

describe("AI gateway safety", () => {
  it("fails closed when provider config is missing", async () => {
    const provider = { complete: vi.fn() };
    const result = await runAiProvider(provider, null as never, { system: "x", user: "y" });
    expect(result).toMatchObject({ ok: false, code: "missing_config" });
    expect(provider.complete).not.toHaveBeenCalled();
  });

  it("bounds prompts and output settings", async () => {
    const provider = { complete: vi.fn().mockResolvedValue({ ok: true, text: "ok", provider: "lovable", model: "x" }) };
    await runAiProvider(provider, { provider: "lovable", model: "x", apiKeyConfigured: false }, {
      system: "x".repeat(20000), user: "y".repeat(30000), maxOutputTokens: 99999, timeoutMs: 99999,
    });
    expect(provider.complete).toHaveBeenCalledWith(expect.objectContaining({
      maxOutputTokens: 1200,
      timeoutMs: 20000,
    }));
  });

  it("redacts sensitive briefing content and limits access", () => {
    const prompt = buildBriefingPrompt({
      role: "administrator",
      nowIso: "2026-12-07T00:00:00Z",
      sources: [{ topic: "open_incidents", label: "ignored", generatedAt: "2026-12-07T00:00:00Z", itemCount: 1, summary: "email=test@example.com token=abc" }],
    });
    expect(prompt.user).toContain("[redacted]");
    expect(prompt.user).not.toContain("test@example.com");
    expect(prompt.user).not.toContain("token=abc");
    expect(canUseBriefing("member")).toBe(false);
    expect(canUseBriefing("administrator")).toBe(true);
  });

  it("redacts contact numbers and bearer credentials from untrusted source text", () => {
    const safe = sanitizeBriefingText("Call +94 77 123 4567. Authorization: Bearer abc123secret");
    expect(safe).not.toContain("+94 77 123 4567");
    expect(safe).not.toContain("abc123secret");
    expect(safe.match(/\[redacted\]/g)).toHaveLength(2);
  });

  it("rejects incomplete config", () => {
    expect(validateAiProviderConfig({ provider: "openai-compatible", model: "", apiKeyConfigured: true })).toMatchObject({ ok: false });
  });
});
