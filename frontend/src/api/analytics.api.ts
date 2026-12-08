import apiClient from "@/lib/apiClient";
import type {
  AdminAnalytics,
  AnalyticsRangeParams,
  ApiResponse,
  DonorDashboard,
  RequesterDashboard,
  VolunteerDashboard,
} from "@/types";
import { cleanParams } from "@/utils";

export function getAdminAnalytics(params?: AnalyticsRangeParams) {
  return apiClient<ApiResponse<AdminAnalytics>>("/analytics/admin", {
    query: cleanParams(params),
  });
}

export function getDonorDashboard() {
  return apiClient<ApiResponse<DonorDashboard>>("/analytics/donor");
}

export function getRequesterDashboard() {
  return apiClient<ApiResponse<RequesterDashboard>>("/analytics/requester");
}

export function getVolunteerDashboard() {
  return apiClient<ApiResponse<VolunteerDashboard>>("/analytics/volunteer");
}

export const ADMIN_REPORT_URL = `${process.env.NEXT_PUBLIC_API_BASE_URL}/analytics/admin/report.csv`;
