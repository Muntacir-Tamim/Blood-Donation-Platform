import z from "zod";

const name = z
  .string()
  .trim()
  .min(3, "Name must be at least 3 characters")
  .max(50, "Name must be at most 50 characters");

const contactNumber = z
  .string()
  .trim()
  .refine((value) => value === "" || /^\+?[0-9\s-]{6,20}$/.test(value), {
    message: "Contact number is not valid",
  });

const gender = z.enum(["", "MALE", "FEMALE", "OTHER"]);

export const myProfileSchema = z.object({
  name,
  contactNumber,
  gender,
  address: z.string().trim().max(200, "Address must be at most 200 characters"),
  city: z.string().trim().max(100, "City must be at most 100 characters"),
  area: z.string().trim().max(100),
  bloodGroup: z.string(),
  dateOfBirth: z.string(),
  weightKg: z
    .string()
    .trim()
    .refine((v) => v === "" || (Number(v) >= 20 && Number(v) <= 300), {
      message: "Weight must be between 20 and 300 kg",
    }),
  latitude: z
    .string()
    .trim()
    .refine((v) => v === "" || (Number(v) >= -90 && Number(v) <= 90), {
      message: "Latitude must be between -90 and 90",
    }),
  longitude: z
    .string()
    .trim()
    .refine((v) => v === "" || (Number(v) >= -180 && Number(v) <= 180), {
      message: "Longitude must be between -180 and 180",
    }),
  registrationNumber: z.string().trim().max(60),
  bio: z.string().trim().max(500, "Bio must be at most 500 characters"),
  department: z
    .string()
    .trim()
    .max(100, "Department must be at most 100 characters"),
});

export type MyProfileFormValues = z.infer<typeof myProfileSchema>;

export const PROFILE_IMAGE_MAX_MB = 5;
export const PROFILE_IMAGE_ACCEPT = "image/jpeg,image/png,image/webp";
