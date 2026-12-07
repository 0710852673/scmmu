export type AiProviderConfig = {
  provider: "lovable" | "openai-compatible";
  model: string;
  endpoint?: string;
  apiKeyConfigured: boolean;
};

export type AiProviderResult =
  | { ok: true; text: string; provider: string; model: string }
  | { ok: false; code: "missing_config" | "timeout" | "provider_error" | "invalid_response"; message: string };

export type AiProvider = {
  complete(input: { system: string; user: string; maxOutputTokens: number; timeoutMs: number }): Promise<AiProviderResult>;
};

export function validateAiProviderConfig(config: AiProviderConfig | null | undefined): AiProviderResult | null {
  if (!config) return { ok: false, code: "missing_config", message: "AI provider is not configured." };
  if (!config.model.trim()) return { ok: false, code: "missing_config", message: "AI model is not configured." };
  if (!config.apiKeyConfigured && config.provider !== "lovable") {
    return { ok: false, code: "missing_config", message: "AI provider credentials are not configured." };
  }
  return null;
}

export async function runAiProvider(
  provider: AiProvider,
  config: AiProviderConfig,
  input: { system: string; user: string; maxOutputTokens?: number; timeoutMs?: number },
): Promise<AiProviderResult> {
  const invalid = validateAiProviderConfig(config);
  if (invalid) return invalid;
  try {
    const result = await provider.complete({
      system: input.system.slice(0, 12000),
      user: input.user.slice(0, 20000),
      maxOutputTokens: Math.min(Math.max(input.maxOutputTokens ?? 700, 100), 1200),
      timeoutMs: Math.min(Math.max(input.timeoutMs ?? 12000, 1000), 20000),
    });
    if (!result.ok) return result;
    const text = result.text.trim();
    if (!text) return { ok: false, code: "invalid_response", message: "The AI provider returned an empty response." };
    return { ok: true, text: text.slice(0, 12000), provider: result.provider, model: result.model };
  } catch {
    return { ok: false, code: "provider_error", message: "The AI provider request failed." };
  }
}
