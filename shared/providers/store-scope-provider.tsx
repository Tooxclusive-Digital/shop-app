import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { useQueryClient } from "@tanstack/react-query";
import { useAuthStore } from "@/shared/store/auth-store";
import { useStores } from "../hooks/use-stores";

type StoreScope = {
  activeStoreId: string | null;
  setActiveStoreId: (id: string | null) => void;
  switching: boolean;
  /** The active store's configured currency (stores.defaultCurrency),
   * e.g. "GBP", "NGN" — falls back to "NGN" until stores have loaded or
   * if the active store somehow isn't in the accessible-stores list. */
  activeStoreCurrency: string;
};

const StoreScopeContext = createContext<StoreScope | null>(null);

function buildStorageKey(userKey: string) {
  return `activeStoreId:${userKey}`;
}

export function StoreScopeProvider({
  children,
}: {
  children: React.ReactNode;
}) {
  const { session, status } = useAuthStore();
  const { stores } = useStores();
  const queryClient = useQueryClient();

  const [activeStoreId, setActiveStoreIdRaw] = useState<string | null>(null);
  const [switching, setSwitching] = useState(false);
  const lastUserKeyRef = useRef<string | null>(null);

  // Bootstrap active store
  useEffect(() => {
    if (status !== "authenticated" || !session) {
      setActiveStoreIdRaw(null);
      lastUserKeyRef.current = null;
      return;
    }

    const userKey = session.user?.id ?? session.user?.email ?? null;
    if (!userKey) return;

    lastUserKeyRef.current = userKey;
    const storageKey = buildStorageKey(userKey);

    // Guard against overlapping invocations (e.g. this effect re-running
    // right after setup creates the first store): without this, an older
    // AsyncStorage.getItem() call that resolves after a newer one can
    // overwrite activeStoreId back to a stale/null value.
    let cancelled = false;

    AsyncStorage.getItem(storageKey).then((stored) => {
      if (cancelled) return;

      const storeIds = new Set(stores.map((s) => s.id));
      const storedIsValid = stored && storeIds.has(stored);
      const nextId = storedIsValid
        ? stored
        : stores.length > 0
          ? stores[0].id
          : null;

      setActiveStoreIdRaw((prev) => (prev === nextId ? prev : nextId));
    });

    return () => {
      cancelled = true;
    };
  }, [session, status, stores]);

  // Persist active store
  useEffect(() => {
    if (status !== "authenticated" || !session) return;
    const userKey = session.user?.id ?? session.user?.email ?? null;
    if (!userKey) return;

    // Only ever saves a store. Null is also the state at start-up, before
    // the store list has loaded; removing the saved choice then meant the
    // bootstrap found nothing and fell back to the first store in the
    // list. Clearing it on purpose goes through setActiveStoreId(null).
    if (activeStoreId) {
      AsyncStorage.setItem(buildStorageKey(userKey), activeStoreId);
    }
  }, [activeStoreId, session, status]);

  const setActiveStoreId = useCallback(
    async (id: string | null) => {
      if (id === activeStoreId) return;
      setSwitching(true);
      // Saved first: the refetch below can change the store list (a store
      // just created), which re-runs the bootstrap above, and that reads
      // storage. Saved only afterwards, it found the old store and
      // switched straight back.
      const userKey = session?.user?.id ?? session?.user?.email ?? null;
      if (userKey) {
        const storageKey = buildStorageKey(userKey);
        if (id) await AsyncStorage.setItem(storageKey, id);
        else await AsyncStorage.removeItem(storageKey);
      }
      setActiveStoreIdRaw(id);
      await queryClient.invalidateQueries();
      setSwitching(false);
    },
    [activeStoreId, queryClient, session],
  );

  const activeStoreCurrency = useMemo(
    () =>
      stores.find((s) => s.id === activeStoreId)?.defaultCurrency ?? "NGN",
    [stores, activeStoreId],
  );

  const value = useMemo(
    () => ({
      activeStoreId,
      setActiveStoreId,
      switching,
      activeStoreCurrency,
    }),
    [activeStoreId, setActiveStoreId, switching, activeStoreCurrency],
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
