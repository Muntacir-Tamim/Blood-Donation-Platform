import apiClient from "@/lib/apiClient";
import type {
  ApiResponse,
  BloodRequest,
  BloodRequestDetail,
  BloodRequestListParams,
  CreateBloodRequestPayload,
  WaveResult,
} from "@/types";
import { cleanParams } from "@/utils";

export function createBloodRequest(payload: CreateBloodRequestPayload) {
  return apiClient<ApiResponse<BloodRequest>>("/blood-requests", {
    method: "POST",
    body: payload,
  });
}

export function getMyBloodRequests(params?: BloodRequestListParams) {
  return apiClient<ApiResponse<BloodRequest[]>>("/blood-requests/my-requests", {
    query: cleanParams(params),
  });
}

export function getAllBloodRequests(params?: BloodRequestListParams) {
  return apiClient<ApiResponse<BloodRequest[]>>("/blood-requests", {
    query: cleanParams(params),
  });
}

export function getBloodRequestById(id: string) {
  return apiClient<ApiResponse<BloodRequestDetail>>(`/blood-requests/${id}`);
}

export function verifyBloodRequest(id: string) {
  return apiClient<ApiResponse<BloodRequest>>(`/blood-requests/${id}/verify`, {
    method: "PATCH",
  });
}

export function rejectBloodRequest(id: string, rejectionReason: string) {
  return apiClient<ApiResponse<BloodRequest>>(`/blood-requests/${id}/reject`, {
    method: "PATCH",
    body: { rejectionReason },
  });
}

export function cancelBloodRequest(id: string, reason?: string) {
  return apiClient<ApiResponse<BloodRequest>>(`/blood-requests/${id}/cancel`, {
    method: "PATCH",
    body: { reason },
  });
}

export function rematchBloodRequest(id: string) {
  return apiClient<ApiResponse<WaveResult>>(`/blood-requests/${id}/rematch`, {
    method: "POST",
  });
}
