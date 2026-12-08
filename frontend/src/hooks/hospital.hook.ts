import {
  keepPreviousData,
  useMutation,
  useQuery,
  useQueryClient,
} from "@tanstack/react-query";
import { getApprovedHospitals, getHospitals, reviewHospital } from "@/api";
import { analyticsKeys, hospitalKeys } from "@/constants";
import type { HospitalListParams, ReviewHospitalPayload } from "@/types";

export function useGetHospitals(params?: HospitalListParams) {
  return useQuery({
    queryKey: hospitalKeys.list(params),
    queryFn: () => getHospitals(params),
    placeholderData: keepPreviousData,
  });
}

export function useGetApprovedHospitals() {
  return useQuery({
    queryKey: hospitalKeys.approved,
    queryFn: () => getApprovedHospitals(),
    staleTime: 5 * 60_000,
  });
}

export function useReviewHospital() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (v: { id: string; payload: ReviewHospitalPayload }) =>
      reviewHospital(v.id, v.payload),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: hospitalKeys.all });
      queryClient.invalidateQueries({ queryKey: analyticsKeys.all });
    },
  });
}
