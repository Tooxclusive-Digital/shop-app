import { useQuery } from "@tanstack/react-query";
import type { AxiosInstance } from "axios";
import useAxiosAuth from "./use-axios-auth";
import { useAuthStore } from "../store/auth-store";

/**
 * The locations people work at, on top of their store access, as admin's
 * location-access (backend #202). See docs/location-access/plan.md.
 */
export type PersonLocation = {
  id: string;
  name: string;
  type: string;
  storeId: string;
  storeName: string;
  isHome: boolean;
  /** False for a warehouse in a store that has shops: stock work only,
   * not somewhere to work at or sell from (backend, 2026-12-03). Older
   * backends leave it out, which counts as true. */
  workHere?: boolean;
};

export type MyLocations = {
  /** Their role has locations.all: every location in their stores. */
  allLocations: boolean;
  locations: PersonLocation[];
  /** Where they're working now; null when they have no locations. */
  currentLocationId: string | null;
};

export const MY_LOCATIONS_KEY = ["my-locations"] as const;

export function useMyLocations() {
  const { session } = useAuthStore();
  const axios = useAxiosAuth();
  return useQuery({
    queryKey: MY_LOCATIONS_KEY,
    enabled: !!session?.backendTokens?.accessToken,
    queryFn: async () => {
      const res = await axios.get("/api/auth/my-locations");
      return (res.data.data ?? res.data) as MyLocations;
    },
  });
}

/** Saves where they're working, on their account (so it follows them to
 * the admin and other devices). Must be one of their locations. */
export async function saveCurrentLocation(
  axios: AxiosInstance,
  locationId: string,
) {
  const res = await axios.patch("/api/auth/my-locations/current", {
    locationId,
  });
  return (res.data.data ?? res.data) as MyLocations;
}
