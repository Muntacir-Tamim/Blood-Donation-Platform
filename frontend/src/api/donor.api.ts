import apiClient from "@/lib/apiClient";
import type {
  ApiResponse,
  BloodComponent,
  DonorEligibility,
  DonorListItem,
  DonorMatch,
  Donation,
  NearbyDonorsParams,
  NearbyDonorsResult,
} from "@/types";
import { cleanParams } from "@/utils";

export function getMyEligibility(component?: BloodComponent) {
  return apiClient<ApiResponse<DonorEligibility>>("/donors/me/eligibility", {
    query: cleanParams({ component }),
  });
}

export function setDonorAvailability(isAvailable: boolean) {
  return apiClient<ApiResponse<{ isAvailable: boolean }>>(
    "/donors/me/availability",
    { method: "PATCH", body: { isAvailable } },
  );
}

export function findNearbyDonors(params: NearbyDonorsParams) {
  return apiClient<ApiResponse<NearbyDonorsResult>>("/donors/nearby", {
    query: cleanParams(params),
  });
}

export function getDonors(params?: Record<string, string | number | undefined>) {
  return apiClient<ApiResponse<DonorListItem[]>>("/donors", {
    query: cleanParams(params),
  });
}

// ---- invitations (donor matches)
export function getMyMatches(params?: { page?: number; limit?: number; status?: string }) {
  return apiClient<ApiResponse<DonorMatch[]>>("/matches/my", {
    query: cleanParams(params),
  });
}

export function respondToMatch(
  matchId: string,
  payload: { action: "ACCEPT" | "DECLINE"; reason?: string },
) {
  return apiClient<ApiResponse<DonorMatch>>(`/matches/${matchId}/respond`, {
    method: "PATCH",
    body: payload,
  });
}

// ---- donations
export function getMyDonations(params?: { page?: number; limit?: number }) {
  return apiClient<ApiResponse<Donation[]>>("/donations/my", {
    query: cleanParams(params),
  });
}

export function getDonations(params?: { page?: number; limit?: number }) {
  return apiClient<ApiResponse<Donation[]>>("/donations", {
    query: cleanParams(params),
  });
}

export function confirmDonation(payload: { matchId: string; notes?: string }) {
  return apiClient<ApiResponse<Donation>>("/donations/confirm", {
    method: "POST",
    body: payload,
  });
}

export function markNoShow(matchId: string, reason?: string) {
  return apiClient<ApiResponse<unknown>>(
    `/donations/matches/${matchId}/no-show`,
    { method: "PATCH", body: { reason } },
  );
}
