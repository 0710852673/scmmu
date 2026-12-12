export const BOOKING_STATUSES = ["contacted", "confirmed", "completed", "rejected"] as const;
export type BookingStatus = (typeof BOOKING_STATUSES)[number];

export type BookingStatusInput = { id: string; status: BookingStatus; reason?: string };

export function validateBookingId(id: unknown): string {
  if (
    typeof id !== "string" ||
    !/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(id)
  ) {
    throw new Error("Invalid booking ID");
  }
  return id;
}

export function validateBookingStatusInput(input: unknown): BookingStatusInput {
  if (!input || typeof input !== "object") throw new Error("Invalid booking update");
  const value = input as Record<string, unknown>;
  const id = validateBookingId(value.id);
  if (typeof value.status !== "string" || !BOOKING_STATUSES.includes(value.status as BookingStatus)) {
    throw new Error("Invalid booking status");
  }
  if (value.reason !== undefined && typeof value.reason !== "string") {
    throw new Error("Invalid rejection reason");
  }
  const reason = typeof value.reason === "string" ? value.reason.trim() : undefined;
  if (value.status === "rejected" && !reason) throw new Error("A rejection reason is required");
  if (reason && reason.length > 500) throw new Error("Rejection reason is too long");
  return { id, status: value.status as BookingStatus, reason };
}
