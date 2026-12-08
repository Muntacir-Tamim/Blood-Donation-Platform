import {
  BellIcon,
  DropletIcon,
  HandHeartIcon,
  HeartPulseIcon,
  HospitalIcon,
  type LucideIcon,
} from "lucide-react";
import type { Notification, NotificationType, UserRole } from "@/types";
import { humanizeEnum } from "@/utils";
import { ADMIN_ROUTES } from "../routes/admin.routes";
import { DONOR_ROUTES } from "../routes/donor.routes";
import { HOSPITAL_ROUTES } from "../routes/hospital.routes";
import { PATIENT_ROUTES } from "../routes/patient.routes";
import { VOLUNTEER_ROUTES } from "../routes/volunteer.routes";

export function getNotificationIcon(type: NotificationType): LucideIcon {
  if (type === "DONOR_MATCH_REQUEST") return DropletIcon;
  if (type.startsWith("BLOOD_REQUEST")) return HeartPulseIcon;
  if (type.startsWith("DONOR") || type.startsWith("DONATION")) return HandHeartIcon;
  if (type.startsWith("HOSPITAL")) return HospitalIcon;
  return BellIcon;
}

const NOTIFICATION_TYPES: NotificationType[] = [
  "BLOOD_REQUEST_CREATED",
  "BLOOD_REQUEST_VERIFIED",
  "BLOOD_REQUEST_REJECTED",
  "BLOOD_REQUEST_CANCELLED",
  "BLOOD_REQUEST_EXPIRED",
  "BLOOD_REQUEST_FULFILLED",
  "DONOR_MATCH_REQUEST",
  "DONOR_ACCEPTED",
  "DONOR_DECLINED",
  "MATCH_CLOSED",
  "DONATION_CONFIRMED",
  "DONOR_ELIGIBLE_AGAIN",
  "HOSPITAL_APPLICATION_SUBMITTED",
  "HOSPITAL_APPLICATION_REVIEWED",
  "GENERAL",
];

export const NOTIFICATION_TYPE_OPTIONS = NOTIFICATION_TYPES.map((value) => ({
  value,
  label: humanizeEnum(value),
}));

export const NOTIFICATION_READ_OPTIONS = [
  { value: "false", label: "Unread" },
  { value: "true", label: "Read" },
];

export const NOTIFICATION_ROUTE_BY_ROLE: Record<UserRole, string> = {
  DONOR: DONOR_ROUTES.notifications,
  PATIENT: PATIENT_ROUTES.notifications,
  HOSPITAL: HOSPITAL_ROUTES.notifications,
  VOLUNTEER: VOLUNTEER_ROUTES.notifications,
  ADMIN: ADMIN_ROUTES.notifications,
};

export function getNotificationHref(
  notification: Pick<Notification, "entityType" | "entityId">,
  role: UserRole,
): string | null {
  const { entityType, entityId } = notification;
  if (!entityType) return null;

  const requestBase: Partial<Record<UserRole, string>> = {
    ADMIN: ADMIN_ROUTES.bloodRequests,
    VOLUNTEER: VOLUNTEER_ROUTES.bloodRequests,
    HOSPITAL: HOSPITAL_ROUTES.bloodRequests,
    PATIENT: PATIENT_ROUTES.bloodRequests,
  };

  if (entityType === "BloodRequest" && entityId && requestBase[role]) {
    return `${requestBase[role]}/${entityId}`;
  }
  if (entityType === "DonorMatch") return DONOR_ROUTES.invitations;
  if (entityType === "Donor") return DONOR_ROUTES.root;
  if (entityType === "Hospital" && role === "ADMIN") return ADMIN_ROUTES.hospitals;
  if (entityType === "User" && role === "ADMIN") return ADMIN_ROUTES.users;
  return null;
}
