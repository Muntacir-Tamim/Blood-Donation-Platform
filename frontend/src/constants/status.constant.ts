import type {
  BloodRequestStatus,
  HospitalVerificationStatus,
  MatchStatus,
  Urgency,
  UserRole,
  UserStatus,
} from "@/types";

export type StatusTone = "neutral" | "info" | "warning" | "success" | "danger";

export interface StatusMeta {
  label: string;
  tone: StatusTone;
}

export const BLOOD_REQUEST_STATUS: Record<BloodRequestStatus, StatusMeta> = {
  PENDING: { label: "Awaiting verification", tone: "warning" },
  VERIFIED: { label: "Verified", tone: "info" },
  MATCHING: { label: "Finding donors", tone: "info" },
  FULFILLED: { label: "Fulfilled", tone: "success" },
  REJECTED: { label: "Rejected", tone: "danger" },
  CANCELLED: { label: "Cancelled", tone: "neutral" },
  EXPIRED: { label: "Expired", tone: "neutral" },
};

export const MATCH_STATUS: Record<MatchStatus, StatusMeta> = {
  NOTIFIED: { label: "Invited", tone: "info" },
  ACCEPTED: { label: "Accepted", tone: "success" },
  DECLINED: { label: "Declined", tone: "neutral" },
  EXPIRED: { label: "Expired", tone: "neutral" },
  CANCELLED: { label: "Cancelled", tone: "neutral" },
  DONATED: { label: "Donated", tone: "success" },
  NO_SHOW: { label: "No-show", tone: "danger" },
};

export const URGENCY: Record<Urgency, StatusMeta> = {
  NORMAL: { label: "Normal", tone: "neutral" },
  URGENT: { label: "Urgent", tone: "warning" },
  CRITICAL: { label: "Critical", tone: "danger" },
};

export const HOSPITAL_VERIFICATION_STATUS: Record<
  HospitalVerificationStatus,
  StatusMeta
> = {
  PENDING: { label: "Pending review", tone: "warning" },
  APPROVED: { label: "Approved", tone: "success" },
  REJECTED: { label: "Rejected", tone: "danger" },
};

export const USER_STATUS: Record<UserStatus, StatusMeta> = {
  ACTIVE: { label: "Active", tone: "success" },
  BLOCKED: { label: "Blocked", tone: "danger" },
  DELETED: { label: "Deleted", tone: "neutral" },
};

export const USER_ROLE: Record<UserRole, StatusMeta> = {
  DONOR: { label: "Donor", tone: "danger" },
  PATIENT: { label: "Patient", tone: "info" },
  HOSPITAL: { label: "Hospital", tone: "warning" },
  VOLUNTEER: { label: "Volunteer", tone: "neutral" },
  ADMIN: { label: "Admin", tone: "success" },
};

// <StatusBadge kind="workOrder" value="IN_PROGRESS" /> এ kind এর key গুলো এখান থেকে
export const STATUS_MAPS = {
  bloodRequest: BLOOD_REQUEST_STATUS,
  match: MATCH_STATUS,
  urgency: URGENCY,
  hospital: HOSPITAL_VERIFICATION_STATUS,
  user: USER_STATUS,
  role: USER_ROLE,
} as const;

export type StatusKind = keyof typeof STATUS_MAPS;

// filter dropdown এর জন্য: { PENDING: {label} } → [{ value: "PENDING", label }]
export function toOptions<T extends string>(map: Record<T, StatusMeta>) {
  return (Object.keys(map) as T[]).map((value) => ({
    value,
    label: map[value].label,
  }));
}

export const BLOOD_REQUEST_STATUS_OPTIONS = toOptions(BLOOD_REQUEST_STATUS);
export const MATCH_STATUS_OPTIONS = toOptions(MATCH_STATUS);
export const URGENCY_FILTER_OPTIONS = toOptions(URGENCY);
export const HOSPITAL_VERIFICATION_OPTIONS = toOptions(
  HOSPITAL_VERIFICATION_STATUS,
);
export const USER_STATUS_OPTIONS = toOptions(USER_STATUS);
export const USER_ROLE_OPTIONS = toOptions(USER_ROLE);

export const DEFAULT_PAGE = 1;
export const DEFAULT_PAGE_SIZE = 10;
