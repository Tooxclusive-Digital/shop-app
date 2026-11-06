import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from "react";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { useQueryClient } from "@tanstack/react-query";
import { useAuthStore } from "@/shared/store/auth-store";
import { useStores } from "../hooks/use-stores";
import useAxiosAuth from "../hooks/use-axios-auth";
import {
  MY_LOCATIONS_KEY,
  saveCurrentLocation,
  useMyLocations,
  type MyLocations,
  type PersonLocation,
} from "../hooks/use-my-locations";

type StoreScope = {
  activeStoreId: string | null;
  setActiveStoreId: (id: string | null) => void;
  switching: boolean;
  /** The active store's configured currency (stores.defaultCurrency),
   * e.g. "GBP", "NGN" — falls back to "NGN" until stores have loaded or
   * if the active store somehow isn't in the accessible-stores list. */
  activeStoreCurrency: string;

  /** Every location the person works at, across their stores (all of
   * their stores' locations with locations.all). */
  myLocations: PersonLocation[];
  /** Their locations in the active store. */
  storeLocations: PersonLocation[];
  /** Where they're working, when that's in the active store. */
  currentLocation: PersonLocation | null;
  /** Moves them to one of their locations, switching store if needed.
   * Saved on their account, so it follows them to the admin. */
  setCurrentLocationId: (id: string) => void;
  /** Their role works at every location (locations.all). */
  allLocations: boolean;
  locationsLoading: boolean;
};

const StoreScopeContext = createContext<StoreScope | null>(null);

function buildStorageKey(userKey: string) {
  return `activeStoreId:${userKey}`;
}

type Keyed = { userKey: string; storeId: string | null };

/**
 * The store and location the app works in, as admin's provider (#162).
 * The active store is, in order:
 * 1. the one picked in the switcher this session;
 * 2. the store of where the person is working, from their account
 *    (`GET /api/auth/my-locations`), so a location picked in the admin
 *    follows them here;
 * 3. the store last used on this phone, until their locations load (and
 *    offline);
 * 4. their first store.
 * Switching store moves them to one of their locations there, and
 * switching location moves the store with it. See
 * docs/location-access/plan.md.
 */
