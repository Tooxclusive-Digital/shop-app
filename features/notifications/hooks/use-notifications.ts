// features/notifications/hooks/use-notifications.ts
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import useAxiosAuth from "@/shared/hooks/use-axios-auth";
import { useAuthStore } from "@/shared/store/auth-store";
import { useStoreScope } from "@/shared/providers/store-scope-provider";
import type {
  Notification,
  NotificationUnreadCount,
} from "../types/notification.type";

/**
 * The selected store's notifications, plus those that belong to no store,
 * as admin's bell since #232. Without a store, every store's.
 */
function useStoreParam() {
  const { activeStoreId } = useStoreScope();
  return activeStoreId ? { storeId: activeStoreId } : {};
}

function useEnabled() {
  const { session } = useAuthStore();
  return Boolean(session?.backendTokens?.accessToken);
}

export function useGetNotifications(
  params: { limit?: number; offset?: number } = {},
) {
  const axios = useAxiosAuth();
  const enabled = useEnabled();
  const store = useStoreParam();

  return useQuery({
    queryKey: ["notifications", params, store.storeId ?? "all"],
    enabled,
    staleTime: 30_000,
    queryFn: async () => {
      const res = await axios.get("/api/notifications", {
        params: {
          limit: params.limit ?? 20,
          offset: params.offset ?? 0,
          ...store,
        },
      });
      return (res.data.data ?? res.data) as Notification[];
    },
  });
}

export function useGetUnreadCount() {
  const axios = useAxiosAuth();
  const enabled = useEnabled();
  const store = useStoreParam();

  return useQuery({
    queryKey: ["notifications", "unread-count", store.storeId ?? "all"],
    enabled,
    staleTime: 30_000,
    refetchInterval: 60_000, // poll every minute
    queryFn: async () => {
      const res = await axios.get("/api/notifications/unread-count", {
        params: store,
      });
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
  const store = useStoreParam();

  return useMutation({
    mutationFn: async () => {
      // The selected store's (and the storeless) only. No body: with null,
      // axios sends it as a form and the backend answers 415 (admin #233).
      await axios.patch("/api/notifications/read-all", undefined, {
        params: store,
      });
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["notifications"] });
    },
  });
}
