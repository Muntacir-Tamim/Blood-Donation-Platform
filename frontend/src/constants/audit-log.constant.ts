import { ADMIN_ROUTES } from "@/routes";
import type { AuditAction } from "@/types";
import { humanizeEnum } from "@/utils";
import type { StatusTone } from "./status.constant";

export const AUDIT_ACTIONS: AuditAction[] = [
  "BLOOD_REQUEST_CREATED",
  "BLOOD_REQUEST_VERIFIED",
  "BLOOD_REQUEST_REJECTED",
  "BLOOD_REQUEST_CANCELLED",
  "BLOOD_REQUEST_EXPIRED",
  "MATCHING_WAVE_SENT",
  "DONOR_MATCH_ACCEPTED",
  "DONOR_MATCH_DECLINED",
  "DONATION_CONFIRMED",
  "DONOR_AVAILABILITY_CHANGED",
  "HOSPITAL_REVIEWED",
  "USER_BLOCKED",
  "USER_UNBLOCKED",
  "USER_DELETED",
  "USER_PROFILE_UPDATED",
];

export const AUDIT_ACTION_OPTIONS = AUDIT_ACTIONS.map((value) => ({
  value,
  label: humanizeEnum(value),
}));

const DANGER: AuditAction[] = [
  "USER_BLOCKED",
  "USER_DELETED",
  "BLOOD_REQUEST_REJECTED",
];
const SUCCESS: AuditAction[] = [
  "DONATION_CONFIRMED",
  "DONOR_MATCH_ACCEPTED",
  "USER_UNBLOCKED",
  "BLOOD_REQUEST_VERIFIED",
];
const WARNING: AuditAction[] = [
  "BLOOD_REQUEST_CANCELLED",
  "BLOOD_REQUEST_EXPIRED",
  "DONOR_MATCH_DECLINED",
];

export function getAuditActionTone(action: AuditAction): StatusTone {
  if (DANGER.includes(action)) {
    return "danger";
  }
  if (SUCCESS.includes(action)) {
    return "success";
  }
  if (WARNING.includes(action)) {
    return "warning";
  }
  return "info";
}

export function getAuditEntityHref(entityType: string, entityId: string) {
  switch (entityType) {
    case "BloodRequest":
      return `${ADMIN_ROUTES.bloodRequests}/${entityId}`;
    case "Donor":
      return ADMIN_ROUTES.donors;
    case "Hospital":
      return ADMIN_ROUTES.hospitals;
    case "Donation":
      return ADMIN_ROUTES.donations;
    case "User":
      return ADMIN_ROUTES.users;
    default:
      return null;
  }
}

export const AUDIT_ENTITY_OPTIONS = [
  "BloodRequest",
  "DonorMatch",
  "Donation",
  "Donor",
  "Hospital",
  "User",
].map((value) => ({
  value,
  label: humanizeEnum(value.replace(/([a-z])([A-Z])/g, "$1_$2")),
}));
