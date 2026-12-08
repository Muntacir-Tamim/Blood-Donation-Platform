import z from "zod";

const BLOOD_GROUPS = [
  "A_POSITIVE",
  "A_NEGATIVE",
  "B_POSITIVE",
  "B_NEGATIVE",
  "AB_POSITIVE",
  "AB_NEGATIVE",
  "O_POSITIVE",
  "O_NEGATIVE",
] as const;

const RegistrationProfileSchema = z.object({
  contactNumber: z
    .string()
    .trim()
    .regex(/^\+?[0-9\s-]{6,20}$/, "Contact number is not valid")
    .optional(),
  gender: z.enum(["MALE", "FEMALE", "OTHER"]).optional(),
  bloodGroup: z.enum(BLOOD_GROUPS).optional(),
  dateOfBirth: z.string().optional(),
  weightKg: z.number().min(20).max(300).optional(),
  address: z.string().trim().max(200).optional(),
  city: z.string().trim().max(100).optional(),
  area: z.string().trim().max(100).optional(),
  latitude: z.number().min(-90).max(90).optional(),
  longitude: z.number().min(-180).max(180).optional(),
  lastDonationDate: z.string().optional(),
  hospitalName: z.string().trim().max(120).optional(),
  registrationNumber: z.string().trim().max(60).optional(),
});

const RegistrationZodSchema = z
  .object({
    name: z
      .string("Not A String!!!!!")
      .min(3, "Name must atleast 3 characters long!!!")
      .max(50, "Name must be at most 50 characters long!!!"),
    email: z.email("Not email!!"),
    password: z
      .string()
      .min(8, "Password Must Minimum 8 Characters Long.")
      .regex(/[a-z]/, "Password must contain atleast 1 Lowercase Letter")
      .regex(/[A-Z]/, "Password must contain atleast 1 Uppercase Letter")
      .regex(/[0-9]/, "Password must contain atleast 1 Number")
      .regex(
        /[^A-Za-z0-9]/,
        "Password must contain atleast 1 Special Character",
      ),
    role: z.enum(["DONOR", "PATIENT", "HOSPITAL", "VOLUNTEER"], {
      message: "Role must be DONOR, PATIENT, HOSPITAL or VOLUNTEER",
    }),
    profile: RegistrationProfileSchema.optional(),
  })
  .superRefine((data, ctx) => {
    const p = data.profile;
    if (data.role === "DONOR") {
      if (!p?.bloodGroup)
        ctx.addIssue({
          code: "custom",
          path: ["profile", "bloodGroup"],
          message: "Blood group is required for donors",
        });
      if (!p?.dateOfBirth || Number.isNaN(Date.parse(p.dateOfBirth)))
        ctx.addIssue({
          code: "custom",
          path: ["profile", "dateOfBirth"],
          message: "A valid date of birth is required for donors",
        });
      if (!p?.weightKg)
        ctx.addIssue({
          code: "custom",
          path: ["profile", "weightKg"],
          message: "Weight is required for donors",
        });
      if (!p?.city)
        ctx.addIssue({
          code: "custom",
          path: ["profile", "city"],
          message: "City is required for donors",
        });
    }
    if (data.role === "HOSPITAL") {
      if (!p?.registrationNumber)
        ctx.addIssue({
          code: "custom",
          path: ["profile", "registrationNumber"],
          message: "Registration number is required for hospitals",
        });
      if (!p?.city || !p?.address)
        ctx.addIssue({
          code: "custom",
          path: ["profile", "address"],
          message: "Address and city are required for hospitals",
        });
    }
  });

const EmailVerifyZodSchema = z.object({
  email: z.email("Not email!!"),
  otp: z.string().length(6),
});

const LoginZodSchema = z.object({
  email: z.email(),
  password: z
    .string()
    .min(8, "Password Must Minimum 8 Characters Long.")
    .regex(/[a-z]/, "Password must contain atleast 1 Lowercase Letter")
    .regex(/[A-Z]/, "Password must contain atleast 1 Uppercase Letter")

    .regex(/[0-9]/, "Password must contain atleast 1 Number")
    .regex(/[^A-Za-z0-9]/, "Password must contain atleast 1 Special Character"),
});

const ForgotPasswordZodSchema = z.object({
  email: z.email(),
});

const ResetPasswordZodSchema = z.object({
  email: z.email(),
  newPassword: z
    .string()
    .min(8, "Password Must Minimum 8 Characters Long.")
    .regex(/[a-z]/, "Password must contain atleast 1 Lowercase Letter")
    .regex(/[A-Z]/, "Password must contain atleast 1 Uppercase Letter")

    .regex(/[0-9]/, "Password must contain atleast 1 Number")
    .regex(/[^A-Za-z0-9]/, "Password must contain atleast 1 Special Character"),
  otp: z.string().length(6),
});

const GoogleLoginZodSchema = z.object({
  idToken: z.string("idToken is required").min(1, "idToken is required"),
  role: z.enum(["DONOR", "PATIENT", "VOLUNTEER"]).optional(),
});

export const UserValidation = {
  GoogleLoginZodSchema,
  RegistrationZodSchema,
  EmailVerifyZodSchema,
  LoginZodSchema,
  ForgotPasswordZodSchema,
  ResetPasswordZodSchema,
};
