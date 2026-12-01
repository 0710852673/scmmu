export type ServiceBooking = {
  id: string;
  service: string;
  startsAt: string;
  endsAt: string;
  requestedBy: string;
  status: "requested" | "confirmed" | "cancelled";
  notification?: "pending" | "sent" | "suppressed";
};

export type BookingValidationError = { path: string; message: string };

export function validateBooking(booking: ServiceBooking): BookingValidationError[] {
  const errors: BookingValidationError[] = [];
  if (!booking.service.trim()) errors.push({ path: "service", message: "service is required" });
  if (!booking.requestedBy.trim()) errors.push({ path: "requestedBy", message: "requestedBy is required" });
  const start = Date.parse(booking.startsAt);
  const end = Date.parse(booking.endsAt);
  if (!Number.isFinite(start) || !Number.isFinite(end)) errors.push({ path: "time", message: "timestamps must be ISO-compatible" });
  else if (end <= start) errors.push({ path: "time", message: "endsAt must be after startsAt" });
  if (booking.status === "confirmed" && booking.notification === "suppressed") errors.push({ path: "notification", message: "confirmed bookings cannot silently suppress notification state" });
  return errors;
}

export function shouldNotifyBooking(booking: ServiceBooking): boolean {
  return booking.status === "confirmed" && booking.notification !== "sent" && booking.notification !== "suppressed";
}
