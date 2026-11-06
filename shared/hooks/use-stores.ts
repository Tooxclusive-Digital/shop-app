import { useQuery } from "@tanstack/react-query";
import { useAuthStore } from "@/shared/store/auth-store";
import useAxiosAuth from "@/shared/hooks/use-axios-auth";

export type StoreItem = {
  id: string;
  name: string;
  imageUrl?: string | null;
  imageAltText?: string | null;
  defaultCurrency?: string | null;
  /** This store takes bookings (backend #143). */
  bookingsEnabled?: boolean;
};

export function useStores(options?: {
  /** Fetch from the server on mount even if the cached list is fresh —
   *  for a check that must not trust the persisted cache. */
  refetchOnMount?: "always";
}) {
  const { session } = useAuthStore();
  const axios = useAxiosAuth();

  const {
    data: stores = [],
    isLoading,
    isError,
    isFetchedAfterMount,
  } = useQuery<StoreItem[]>({
    queryKey: ["stores"],
    enabled: !!session?.backendTokens?.accessToken,
    // Only when asked: passing undefined would replace the default.
    ...(options?.refetchOnMount
      ? { refetchOnMount: options.refetchOnMount }
      : {}),
    queryFn: async () => {
      const res = await axios.get("/api/stores/accessible-stores");
      return res.data?.data ?? res.data ?? [];
    },
  });

  return { stores, isLoading, isError, isFetchedAfterMount };
}
