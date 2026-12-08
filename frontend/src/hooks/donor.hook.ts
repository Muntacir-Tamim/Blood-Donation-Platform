import {
  keepPreviousData,
  useMutation,
  useQuery,
  useQueryClient,
} from "@tanstack/react-query";
import {
  confirmDonation,
  findNearbyDonors,
  getDonations,
  getDonors,
  getMyDonations,
  getMyEligibility,
  getMyMatches,
  markNoShow,
  respondToMatch,
  setDonorAvailability,
} from "@/api";
import {
  analyticsKeys,
  bloodRequestKeys,
  donationKeys,
  donorKeys,
  matchKeys,
} from "@/constants";
import type { NearbyDonorsParams } from "@/types";

export function useGetMyEligibility() {
  return useQuery({
    queryKey: donorKeys.eligibility,
    queryFn: () => getMyEligibility(),
  });
}

export function useSetAvailability() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: setDonorAvailability,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: donorKeys.all });
      queryClient.invalidateQueries({ queryKey: analyticsKeys.donor });
      queryClient.invalidateQueries({ queryKey: matchKeys.all });
    },
  });
}

export function useGetMyMatches(params?: { page?: number; limit?: number; status?: string }) {
  return useQuery({
    queryKey: matchKeys.mine(params),
    queryFn: () => getMyMatches(params),
    placeholderData: keepPreviousData,
    refetchInterval: 15_000,
  });
}

export function useRespondToMatch() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (v: {
      matchId: string;
      action: "ACCEPT" | "DECLINE";
      reason?: string;
    }) => respondToMatch(v.matchId, { action: v.action, reason: v.reason }),
    onSettled: () => {
      queryClient.invalidateQueries({ queryKey: matchKeys.all });
      queryClient.invalidateQueries({ queryKey: analyticsKeys.donor });
    },
  });
}

export function useGetMyDonations(params?: { page?: number; limit?: number }) {
  return useQuery({
    queryKey: donationKeys.mine(params),
    queryFn: () => getMyDonations(params),
    placeholderData: keepPreviousData,
  });
}

export function useGetDonations(params?: { page?: number; limit?: number }) {
  return useQuery({
    queryKey: donationKeys.list(params),
    queryFn: () => getDonations(params),
    placeholderData: keepPreviousData,
  });
}

export function useConfirmDonation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: confirmDonation,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: bloodRequestKeys.all });
      queryClient.invalidateQueries({ queryKey: donationKeys.all });
      queryClient.invalidateQueries({ queryKey: analyticsKeys.all });
    },
  });
}

export function useMarkNoShow() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (v: { matchId: string; reason?: string }) =>
      markNoShow(v.matchId, v.reason),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: bloodRequestKeys.all });
    },
  });
}

export function useGetDonors(params?: Record<string, string | number | undefined>) {
  return useQuery({
    queryKey: donorKeys.list(params),
    queryFn: () => getDonors(params),
    placeholderData: keepPreviousData,
  });
}

export function useFindNearbyDonors(params: NearbyDonorsParams | null) {
  return useQuery({
    queryKey: donorKeys.nearby(params ?? {}),
    queryFn: () => findNearbyDonors(params as NearbyDonorsParams),
    enabled: Boolean(params),
  });
}
