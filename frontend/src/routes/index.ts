import type { SidebarItems, UserRole } from "@/types";
import { ADMIN_ROUTES, adminMenu } from "./admin.routes";
import { DONOR_ROUTES, donorMenu } from "./donor.routes";
import { HOSPITAL_ROUTES, hospitalMenu } from "./hospital.routes";
import { PATIENT_ROUTES, patientMenu } from "./patient.routes";
import { VOLUNTEER_ROUTES, volunteerMenu } from "./volunteer.routes";

export * from "./admin.routes";
export * from "./donor.routes";
export * from "./hospital.routes";
export * from "./patient.routes";
export * from "./volunteer.routes";

const MENU_BY_ROLE: Record<UserRole, SidebarItems> = {
  ADMIN: adminMenu,
  DONOR: donorMenu,
  PATIENT: patientMenu,
  HOSPITAL: hospitalMenu,
  VOLUNTEER: volunteerMenu,
};

const PROFILE_PATH_BY_ROLE: Record<UserRole, string> = {
  ADMIN: ADMIN_ROUTES.profile,
  DONOR: DONOR_ROUTES.profile,
  PATIENT: PATIENT_ROUTES.profile,
  HOSPITAL: HOSPITAL_ROUTES.profile,
  VOLUNTEER: VOLUNTEER_ROUTES.profile,
};

export function getMenuByRole(role: UserRole): SidebarItems {
  return MENU_BY_ROLE[role] ?? [];
}

export function getProfilePath(role: UserRole): string {
  return PROFILE_PATH_BY_ROLE[role];
}

/** Base path of the blood request pages for a role (null for donors). */
export function getBloodRequestBase(role: UserRole): string | null {
  switch (role) {
    case "ADMIN":
      return ADMIN_ROUTES.bloodRequests;
    case "VOLUNTEER":
      return VOLUNTEER_ROUTES.bloodRequests;
    case "HOSPITAL":
      return HOSPITAL_ROUTES.bloodRequests;
    case "PATIENT":
      return PATIENT_ROUTES.bloodRequests;
    default:
      return null;
  }
}
