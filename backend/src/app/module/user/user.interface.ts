export type TGender = "MALE" | "FEMALE" | "OTHER";

export type TBloodGroup =
  | "A_POSITIVE"
  | "A_NEGATIVE"
  | "B_POSITIVE"
  | "B_NEGATIVE"
  | "AB_POSITIVE"
  | "AB_NEGATIVE"
  | "O_POSITIVE"
  | "O_NEGATIVE";

export interface IDonorProfilePayload {
  name?: string;
  contactNumber?: string;
  gender?: TGender;
  bloodGroup?: TBloodGroup;
  dateOfBirth?: string;
  weightKg?: number;
  address?: string;
  city?: string;
  area?: string;
  latitude?: number;
  longitude?: number;
  lastDonationDate?: string;
  hasMedicalDeferral?: boolean;
  medicalDeferralUntil?: string | null;
  medicalNotes?: string;
}

export interface IPatientProfilePayload {
  name?: string;
  contactNumber?: string;
  gender?: TGender;
  bloodGroup?: TBloodGroup;
  address?: string;
  city?: string;
}

export interface IHospitalProfilePayload {
  name?: string;
  contactNumber?: string;
  registrationNumber?: string;
  address?: string;
  city?: string;
  latitude?: number;
  longitude?: number;
}

export interface IVolunteerProfilePayload {
  name?: string;
  contactNumber?: string;
  gender?: TGender;
  address?: string;
  city?: string;
  latitude?: number;
  longitude?: number;
  bio?: string;
}

export interface IAdminProfilePayload {
  name?: string;
  contactNumber?: string;
  department?: string;
}

export type TUpdateProfilePayload = Record<string, unknown>;
