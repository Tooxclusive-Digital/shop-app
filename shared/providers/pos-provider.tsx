// features/pos/providers/pos-provider.tsx
import { createContext, useContext, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import useAxiosAuth from "@/shared/hooks/use-axios-auth";
import { useStoreScope } from "@/shared/providers/store-scope-provider";
import { useAuthStore } from "@/shared/store/auth-store";

export type POSLocation = {
  locationId: string;
  name: string;
  type: string;
};

type POSContextType = {
  locationId: string | null;
  setLocationId: (id: string) => void;
  locations: POSLocation[];
  isLoadingLocations: boolean;
  cartCount: number; // ← add
  setCartCount: (count: number) => void; // ← add
};

const POSContext = createContext<POSContextType>({
  locationId: null,
  setLocationId: () => {},
  locations: [],
  isLoadingLocations: false,
  cartCount: 0, // ← add
  setCartCount: () => {}, // ← add
});

export function usePOSContext() {
  return useContext(POSContext);
}

export function POSProvider({ children }: { children: React.ReactNode }) {
  const { activeStoreId } = useStoreScope();
  const { session } = useAuthStore();
  const axios = useAxiosAuth();
  const [locationId, setLocationId] = useState<string | null>(null);
  const [cartCount, setCartCount] = useState(0);
  const { data: locations = [], isLoading: isLoadingLocations } = useQuery({
    queryKey: ["store-locations", activeStoreId],
    enabled: !!session?.backendTokens?.accessToken && !!activeStoreId,
    queryFn: async () => {
      const res = await axios.get(`/api/inventory/locations`, {
        params: { storeId: activeStoreId },
      });
      const raw = (res.data.data ?? res.data) as {
        id: string;
        name: string;
        type: string;
        isActive: boolean;
      }[];
      return raw
        .filter((l) => l.isActive)
        .map((l) => ({ locationId: l.id, name: l.name, type: l.type }));
    },
  });

  // Auto-select first location
  if (locations.length > 0 && !locationId) {
    setLocationId(locations[0].locationId);
  }

  return (
    <POSContext.Provider
      value={{
        locationId,
        setLocationId,
        locations,
        isLoadingLocations,
        cartCount,
        setCartCount,
      }}
    >
      {children}
    </POSContext.Provider>
  );
}
