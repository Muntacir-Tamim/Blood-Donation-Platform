import type {
  BloodComponent,
  BloodGroup,
  Urgency,
} from "../../../generated/prisma/enums";

export interface ICreateBloodRequestPayload {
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

export interface IRejectBloodRequestPayload {
  rejectionReason: string;
}

export interface IBloodRequestQuery {
  page?: string;
  limit?: string;
  searchTerm?: string;
  status?: string;
  urgency?: string;
  bloodGroup?: string;
  city?: string;
  sortBy?: string;
  sortOrder?: string;
}
