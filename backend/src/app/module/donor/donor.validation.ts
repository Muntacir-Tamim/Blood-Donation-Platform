import z from "zod";

export const AvailabilityZodSchema = z.object({
  isAvailable: z.boolean({ message: "isAvailable must be true or false" }),
});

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

export const NearbyDonorsQueryZodSchema = z.object({
  bloodGroup,
  component: z
    .enum(["WHOLE_BLOOD", "RED_CELLS", "PLASMA", "PLATELETS"])
    .default("WHOLE_BLOOD"),
  lat: z.coerce.number().min(-90).max(90).optional(),
  lng: z.coerce.number().min(-180).max(180).optional(),
  city: z.string().trim().max(100).optional(),
  radiusKm: z.coerce.number().min(1).max(200).default(10),
  limit: z.coerce.number().int().min(1).max(100).default(30),
});
