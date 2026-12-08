import type {
  AuthProvider,
  SortOrder,
  BloodGroup,
  HospitalVerificationStatus,
  UserRole,
  UserStatus,
} from "./enum.type";

export interface AdminUser {
  id: string;
  name: string;
  email: string;
  role: UserRole;
  status: UserStatus;
  emailVerified: boolean;
  authProvider: AuthProvider;
  imageUrl: string;
  isDeleted: boolean;
  deletedAt: string | null;
  createdAt: string;
  updatedAt: string;
  donor: {
    id: string;
    contactNumber: string | null;
    bloodGroup: BloodGroup | null;
    city: string | null;
    isAvailable: boolean;
    lastDonationDate: string | null;
  } | null;
  patient: { id: string; contactNumber: string | null; city: string | null } | null;
  hospital: {
    id: string;
    contactNumber: string | null;
    city: string | null;
    verificationStatus: HospitalVerificationStatus;
  } | null;
  volunteer: { id: string; contactNumber: string | null; city: string | null } | null;
}

export type AdminUserListParams = {
  page?: number;
  limit?: number;

  searchTerm?: string;
  role?: UserRole | "";

  status?: UserStatus | "";
  // createdAt | name | email
  sortBy?: string;
  sortOrder?: SortOrder;
};

export interface UpdateUserStatusPayload {
  status: "ACTIVE" | "BLOCKED";
  reason?: string;
}

export interface DeleteUserResult {
  id: string;
  deletedAt: string;
}
