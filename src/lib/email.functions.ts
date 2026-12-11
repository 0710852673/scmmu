import { createServerFn } from "@tanstack/react-start";

function requireUuid(value: unknown, label: string): string {
  if (typeof value !== "string" || !/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(value)) {
    throw new Error(`Invalid ${label}.`);
  }
  return value;
}

/**
 * Public booking submissions may create in-portal notifications, but must never
 * send email. The requester's email is unverified public input and must not be
 * used as an outbound recipient. This prevents the site being abused as a mail
 * relay for spam or phishing.
 */
export const notifyBookingSubmitted = createServerFn({ method: "POST" })
  .inputValidator((d: { bookingId: string }) => ({ bookingId: requireUuid(d?.bookingId, "booking ID") }))
  .handler(async ({ data }) => {
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { getCaller, isFresh } = await import("@/lib/caller.server");
    const caller = await getCaller();
    const { data: booking, error: bookingError } = await supabaseAdmin
      .from("bookings").select("*").eq("id", data.bookingId).maybeSingle();
    if (bookingError || !booking) return { ok: false as const, reason: "not_found" as const };
    if (!caller.staff && !(isFresh(booking.created_at) && booking.status === "new")) {
      return { ok: false as const, reason: "forbidden" as const };
    }

    const { data: serviceRows } = await supabaseAdmin
      .from("services").select("key,division").eq("active", true);
    const serviceMap = new Map((serviceRows ?? []).map((row: any) => [
      String(row.key).toLowerCase(),
      row.division as string,
    ]));
    const divisions = Array.from(new Set(
      ((booking.services ?? []) as string[])
        .map((service) => serviceMap.get(service.toLowerCase()))
        .filter(Boolean) as string[],
    ));
    const alreadyAssigned = ((booking.assigned_divisions ?? []) as string[]).length > 0;
    let headIds: string[] = [];

    if (divisions.length) {
      const { data: heads } = await supabaseAdmin
        .from("user_roles").select("user_id,division")
        .eq("role", "section_head").in("division", divisions as never[]);
      headIds = Array.from(new Set((heads ?? []).map((head: any) => head.user_id)));

      if (!alreadyAssigned) {
        await supabaseAdmin.from("bookings")
          .update({ assigned_divisions: divisions as never }).eq("id", booking.id);

        const { data: existingAssignments } = await supabaseAdmin
          .from("coverage_assignments").select("user_id").eq("booking_id", booking.id);
        const assignedUserIds = new Set((existingAssignments ?? []).map((row: any) => row.user_id));
        const assignments = (heads ?? [])
          .filter((head: any) => !assignedUserIds.has(head.user_id))
          .map((head: any) => ({
            booking_id: booking.id,
            user_id: head.user_id,
            division: head.division,
            service: "Division lead",
            note: "Auto-assigned from requested services",
            status: "assigned",
          }));
        if (assignments.length) {
          await supabaseAdmin.from("coverage_assignments").insert(assignments as never);
        }
        await supabaseAdmin.from("booking_status_history").insert({
          booking_id: booking.id,
          from_status: booking.status,
          to_status: booking.status,
          note: `Smart assignment: ${divisions.join(", ")} (${assignments.length} head${assignments.length === 1 ? "" : "s"})`,
        } as never);
      }
    }

    // Portal notifications only. Never send mail to booking.email or any
    // other address derived from an unauthenticated public form submission.
    const { data: oversight } = await supabaseAdmin
      .from("user_roles").select("user_id").in("role", ["tic", "administrator"]);
    const portalIds = new Set<string>([
      ...headIds,
      ...(oversight ?? []).map((row: any) => row.user_id),
    ]);
    if (portalIds.size && !alreadyAssigned) {
      const { error: notificationError } = await supabaseAdmin.from("notifications").insert(
        [...portalIds].map((userId) => ({
          user_id: userId,
          title: `New booking: ${String(booking.event_name ?? "Event").slice(0, 120)}`,
          body: headIds.includes(userId)
            ? "Your division has been assigned to this coverage request."
            : `Divisions involved: ${divisions.join(", ") || "none matched"}`,
          kind: "booking",
          link: "/portal/admin/coverage",
          priority: headIds.includes(userId) ? "high" : "normal",
        })) as never,
      );
      if (notificationError) throw new Error("Could not create booking portal notifications.");
    }

    return { ok: true as const, delivery: "portal_only" as const };
  });

/**
 * Booking email addresses are supplied by the public and are not verified.
 * Status updates therefore remain in the portal; staff can contact requesters
 * manually after reviewing the booking.
 */
export const notifyBookingStatus = createServerFn({ method: "POST" })
  .inputValidator((d: { bookingId: string; status: string }) => ({
    bookingId: requireUuid(d?.bookingId, "booking ID"),
    status: typeof d?.status === "string" ? d.status.slice(0, 32) : "",
  }))
  .handler(async ({ data }) => {
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { getCaller } = await import("@/lib/caller.server");
    if (!(await getCaller()).staff) return { ok: false as const, error: "forbidden" };
    const { data: booking, error } = await supabaseAdmin
      .from("bookings").select("id,status").eq("id", data.bookingId).maybeSingle();
    if (error || !booking) return { ok: false as const, error: "booking_not_found" };
    if (booking.status !== data.status) return { ok: false as const, error: "booking_status_mismatch" };
    return { ok: true as const, delivery: "portal_only" as const };
  });

/**
 * Contact form data is untrusted public input. Save it to the database and let
 * administrators review it in the portal; do not send confirmation/forwarder
 * emails to a caller-controlled address or trigger outbound mail from this
 * unauthenticated endpoint.
 */
export const notifyContactMessage = createServerFn({ method: "POST" })
  .inputValidator((d: { messageId: string }) => ({
    messageId: requireUuid(d?.messageId, "message ID"),
  }))
  .handler(async ({ data }) => {
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { data: message, error } = await supabaseAdmin
      .from("contact_messages").select("id,created_at").eq("id", data.messageId).maybeSingle();
    if (error || !message) return { ok: false as const, reason: "not_found" as const };
    const { getCaller, isFresh } = await import("@/lib/caller.server");
    const caller = await getCaller();
    if (!caller.staff && !isFresh(message.created_at)) {
      return { ok: false as const, reason: "forbidden" as const };
    }
    return { ok: true as const, delivery: "portal_only" as const };
  });
