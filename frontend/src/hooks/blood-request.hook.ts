import {
  keepPreviousData,
  useMutation,
  useQuery,
  useQueryClient,
} from "@tanstack/react-query";
import {
  cancelBloodRequest,
  createBloodRequest,
  getAllBloodRequests,
  getBloodRequestById,
  getMyBloodRequests,
  rejectBloodRequest,
  rematchBloodRequest,
  verifyBloodRequest,
} from "@/api";
import { analyticsKeys, bloodRequestKeys, notificationKeys } from "@/constants";
import type { BloodRequestListParams } from "@/types";

// emergency data changes fast => light polling
const POLL_MS = 15_000;

export function useGetMyBloodRequests(params?: BloodRequestListParams) {
  return useQuery({
    queryKey: bloodRequestKeys.mine(params),
    queryFn: () => getMyBloodRequests(params),
    placeholderData: keepPreviousData,
    refetchInterval: POLL_MS,
  });
}

export function useGetAllBloodRequests(params?: BloodRequestListParams) {
  return useQuery({
    queryKey: bloodRequestKeys.list(params),
    queryFn: () => getAllBloodRequests(params),
    placeholderData: keepPreviousData,
    refetchInterval: POLL_MS,
  });
}

export function useGetBloodRequest(id: string) {
  return useQuery({
    queryKey: bloodRequestKeys.detail(id),
    queryFn: () => getBloodRequestById(id),
    enabled: Boolean(id),
    refetchInterval: POLL_MS,
  });
}

function useRequestMutation<TVariables, TData = unknown>(
  mutationFn: (variables: TVariables) => Promise<TData>,
) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: bloodRequestKeys.all });
      queryClient.invalidateQueries({ queryKey: analyticsKeys.all });
      queryClient.invalidateQueries({ queryKey: notificationKeys.all });
    },
  });
}

export const useCreateBloodRequest = () => useRequestMutation(createBloodRequest);
export const useVerifyBloodRequest = () => useRequestMutation(verifyBloodRequest);
export const useRematchBloodRequest = () => useRequestMutation(rematchBloodRequest);

export function useRejectBloodRequest() {
  return useRequestMutation(
    (v: { id: string; reason: string }) => rejectBloodRequest(v.id, v.reason),
  );
}

export function useCancelBloodRequest() {
  return useRequestMutation(
    (v: { id: string; reason?: string }) => cancelBloodRequest(v.id, v.reason),
  );
}
