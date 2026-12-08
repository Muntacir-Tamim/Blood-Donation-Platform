import type {
  AuthProvider,
  BloodGroup,
  Gender,
  HospitalVerificationStatus,
  UserRole,
  UserStatus,
} from "./enum.type";

interface BaseProfile {
  id: string;
  name: string;
  email: string;
  contactNumber: string | null;
  isDeleted: boolean;
  createdAt: string;
  updatedAt: string;
  userId: string;
}

export interface DonorProfile extends BaseProfile {
  gender: Gender | null;
  bloodGroup: BloodGroup | null;
  dateOfBirth: string | null;
  weightKg: number | null;
  address: string | null;
  city: string | null;
  area: string | null;
  latitude: number | null;
  longitude: number | null;
  isAvailable: boolean;
  lastDonationDate: string | null;
  totalDonations: number;
  hasMedicalDeferral: boolean;
  medicalDeferralUntil: string | null;
  medicalNotes: string | null;
}

export interface PatientProfile extends BaseProfile {
  gender: Gender | null;
  bloodGroup: BloodGroup | null;
  address: string | null;
  city: string | null;
}

export interface HospitalProfile extends BaseProfile {
  registrationNumber: string | null;
  address: string | null;
  city: string | null;
  latitude: number | null;
  longitude: number | null;
  verificationStatus: HospitalVerificationStatus;
  rejectionReason: string | null;
}

export interface VolunteerProfile extends BaseProfile {
  gender: Gender | null;
  address: string | null;
  city: string | null;
  latitude: number | null;
  longitude: number | null;
  bio: string | null;
  isAvailable: boolean;
}

export interface AdminProfile extends BaseProfile {
  department: string | null;
}

export type RoleProfile =
  | DonorProfile
  | PatientProfile
  | HospitalProfile
  | VolunteerProfile
  | AdminProfile;

export interface User {
  id: string;
  name: string;
  email: string;
  googleId: string | null;
  authProvider: AuthProvider;
  emailVerified: boolean;
  role: UserRole;
  status: UserStatus;
  needPasswordChange: boolean;
  imageUrl: string;
  imagePublicId: string;
  isDeleted: boolean;
  deletedAt: string | null;
  createdAt: string;
  updatedAt: string;
  donor: DonorProfile | null;
  patient: PatientProfile | null;
  hospital: HospitalProfile | null;
  volunteer: VolunteerProfile | null;
  admin: AdminProfile | null;
}

export type UpdateMyProfilePayload = Record<string, string | number | boolean | null | undefined>;

export type MyProfile = Omit<
  User,
  "donor" | "patient" | "hospital" | "volunteer" | "admin"
> & {
  profile: RoleProfile | null;
};

export type ProfileImageResult = Omit<
  User,
  "donor" | "patient" | "hospital" | "volunteer" | "admin"
>;
