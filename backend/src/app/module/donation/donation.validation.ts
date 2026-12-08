import z from "zod";

export const ConfirmDonationZodSchema = z.object({
  matchId: z.uuid("matchId must be a valid id"),
  notes: z.string().trim().max(300).optional(),
});

export const NoShowZodSchema = z.object({
  reason: z.string().trim().max(300).optional(),
});
