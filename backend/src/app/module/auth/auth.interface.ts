import type { Role } from "../../../generated/prisma/browser";

export interface ILoginUserPayload {
  email: string;
  password: string;
}

export interface IRegistrationProfile {
  contactNumber?: string;
  gender?: "MALE" | "FEMALE" | "OTHER";
  bloodGroup?: string;
  dateOfBirth?: string;
  weightKg?: number;
  address?: string;
  city?: string;
  area?: string;
  latitude?: number;
  longitude?: number;
  lastDonationDate?: string;
  // hospital
  hospitalName?: string;
  registrationNumber?: string;
}

export interface IRegistrationPayload {
  name: string;
  email: string;
  password: string;
  role: "DONOR" | "PATIENT" | "HOSPITAL" | "VOLUNTEER";
  profile?: IRegistrationProfile;
}

export interface IVerifyEmailPayload {
  email: string;
  otp: string;
}

export interface IRequestUser {
  userId: string;
  email: string;
  name: string;
  role: Role;
}

export interface IGoogleLoginPayload {
  idToken: string;
  role?: "DONOR" | "PATIENT" | "VOLUNTEER";
}
export interface IForgotPasswordPayload {
  email: string;
}

export interface IResetPasswordPayload {
  email: string;
  newPassword: string;
  otp: string;
}