export function StoreScopeProvider({
  children,
}: {
  children: React.ReactNode;
}) {
  const { session, status } = useAuthStore();
  const { stores } = useStores();
  const {
    data: mine,
    isError: locationsFailed,
    isLoading: locationsLoading,
  } = useMyLocations();
  const axios = useAxiosAuth();
  const queryClient = useQueryClient();

  const userKey: string | null =
    status === "authenticated" && session
      ? (session.user?.id ?? session.user?.email ?? null)
      : null;

  const [chosen, setChosen] = useState<Keyed | null>(null);
  const [stored, setStored] = useState<Keyed | null>(null);
  const [switching, setSwitching] = useState(false);

  // The store last used on this phone, read once per person.
  useEffect(() => {
    if (!userKey) return;
    let cancelled = false;
    AsyncStorage.getItem(buildStorageKey(userKey)).then((storeId) => {
      if (!cancelled) setStored({ userKey, storeId });
    });
    return () => {
      cancelled = true;
    };
  }, [userKey]);

  const myLocations = useMemo(() => mine?.locations ?? [], [mine]);
  const currentLocationId = mine?.currentLocationId ?? null;

  const activeStoreId = useMemo(() => {
    if (!userKey || stores.length === 0) return null;
    const storeIds = new Set(stores.map((s) => s.id));
    const valid = (k: Keyed | null) =>
      k && k.userKey === userKey && k.storeId && storeIds.has(k.storeId)
        ? k.storeId
        : null;

    const picked = valid(chosen);
    if (picked) return picked;

    const working = myLocations.find((l) => l.id === currentLocationId);
    if (working && storeIds.has(working.storeId)) return working.storeId;

    const onThisPhone = valid(stored);
    if (onThisPhone) return onThisPhone;

    // Not knowing yet isn't an answer: wait for the phone's saved store
    // and the person's locations before falling back to the first store.
    if (stored?.userKey !== userKey) return null;
    if (!mine && !locationsFailed && locationsLoading) return null;
    return stores[0].id;
  }, [
    userKey,
    stores,
    chosen,
    stored,
    myLocations,
    currentLocationId,
    mine,
    locationsFailed,
    locationsLoading,
  ]);

  // Remember it on this phone, for the next cold start or offline.
  useEffect(() => {
    if (userKey && activeStoreId) {
      AsyncStorage.setItem(buildStorageKey(userKey), activeStoreId);
    }
  }, [userKey, activeStoreId]);

  const persistLocation = useCallback(
    async (id: string) => {
      try {
        const saved = await saveCurrentLocation(axios, id);
        queryClient.setQueryData<MyLocations>(MY_LOCATIONS_KEY, saved);
      } catch {
        // Offline or refused: the app still works in the chosen store;
        // the account keeps its old location.
      }
    },
    [axios, queryClient],
  );

  const switchStore = useCallback(
    async (id: string | null, locationId?: string) => {
      setSwitching(true);
      if (userKey) {
        setChosen({ userKey, storeId: id });
        if (id) await AsyncStorage.setItem(buildStorageKey(userKey), id);
      }

      // Move to one of their locations in that store: the one asked for,
      // else where they already are, else home, else the first. A store
      // made a moment ago isn't in the cached list yet, so ask again.
      let pool = myLocations;
      if (id && !pool.some((l) => l.storeId === id)) {
        await queryClient.refetchQueries({ queryKey: MY_LOCATIONS_KEY });
        pool =
          queryClient.getQueryData<MyLocations>(MY_LOCATIONS_KEY)?.locations ??
          pool;
      }
      const inStore = pool.filter((l) => l.storeId === id);
      const next =
        (locationId && inStore.find((l) => l.id === locationId)) ||
        inStore.find((l) => l.id === currentLocationId) ||
        inStore.find((l) => l.isHome) ||
        inStore[0];
      if (next && next.id !== currentLocationId) await persistLocation(next.id);

      await queryClient.invalidateQueries({
        predicate: (q) => q.queryKey[0] !== MY_LOCATIONS_KEY[0],
      });
      setSwitching(false);
    },
    [userKey, myLocations, currentLocationId, persistLocation, queryClient],
  );

  const setActiveStoreId = useCallback(
    (id: string | null) => {
      if (id === activeStoreId) return;
      void switchStore(id);
    },
    [activeStoreId, switchStore],
  );

  const setCurrentLocationId = useCallback(
    (id: string) => {
      const target = myLocations.find((l) => l.id === id);
      if (!target || id === currentLocationId) return;
      if (target.storeId !== activeStoreId) {
        void switchStore(target.storeId, id);
        return;
      }
      void (async () => {
        await persistLocation(id);
        await queryClient.invalidateQueries({
          predicate: (q) => q.queryKey[0] !== MY_LOCATIONS_KEY[0],
        });
      })();
    },
    [
      myLocations,
      currentLocationId,
      activeStoreId,
      switchStore,
      persistLocation,
      queryClient,
    ],
  );

  const activeStoreCurrency = useMemo(
    () =>
      stores.find((s) => s.id === activeStoreId)?.defaultCurrency ?? "NGN",
    [stores, activeStoreId],
  );

  const storeLocations = useMemo(
    () => myLocations.filter((l) => l.storeId === activeStoreId),
    [myLocations, activeStoreId],
  );

  const currentLocation = useMemo(
    () => storeLocations.find((l) => l.id === currentLocationId) ?? null,
    [storeLocations, currentLocationId],
  );

  const value = useMemo(
    () => ({
      activeStoreId,
      setActiveStoreId,
      switching,
      activeStoreCurrency,
      myLocations,
      storeLocations,
      currentLocation,
      setCurrentLocationId,
      // Locations that didn't load mustn't lock anyone out of every
      // location: the backend still checks what they act on.
      allLocations: mine ? mine.allLocations : locationsFailed,
      locationsLoading,
    }),
    [
      activeStoreId,
      setActiveStoreId,
      switching,
      activeStoreCurrency,
      myLocations,
      storeLocations,
      currentLocation,
      setCurrentLocationId,
      mine,
      locationsFailed,
      locationsLoading,
    ],
  );

  return (
    <StoreScopeContext.Provider value={value}>
      {children}
    </StoreScopeContext.Provider>
  );
}

export function useStoreScope() {
  const ctx = useContext(StoreScopeContext);
  if (!ctx)
    throw new Error("useStoreScope must be used within StoreScopeProvider");
  return ctx;
}
