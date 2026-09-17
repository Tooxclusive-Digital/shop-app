import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useAuthStore } from "@/shared/store/auth-store";
import useAxiosAuth from "@/shared/hooks/use-axios-auth";
import type {
  WeeklyHoursSlot,
  SetWeeklyHoursPayload,
  DateOverride,
  CreateDateOverridePayload,
} from "../types/resource.type";

function useEnabled() {
  const { session } = useAuthStore();
  return Boolean(session?.backendTokens?.accessToken);
}

export function useWeeklyHours(resourceId: string | null) {
  const axios = useAxiosAuth();
  const enabled = useEnabled();

  return useQuery({
    queryKey: ["booking-weekly-hours", resourceId],
    enabled: enabled && !!resourceId,
    queryFn: async (): Promise<WeeklyHoursSlot[]> => {
      const res = await axios.get(
        `/api/booking/resources/${resourceId}/weekly-hours`,
      );
      return res.data?.data ?? res.data;
    },
  });
}

// Weekly hours is a full-replace endpoint (POST).
export function useSetWeeklyHours(resourceId: string) {
  const axios = useAxiosAuth();
  const qc = useQueryClient();

  return useMutation({
    mutationFn: async (payload: SetWeeklyHoursPayload) => {
      const res = await axios.post(
        `/api/booking/resources/${resourceId}/weekly-hours`,
        payload,
      );
      return res.data?.data ?? res.data;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["booking-weekly-hours", resourceId] });
      // Saving hours completes the availability_set onboarding step on the
      // backend, so the cached checklist is stale until it refetches.
      qc.invalidateQueries({ queryKey: ["onboarding"] });
    },
  });
}

export function useDateOverrides(resourceId: string | null) {
  const axios = useAxiosAuth();
  const enabled = useEnabled();

  return useQuery({
    queryKey: ["booking-date-overrides", resourceId],
    enabled: enabled && !!resourceId,
    queryFn: async (): Promise<DateOverride[]> => {
      const res = await axios.get(
        `/api/booking/resources/${resourceId}/date-overrides`,
      );
      return res.data?.data ?? res.data;
    },
  });
}

export function useCreateDateOverride(resourceId: string) {
  const axios = useAxiosAuth();
  const qc = useQueryClient();

  return useMutation({
    mutationFn: async (payload: CreateDateOverridePayload) => {
      const res = await axios.post(
        `/api/booking/resources/${resourceId}/date-overrides`,
        payload,
      );
      return res.data?.data ?? res.data;
    },
    onSuccess: () =>
      qc.invalidateQueries({
        queryKey: ["booking-date-overrides", resourceId],
      }),
  });
}

export function useDeleteDateOverride(resourceId: string) {
  const axios = useAxiosAuth();
  const qc = useQueryClient();

  return useMutation({
    mutationFn: async (overrideId: string) => {
      const res = await axios.delete(
        `/api/booking/resources/${resourceId}/date-overrides/${overrideId}`,
      );
      return res.data?.data ?? res.data;
    },
    onSuccess: () =>
      qc.invalidateQueries({
        queryKey: ["booking-date-overrides", resourceId],
      }),
  });
}
