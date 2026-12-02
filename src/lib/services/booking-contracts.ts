export type ServiceBooking = {
  id: string; service: string; startsAt: string; endsAt: string; requestedBy: string;
  status: "requested" | "confirmed" | "cancelled";
  notification?: "pending" | "sent" | "suppressed";
};
export type BookingValidationError = { path: string; message: string };
const ISO_WITH_ZONE = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}(?::\d{2}(?:\.\d{1,3})?)?(?:Z|[+-]\d{2}:\d{2})$/;
function validInstant(value: string): number | null {
  if (typeof value !== "string" || !ISO_WITH_ZONE.test(value)) return null;
  const datePart = value.slice(0, 10);
  const calendarDate = new Date(`${datePart}T00:00:00.000Z`);
  if (!Number.isFinite(calendarDate.getTime()) || calendarDate.toISOString().slice(0, 10) !== datePart) return null;
  const parsed = Date.parse(value);
  return Number.isFinite(parsed) ? parsed : null;
}
export function validateBooking(booking: ServiceBooking): BookingValidationError[] {
  const errors: BookingValidationError[] = [];
  if (!booking.id.trim()) errors.push({ path: "id", message: "id is required" });
  if (!booking.service.trim()) errors.push({ path: "service", message: "service is required" });
  if (!booking.requestedBy.trim()) errors.push({ path: "requestedBy", message: "requestedBy is required" });
  const start = validInstant(booking.startsAt), end = validInstant(booking.endsAt);
  if (start === null || end === null) errors.push({ path: "time", message: "timestamps must be real ISO-8601 instants with an explicit timezone" });
  else if (end <= start) errors.push({ path: "time", message: "endsAt must be after startsAt" });
  if (!["requested", "confirmed", "cancelled"].includes(booking.status)) errors.push({ path: "status", message: "invalid booking status" });
  if (booking.notification && !["pending", "sent", "suppressed"].includes(booking.notification)) errors.push({ path: "notification", message: "invalid notification status" });
  if (booking.status === "confirmed" && booking.notification === "suppressed") errors.push({ path: "notification", message: "confirmed bookings cannot silently suppress notification state" });
  return errors;
}
export function shouldNotifyBooking(booking: ServiceBooking): boolean {
  return booking.status === "confirmed" && booking.notification !== "sent" && booking.notification !== "suppressed";
}
