import z from "zod";

export const ReviewHospitalZodSchema = z
  .object({
    status: z.enum(["APPROVED", "REJECTED"], {
      message: "Status must be APPROVED or REJECTED",
    }),
    rejectionReason: z.string().trim().max(300).optional(),
  })
  .refine((d) => d.status !== "REJECTED" || !!d.rejectionReason, {
    message: "Rejection reason is required when rejecting a hospital",
    path: ["rejectionReason"],
  });
