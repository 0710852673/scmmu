import { createServerFn } from "@tanstack/react-start";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { requireLegacyAdministrator, requirePortalPermission } from "@/lib/security/authorization.server";
import { recordActivity } from "@/lib/audit.server";

const BOOKING_STATUSES = ["contacted", "confirmed", "completed", "rejected"] as const;
type BookingStatus = (typeof BOOKING_STATUSES)[number];

function validateBookingId(id: unknown): string {
  if (typeof id !== "string" || !/^[0-9a-f-]{36}$/i.test(id)) {
    throw new Error("Invalid booking ID");
  }
  return id;
}

export const updatePortalBookingStatus = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: { id: string; status: BookingStatus; reason?: string }) => {
    const id = validateBookingId(input?.id);
    if (!BOOKING_STATUSES.includes(input.status)) throw new Error("Invalid booking status");
    const reason = input.reason?.trim();
    if (input.status === "rejected" && !reason) throw new Error("A rejection reason is required");
    if (reason && reason.length > 500) throw new Error("Rejection reason is too long");
    return { id, status: input.status, reason };
  })
  .handler(async ({ data, context }) => {
    await requirePortalPermission(context, "coverage.manage");
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const patch: Record<string, unknown> = {
      status: data.status,
      updated_at: new Date().toISOString(),
    };
    if (data.status === "rejected") patch.rejection_reason = data.reason;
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
