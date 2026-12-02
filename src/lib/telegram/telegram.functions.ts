import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import {
  requireLegacyAdministrator,
  requirePortalPermission,
} from "@/lib/security/authorization.server";
import { recordActivity } from "@/lib/audit.server";

const DraftInput = z.object({
  message: z.string().trim().min(1).max(4096),
});
const ReviewInput = z.object({
  id: z.string().uuid(),
  decision: z.enum(["approve", "reject"]),
  note: z.string().trim().max(500).optional(),
});

export const createTelegramMessageDraft = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: unknown) => DraftInput.parse(input))
  .handler(async ({ data, context }) => {
    await requirePortalPermission(context, "assistant.use");
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { data: row, error } = await (supabaseAdmin as any)
      .from("telegram_message_drafts")
      .insert({ message: data.message, created_by: context.userId, status: "pending" })
      .select("id,status,created_at").single();
    if (error || !row) throw new Error("Could not save Telegram draft.");
    await recordActivity(supabaseAdmin, context.userId, {
      action: "telegram.draft_created",
      entity: "telegram_message_draft",
      entity_id: row.id,
      summary: "Created a Telegram message draft for review",
      meta: { message_length: data.message.length },
    });
    return { ok: true as const, id: row.id, status: row.status };
  });

export const listTelegramMessageDrafts = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    await requireLegacyAdministrator(context);
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { data, error } = await (supabaseAdmin as any)
      .from("telegram_message_drafts")
      .select("id,message,status,created_by,reviewed_by,review_note,created_at,reviewed_at,sent_at,delivery_error")
      .order("created_at", { ascending: false }).limit(100);
    if (error) throw new Error("Could not load Telegram drafts.");
    return data ?? [];
  });

export const reviewTelegramMessageDraft = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: unknown) => ReviewInput.parse(input))
  .handler(async ({ data, context }) => {
    await requireLegacyAdministrator(context);
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const admin = supabaseAdmin as any;
    const reviewedAt = new Date().toISOString();

    if (data.decision === "reject") {
      const { data: rejected, error } = await admin.from("telegram_message_drafts")
        .update({
          status: "rejected", reviewed_by: context.userId,
          reviewed_at: reviewedAt, review_note: data.note || null,
        })
        .eq("id", data.id).eq("status", "pending")
        .select("id").maybeSingle();
      if (error || !rejected) throw new Error("Draft is no longer pending review.");
      await recordActivity(admin, context.userId, {
        action: "telegram.draft_rejected",
        entity: "telegram_message_draft",
        entity_id: data.id,
        summary: "Rejected a Telegram message draft",
      });
      return { ok: true as const, status: "rejected" as const };
    }

    const token = process.env.TELEGRAM_BOT_TOKEN;
    const chatId = process.env.TELEGRAM_CHAT_ID;
    if (!token || !chatId) {
      return { ok: false as const, error: "Telegram is not configured. No message was sent." };
    }

    // Compare-and-set prevents two reviewers from sending the same pending draft.
    const { data: claimed, error: claimError } = await admin.from("telegram_message_drafts")
      .update({
        status: "sending", reviewed_by: context.userId,
        reviewed_at: reviewedAt, review_note: data.note || null,
        delivery_started_at: reviewedAt, delivery_error: null,
      })
      .eq("id", data.id).eq("status", "pending")
      .select("id,message").maybeSingle();
    if (claimError || !claimed) throw new Error("Draft is no longer pending review.");

    try {
      const response = await fetch(`https://api.telegram.org/bot${token}/sendMessage`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          chat_id: chatId,
          text: claimed.message,
          disable_web_page_preview: true,
        }),
      });
      const result = await response.json().catch(() => null) as {
        ok?: boolean; result?: { message_id?: number };
      } | null;
      if (!response.ok || !result?.ok) {
        await admin.from("telegram_message_drafts")
          .update({ status: "failed", delivery_error: "Telegram API rejected the message" })
          .eq("id", data.id).eq("status", "sending");
        await recordActivity(admin, context.userId, {
          action: "telegram.delivery_failed",
          entity: "telegram_message_draft",
          entity_id: data.id,
          summary: "Telegram rejected an approved message",
        });
        return { ok: false as const, error: "Telegram delivery failed." };
      }

      const { error: finishError } = await admin.from("telegram_message_drafts")
        .update({
          status: "sent", sent_at: new Date().toISOString(),
          telegram_message_id: result.result?.message_id ?? null,
        })
        .eq("id", data.id).eq("status", "sending");
      if (finishError) {
        // Do not retry automatically: Telegram may already have accepted the message.
        return { ok: false as const, error: "Message may have been sent; status needs manual reconciliation." };
      }
      await recordActivity(admin, context.userId, {
        action: "telegram.message_sent",
        entity: "telegram_message_draft",
        entity_id: data.id,
        summary: "Sent an explicitly approved Telegram message",
      });
      return { ok: true as const, status: "sent" as const };
    } catch {
      await admin.from("telegram_message_drafts")
        .update({ status: "failed", delivery_error: "Telegram delivery request failed" })
        .eq("id", data.id).eq("status", "sending");
      return { ok: false as const, error: "Telegram delivery failed." };
    }
  });
