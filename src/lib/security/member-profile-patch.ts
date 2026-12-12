import { z } from "zod";

/** Only the member editor's declared fields may reach privileged updates. */
export const memberProfilePatchSchema = z.object({
  full_name: z.string().max(200).nullable().optional(),
  email: z.string().max(254).refine((value) => !value.trim() || /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value), "Invalid email").nullable().optional(),
  photo_url: z.string().max(2048).nullable().optional(),
  grade: z.string().max(100).nullable().optional(),
  class: z.string().max(100).nullable().optional(),
  whatsapp: z.string().max(100).nullable().optional(),
  primary_division: z.enum(["photography", "editing", "videography", "streaming", "technical", "announcing", "social_media"]).or(z.literal("")).nullable().optional(),
  bio: z.string().max(10000).nullable().optional(),
  join_date: z.string().regex(/^(\d{4}-\d{2}-\d{2})?$/).nullable().optional(),
  past_works: z.string().max(10000).nullable().optional(),
}).strict();