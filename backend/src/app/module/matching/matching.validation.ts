import z from "zod";

export const RespondMatchZodSchema = z.object({
  action: z.enum(["ACCEPT", "DECLINE"], {
    message: "Action must be ACCEPT or DECLINE",
  }),
  reason: z.string().trim().max(300).optional(),
});
