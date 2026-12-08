import type {
  BloodComponent,
  BloodGroup,
  BloodRequestStatus,
  HospitalVerificationStatus,
  MatchStatus,
  SortOrder,
  Urgency,
  UserRole,
} from "./enum.type";

export interface BloodRequest {
  id: string;
  patientName: string;
  bloodGroup: BloodGroup;
  component: BloodComponent;
  unitsRequired: number;
  unitsFulfilled: number;
  urgency: Urgency;
  status: BloodRequestStatus;
  hospitalName: string;
  address: string;
  city: string;
  latitude: number | null;
  longitude: number | null;
  contactNumber: string | null;
  note: string | null;
  neededBy: string;
  rejectionReason: string | null;
  verifiedAt: string | null;
  fulfilledAt: string | null;
  cancelledAt: string | null;
  searchRadiusKm: number;
  currentWave: number;
  lastWaveAt: string | null;
  createdAt: string;
  updatedAt: string;
  createdBy?: { id: string; name: string; email: string; role: UserRole };
  hospital?: { id: string; name: string; city: string | null } | null;
  _count?: { matches: number; donations: number };
}

export interface RequestMatch {
  id: string;
  status: MatchStatus;
  wave: number;
  distanceKm: number | null;
  score: number;
  notifiedAt: string;
  respondedAt: string | null;
  expiresAt: string | null;
  donor: {
    id: string;
    name: string;
    bloodGroup: BloodGroup | null;
    contactNumber: string | null;
    city: string | null;
  };
  donation: { id: string; donatedAt: string; units: number } | null;
}

export interface BloodRequestDetail extends BloodRequest {
  myMatch: {
    id: string;
    status: MatchStatus;
    wave: number;
    distanceKm: number | null;
    expiresAt: string | null;
  } | null;
  matches?: RequestMatch[];
}

export interface CreateBloodRequestPayload {
  patientName: string;
  bloodGroup: BloodGroup;
  component?: BloodComponent;
  unitsRequired: number;
  urgency?: Urgency;
  hospitalId?: string;
  hospitalName?: string;
  address?: string;
  city?: string;
  latitude?: number;
  longitude?: number;
  contactNumber: string;
  note?: string;
  neededBy: string;
}

export type BloodRequestListParams = {
  page?: number;
  limit?: number;
  searchTerm?: string;
  status?: BloodRequestStatus | "";
  urgency?: Urgency | "";
  bloodGroup?: BloodGroup | "";
  city?: string;
  sortBy?: string;
  sortOrder?: SortOrder;
};

export interface DonorMatch {
  id: string;
  status: MatchStatus;
  wave: number;
  distanceKm: number | null;
  score: number;
  notifiedAt: string;
  respondedAt: string | null;
  expiresAt: string | null;
  request: Pick<
    BloodRequest,
    | "id"
    | "patientName"
    | "bloodGroup"
    | "component"
    | "unitsRequired"
    | "unitsFulfilled"
    | "urgency"
    | "status"
    | "hospitalName"
    | "address"
    | "city"
    | "latitude"
    | "longitude"
    | "contactNumber"
    | "note"
    | "neededBy"
  >;
  donation: { id: string; donatedAt: string } | null;
}

export interface Donation {
  id: string;
  units: number;
  donatedAt: string;
  notes: string | null;
  matchId: string;
  requestId: string;
  donorId: string;
  request: {
    id: string;
    patientName: string;
    hospitalName: string;
    city: string;
    bloodGroup: BloodGroup;
  };
  donor?: { id: string; name: string; bloodGroup: BloodGroup | null };
}

export interface DonorEligibility {
  eligible: boolean;
  reasons: string[];
  nextEligibleDate: string | null;
  component: BloodComponent;
  isAvailable: boolean;
  lastDonationDate: string | null;
  totalDonations: number;
  profileComplete: boolean;
  canDonateTo: BloodGroup[];
  openInvitations: number;
}

export interface DonorListItem {
  id: string;
  name: string;
  email: string;
  contactNumber: string | null;
  bloodGroup: BloodGroup | null;
  city: string | null;
  area: string | null;
  isAvailable: boolean;
  lastDonationDate: string | null;
  totalDonations: number;
  user: { status: string; imageUrl: string };
}

export interface NearbyDonor {
  id: string;
  name: string;
  bloodGroup: BloodGroup | null;
  contactNumber: string | null;
  city: string | null;
  area: string | null;
  lastDonationDate: string | null;
  totalDonations: number;
  distanceKm: number | null;
  score: number;
}

export interface NearbyDonorsResult {
  total: number;
  donors: NearbyDonor[];
}

export type NearbyDonorsParams = {
  bloodGroup: BloodGroup;
  component?: BloodComponent;
  lat?: number;
  lng?: number;
  city?: string;
  radiusKm?: number;
  limit?: number;
};

export interface Hospital {
  id: string;
  name: string;
  email: string;
  contactNumber: string | null;
  registrationNumber: string | null;
  address: string | null;
  city: string | null;
  latitude: number | null;
  longitude: number | null;
  verificationStatus: HospitalVerificationStatus;
  rejectionReason: string | null;
  reviewedAt: string | null;
  createdAt: string;
  user?: { status: string; imageUrl: string };
}

export interface ApprovedHospital {
  id: string;
  name: string;
  address: string | null;
  city: string | null;
  latitude: number | null;
  longitude: number | null;
  contactNumber: string | null;
}

export type HospitalListParams = {
  page?: number;
  limit?: number;
  searchTerm?: string;
  verificationStatus?: HospitalVerificationStatus | "";
};

export interface ReviewHospitalPayload {
  status: "APPROVED" | "REJECTED";
  rejectionReason?: string;
}

export interface WaveResult {
  requestId: string;
  wave: number;
  radiusKm: number;
  candidates: number;
  notified: number;
}

// ------------------------------------------------------------- analytics

export interface AdminAnalytics {
  range: { from: string; to: string };
  users: Partial<Record<UserRole, number>>;
  requests: {
    total: number;
    byStatus: Partial<Record<BloodRequestStatus, number>>;
    byUrgency: Partial<Record<Urgency, number>>;
    pendingVerification: number;
    activeCritical: number;
    fulfillmentRate: number;
    avgFulfillmentHours: number;
    unitsRequired: number;
    unitsFulfilled: number;
  };
  donations: { total: number; series: { date: string; count: number }[] };
  requestSeries: { date: string; count: number }[];
  pendingHospitals: number;
  bloodGroups: {
    bloodGroup: BloodGroup;
    registeredDonors: number;
    availableDonors: number;
    unitsRequired: number;
    unitsFulfilled: number;
  }[];
}

export interface DonorDashboard {
  bloodGroup: BloodGroup | null;
  isAvailable: boolean;
  totalDonations: number;
  livesImpacted: number;
  lastDonationDate: string | null;
  nextEligibleDate: string | null;
  invitations: {
    pending: number;
    accepted: number;
    declined: number;
    expired: number;
    donated: number;
  };
  recentDonations: {
    id: string;
    donatedAt: string;
    request: { hospitalName: string; city: string };
  }[];
}

export interface RequesterDashboard {
  byStatus: Partial<Record<BloodRequestStatus, number>>;
  unitsRequired: number;
  unitsFulfilled: number;
  activeRequests: (BloodRequest & { acceptedDonors: number })[];
}

export interface VolunteerDashboard {
  pendingVerification: number;
  activeCritical: number;
  verifiedByMe: number;
  donorsAwaitingConfirmation: number;
}

export type AnalyticsRangeParams = { days?: number };
