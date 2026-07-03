// features/notifications/hooks/use-notifications.ts
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import useAxiosAuth from "@/shared/hooks/use-axios-auth";
import { useAuthStore } from "@/shared/store/auth-store";
import type {
  Notification,
  NotificationUnreadCount,
} from "../types/notification.type";

function useEnabled() {
  const { session } = useAuthStore();
  return Boolean(session?.backendTokens?.accessToken);
}

export function useGetNotifications(
  params: { limit?: number; offset?: number } = {},
) {
  const axios = useAxiosAuth();
  const enabled = useEnabled();

  return useQuery({
    queryKey: ["notifications", params],
    enabled,
    staleTime: 30_000,
    queryFn: async () => {
      const res = await axios.get("/api/notifications", {
        params: {
          limit: params.limit ?? 20,
          offset: params.offset ?? 0,
        },
      });
      return (res.data.data ?? res.data) as Notification[];
    },
  });
}

export function useGetUnreadCount() {
  const axios = useAxiosAuth();
  const enabled = useEnabled();

  return useQuery({
    queryKey: ["notifications", "unread-count"],
    enabled,
    staleTime: 30_000,
    refetchInterval: 60_000, // poll every minute
    queryFn: async () => {
      const res = await axios.get("/api/notifications/unread-count");
      return (res.data.data ?? res.data) as NotificationUnreadCount;
    },
  });
}

export function useMarkAsRead() {
  const axios = useAxiosAuth();
  const qc = useQueryClient();

  return useMutation({
    mutationFn: async (notificationId: string) => {
      await axios.patch(`/api/notifications/${notificationId}/read`);
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["notifications"] });
    },
  });
}

export function useMarkAllAsRead() {
  const axios = useAxiosAuth();
  const qc = useQueryClient();

  return useMutation({
    mutationFn: async () => {
      await axios.patch("/api/notifications/read-all");
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["notifications"] });
    },
  });
}
