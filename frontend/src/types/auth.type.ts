export interface LoginPayload {
  email: string;
  password: string;
}

export interface RegistrationPayload {
  name: string;
  email: string;
  password: string;
  role: "DONOR" | "PATIENT" | "HOSPITAL" | "VOLUNTEER";
  profile?: {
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
    hospitalName?: string;
    registrationNumber?: string;
  };
}

export interface VerifyAccountPayload {
  email: string;
  otp: string;
}

export interface ResendOtpPayload {
  email: string;
}

export interface GoogleOAuthPayload {
  idToken: string;
  role?: "DONOR" | "PATIENT" | "VOLUNTEER";
}

export interface ForgotPasswordPayload {
  email: string;
}

export interface ResetPasswordPayload {
  email: string;
  newPassword: string;
  otp: string;
}

export interface AuthTokens {
  accessToken: string;
  refreshToken: string;
}
