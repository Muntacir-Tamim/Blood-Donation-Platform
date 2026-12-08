import type { UserRole } from "@/types";

const DASHBOARD_PATH: Record<UserRole, string> = {
  DONOR: "/donor",
  PATIENT: "/patient",
  HOSPITAL: "/hospital",
  VOLUNTEER: "/volunteer",
  ADMIN: "/admin",
};

export function getDashboardPath(role: UserRole): string {
  return DASHBOARD_PATH[role] ?? "/";
}
