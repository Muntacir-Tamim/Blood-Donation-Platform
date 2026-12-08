import { useQuery } from "@tanstack/react-query";
import {
  getAdminAnalytics,
  getDonorDashboard,
  getRequesterDashboard,
  getVolunteerDashboard,
} from "@/api";
import { analyticsKeys } from "@/constants";
import type { AnalyticsRangeParams } from "@/types";

export function useGetAdminAnalytics(params?: AnalyticsRangeParams) {
  return useQuery({
    queryKey: analyticsKeys.admin(params),
    queryFn: () => getAdminAnalytics(params),
  });
}

export function useGetDonorDashboard() {
  return useQuery({
    queryKey: analyticsKeys.donor,
    queryFn: getDonorDashboard,
    refetchInterval: 30_000,
  });
}

export function useGetRequesterDashboard() {
  return useQuery({
    queryKey: analyticsKeys.requester,
    queryFn: getRequesterDashboard,
    refetchInterval: 30_000,
  });
}

export function useGetVolunteerDashboard() {
  return useQuery({
    queryKey: analyticsKeys.volunteer,
    queryFn: getVolunteerDashboard,
    refetchInterval: 30_000,
  });
}
