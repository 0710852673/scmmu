import { createServerFn } from "@tanstack/react-start";
import { generateText } from "ai";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { requirePortalPermission } from "@/lib/security/authorization.server";
import { createLovableAiGatewayProvider } from "./ai-gateway.server";
import { isApprovedSccmuStorageImageUrl } from "./ai/approved-image-url";

const CaptionInput = z.object({
  image_url: z.string().url(),
  context: z.string().max(500).optional().default(""),
});

export const draftGalleryCaption = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d: unknown) => CaptionInput.parse(d))
  .handler(async ({ data, context }) => {
    await requirePortalPermission(context, "assistant.use");
    if (!isApprovedSccmuStorageImageUrl(data.image_url, process.env.SUPABASE_URL)) {
      throw new Error("Choose an image stored in the approved SCCMU media library.");
    }
    const key = process.env.LOVABLE_API_KEY;
    if (!key) return { ok: false, error: "AI not configured" as const };
    const gateway = createLovableAiGatewayProvider(key);
    try {
      const { text } = await generateText({
        model: gateway("google/gemini-2.5-flash"),
        messages: [
          {
            role: "system",
            content:
              "You write concise, warm social captions for a Sri Lankan high-school media unit (SCC Media Unit at Sivali Central College). Return 3 caption options separated by '---', each under 140 chars, followed by a final line starting 'TAGS:' with 5 relevant hashtags. Mix English + a light Sinhala touch when natural.",
          },
          {
            role: "user",
            content: [
              { type: "text", text: `Context: ${data.context || "school event photo/video"}` },
              { type: "image", image: new URL(data.image_url) },
            ],
          },
        ],
      });
      return { ok: true as const, text };
    } catch (e: any) {
      return { ok: false as const, error: e?.message || "AI request failed" };
    }
  });
