import type { UserRole } from "@/types";

export interface DemoAccount {
  role: UserRole;
  label: string;
  description: string;
  email: string;
  password: string;
}

/**
 * Demo credentials for one-click login. These users must exist in the backend
 * (seed them there). Override per environment via NEXT_PUBLIC_DEMO_* variables.
 */
const demo = (key: string, fallback: string) =>
  process.env[`NEXT_PUBLIC_DEMO_${key}`] ?? fallback;

export const DEMO_ACCOUNTS: DemoAccount[] = [
  {
    role: "ADMIN",
    label: "Admin",
    description: "Moderate requests, hospitals & users",
    email: demo("ADMIN_EMAIL", "testeradmin@example.com"),
    password: demo("ADMIN_PASSWORD", "ChangeMe@123"),
  },
  {
    role: "DONOR",
    label: "Donor",
    description: "Receive invitations & donate",
    email: demo("DONOR_EMAIL", "demodonor@example.com"),
    password: demo("DONOR_PASSWORD", "ChangeMe@123"),
  },
  {
    role: "PATIENT",
    label: "Patient",
    description: "Request blood for a patient",
    email: demo("PATIENT_EMAIL", "demopatient@example.com"),
    password: demo("PATIENT_PASSWORD", "ChangeMe@123"),
  },
  {
    role: "HOSPITAL",
    label: "Hospital",
    description: "Auto-verified emergency requests",
    email: demo("HOSPITAL_EMAIL", "demohospital@example.com"),
    password: demo("HOSPITAL_PASSWORD", "ChangeMe@123"),
  },
  {
    role: "VOLUNTEER",
    label: "Volunteer",
    description: "Verify requests & confirm donations",
    email: demo("VOLUNTEER_EMAIL", "demovolunteer@example.com"),
    password: demo("VOLUNTEER_PASSWORD", "ChangeMe@123"),
  },
];
