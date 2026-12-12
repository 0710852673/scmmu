import { z } from "zod";
import { BOOKING_STATUSES } from "../bookings/booking-validation";
import { INCIDENT_SEVERITIES, INCIDENT_STATUSES } from "../incident/contracts";

/** Narrow allowlist for actions that the Nova Operator may request. */
export const NovaOperatorActionSchema = z.discriminatedUnion("type", [
  z.object({
    type: z.literal("booking_status"),
    id: z.string().uuid(),
    status: z.enum(BOOKING_STATUSES),
    reason: z.string().max(500).optional(),
    confirmed: z.literal(true),
  }),
  z.object({
    type: z.literal("incident_create"),
    title: z.string().trim().min(3).max(160),
    description: z.string().max(1000).default(""),
    severity: z.enum(INCIDENT_SEVERITIES),
    confirmed: z.literal(true),
  }),
  z.object({
    type: z.literal("contribution_review"),
    id: z.string().uuid(),
    status: z.enum(["approved", "rejected", "pending"]),
    review_note: z.string().max(500).optional(),
    confirmed: z.literal(true),
  }),
  z.object({
    type: z.literal("incident_status"),
    id: z.string().uuid(),
    status: z.enum(INCIDENT_STATUSES),
    confirmed: z.literal(true),
  }),
]);

export type NovaOperatorAction = z.infer<typeof NovaOperatorActionSchema>;
