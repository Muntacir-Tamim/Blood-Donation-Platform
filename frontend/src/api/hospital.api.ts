import apiClient from "@/lib/apiClient";
import type {
  ApiResponse,
  ApprovedHospital,
  Hospital,
  HospitalListParams,
  ReviewHospitalPayload,
} from "@/types";
import { cleanParams } from "@/utils";

export function getHospitals(params?: HospitalListParams) {
  return apiClient<ApiResponse<Hospital[]>>("/hospitals", {
    query: cleanParams(params),
  });
}

export function getApprovedHospitals(city?: string) {
  return apiClient<ApiResponse<ApprovedHospital[]>>("/hospitals/approved", {
    query: cleanParams({ city }),
  });
}

export function reviewHospital(id: string, payload: ReviewHospitalPayload) {
  return apiClient<ApiResponse<Hospital>>(`/hospitals/${id}/review`, {
    method: "PATCH",
    body: payload,
  });
}
