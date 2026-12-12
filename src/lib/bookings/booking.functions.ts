import { createServerFn } from "@tanstack/react-start";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { requireLegacyAdministrator, requirePortalPermission } from "@/lib/security/authorization.server";
import { recordActivity } from "@/lib/audit.server";
import { validateBookingId, validateBookingStatusInput } from "./booking-validation";

export const updatePortalBookingStatus = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: { id: string; status: "contacted" | "confirmed" | "completed" | "rejected"; reason?: string }) =>
    validateBookingStatusInput(input),
  )
  .handler(async ({ data, context }) => {
    await requirePortalPermission(context, "coverage.manage");
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const patch: Record<string, unknown> = {
      status: data.status,
      rejection_reason: data.status === "rejected" ? data.reason : null,
      updated_at: new Date().toISOString(),
    };
    const { data: row, error } = await (supabaseAdmin as any)
      .from("bookings")
      .update(patch)
      .eq("id", data.id)
      .select("id,status")
      .maybeSingle();
    if (error || !row) throw new Error("Could not update booking.");
    await recordActivity(supabaseAdmin as any, context.userId, {
      action: "booking_status_changed",
      entity: "booking",
      entity_id: row.id,
      summary: `Booking marked ${row.status}`,
      meta: { status: row.status },
    });
    return row as { id: string; status: string };
  });

export const deletePortalBooking = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: { id: string }) => ({ id: validateBookingId(input?.id) }))
  .handler(async ({ data, context }) => {
    await requireLegacyAdministrator(context);
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { data: row, error } = await (supabaseAdmin as any)
      .from("bookings")
      .delete()
      .eq("id", data.id)
      .select("id")
      .maybeSingle();
    if (error || !row) throw new Error("Could not delete booking.");
    await recordActivity(supabaseAdmin as any, context.userId, {
      action: "booking_deleted",
      entity: "booking",
      entity_id: row.id,
      summary: "Booking deleted",
    });
    return { ok: true };
  });
