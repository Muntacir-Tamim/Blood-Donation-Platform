import type { UserRole } from "@/types";

export const ROLES = {
  DONOR: "DONOR",
  PATIENT: "PATIENT",
  HOSPITAL: "HOSPITAL",
  VOLUNTEER: "VOLUNTEER",
  ADMIN: "ADMIN",
} as const satisfies Record<UserRole, UserRole>;

/** Roles a visitor can pick while registering. */
export const REGISTRATION_ROLES = [
  { value: "DONOR", label: "Donor", description: "Donate blood and save lives" },
  { value: "PATIENT", label: "Patient / Family", description: "Request blood for a patient" },
  { value: "HOSPITAL", label: "Hospital", description: "Verified emergency requests (needs approval)" },
  { value: "VOLUNTEER", label: "Volunteer", description: "Verify requests & coordinate" },
] as const;
