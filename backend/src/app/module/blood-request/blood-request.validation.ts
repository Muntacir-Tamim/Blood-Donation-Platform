import z from "zod";

const bloodGroup = z.enum([
  "A_POSITIVE",
  "A_NEGATIVE",
  "B_POSITIVE",
  "B_NEGATIVE",
  "AB_POSITIVE",
  "AB_NEGATIVE",
  "O_POSITIVE",
  "O_NEGATIVE",
]);

export const CreateBloodRequestZodSchema = z.object({
  patientName: z.string().trim().min(2, "Patient name is required").max(80),
  bloodGroup,
  component: z
    .enum(["WHOLE_BLOOD", "RED_CELLS", "PLASMA", "PLATELETS"])
    .optional(),
  unitsRequired: z.number().int().min(1).max(10),
  urgency: z.enum(["NORMAL", "URGENT", "CRITICAL"]).optional(),
  hospitalId: z.uuid().optional(),
  hospitalName: z.string().trim().min(2).max(120).optional(),
  address: z.string().trim().min(2).max(200).optional(),
  city: z.string().trim().min(2).max(100).optional(),
  latitude: z.number().min(-90).max(90).optional(),
  longitude: z.number().min(-180).max(180).optional(),
  contactNumber: z
    .string()
    .trim()
    .regex(/^\+?[0-9\s-]{6,20}$/, "Contact number is not valid"),
  note: z.string().trim().max(500).optional(),
  neededBy: z
    .string()
    .refine((v) => !Number.isNaN(Date.parse(v)), "neededBy must be a valid date"),
});

export const RejectBloodRequestZodSchema = z.object({
  rejectionReason: z
    .string()
    .trim()
    .min(5, "Rejection reason must be at least 5 characters")
    .max(300),
});

export const CancelBloodRequestZodSchema = z.object({
  reason: z.string().trim().max(300).optional(),
});
