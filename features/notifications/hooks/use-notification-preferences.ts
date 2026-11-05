import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Alert } from "react-native";
import useAxiosAuth from "@/shared/hooks/use-axios-auth";
import { useAuthStore } from "@/shared/store/auth-store";
import { getApiErrorMessage } from "@/shared/api/get-api-error-message";
import type {
  NotificationCategory,
  NotificationPreference,
} from "../types/notification-preference.type";

const KEY = ["notifications", "preferences"];

/** Your own email and push choices, per category (admin #105). */
export function useNotificationPreferences() {
  const axios = useAxiosAuth();
  const { session } = useAuthStore();

  return useQuery({
    queryKey: KEY,
    enabled: !!session?.backendTokens?.accessToken,
    queryFn: async () => {
      const res = await axios.get("/api/notifications/preferences");
      return (res.data.data ?? res.data) as NotificationPreference[];
    },
  });
}

/**
 * Flips one switch. It moves straight away and saves in the background;
 * if the save fails it flips back, as on admin.
 */
export function useUpdateNotificationPreference() {
  const axios = useAxiosAuth();
  const qc = useQueryClient();

  return useMutation({
    mutationFn: async (input: {
      category: NotificationCategory;
      email?: boolean;
      push?: boolean;
    }) => {
      const { category, ...changes } = input;
      const res = await axios.patch(
        `/api/notifications/preferences/${category}`,
        changes,
      );
      return res.data.data as NotificationPreference;
    },
    onMutate: async ({ category, ...changes }) => {
      await qc.cancelQueries({ queryKey: KEY });
      const previous = qc.getQueryData<NotificationPreference[]>(KEY);
      qc.setQueryData<NotificationPreference[]>(KEY, (rows) =>
        rows?.map((r) => (r.category === category ? { ...r, ...changes } : r)),
      );
      return { previous };
    },
    onError: (error, _input, context) => {
      if (context?.previous) qc.setQueryData(KEY, context.previous);
      Alert.alert(
        "Not saved",
        getApiErrorMessage(error) ?? "Could not change that notification.",
      );
    },
    onSettled: () => qc.invalidateQueries({ queryKey: KEY }),
  });
}
