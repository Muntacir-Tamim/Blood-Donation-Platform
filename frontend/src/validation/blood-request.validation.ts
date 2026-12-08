import z from "zod";

const phone = z
  .string()
  .trim()
  .regex(/^\+?[0-9\s-]{6,20}$/, "Please enter a valid contact number");

export const bloodRequestSchema = z.object({
  patientName: z.string().trim().min(2, "Patient name is required").max(80),
  bloodGroup: z.string().min(1, "Select a blood group"),
  component: z.string().min(1),
  unitsRequired: z
    .string()
    .regex(/^\d+$/, "Enter a whole number")
    .refine((v) => Number(v) >= 1 && Number(v) <= 10, "Between 1 and 10 units"),
  urgency: z.string().min(1),
  hospitalId: z.string(),
  hospitalName: z.string().trim().max(120),
  address: z.string().trim().max(200),
  city: z.string().trim().max(100),
  contactNumber: phone,
  note: z.string().trim().max(500),
  neededBy: z
    .string()
    .min(1, "Select when blood is needed")
    .refine((v) => new Date(v).getTime() > Date.now(), "Must be in the future"),
});

export type BloodRequestFormValues = z.infer<typeof bloodRequestSchema>;

export const rejectReasonSchema = z.object({
  reason: z.string().trim().min(5, "Please give a reason (min 5 characters)").max(300),
});
