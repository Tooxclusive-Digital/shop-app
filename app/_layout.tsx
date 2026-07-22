import {
  useFonts,
  PlusJakartaSans_400Regular,
  PlusJakartaSans_500Medium,
  PlusJakartaSans_600SemiBold,
  PlusJakartaSans_700Bold,
  PlusJakartaSans_800ExtraBold,
} from "@expo-google-fonts/plus-jakarta-sans";
import { Redirect, Stack } from "expo-router";
import * as SplashScreen from "expo-splash-screen";
import { StatusBar } from "expo-status-bar";
import { useEffect } from "react";
import "react-native-reanimated";
import { QueryClient } from "@tanstack/react-query";
import { PersistQueryClientProvider } from "@tanstack/react-query-persist-client";
import { createAsyncStoragePersister } from "@tanstack/query-async-storage-persister";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { GestureHandlerRootView } from "react-native-gesture-handler";
import { useAuthStore } from "@/shared/store/auth-store";
import { StoreScopeProvider } from "@/shared/providers/store-scope-provider";
import { SafeAreaProvider } from "react-native-safe-area-context";
import { SubscriptionGate } from "@/features/subscriptions/ui/subscription-gate";

export { ErrorBoundary } from "expo-router";

export const unstable_settings = {
  initialRouteName: "(auth)",
};

SplashScreen.preventAutoHideAsync();

// Cached data stays useful for a day — screens render instantly from the
// last sync while fresh data loads behind them, instead of spinners on
// every open or flaky connection.
const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      gcTime: 24 * 60 * 60 * 1000,
    },
  },
});

const queryPersister = createAsyncStoragePersister({
  storage: AsyncStorage,
  key: "salescenta-admin-query-cache",
  throttleTime: 2000,
});

export default function RootLayout() {
  const [loaded, error] = useFonts({
    PlusJakartaSans_400Regular,
    PlusJakartaSans_500Medium,
    PlusJakartaSans_600SemiBold,
    PlusJakartaSans_700Bold,
    PlusJakartaSans_800ExtraBold,
  });

  const { hydrate, status } = useAuthStore();

  useEffect(() => {
    if (error) throw error;
  }, [error]);

  useEffect(() => {
    (async () => {
      await hydrate();
    })();
  }, []);

  useEffect(() => {
    if (loaded && status !== "loading") {
      SplashScreen.hideAsync();
    }
  }, [loaded, status]);

  // Wipe every cached query on sign-out — otherwise the next login on
  // this device (e.g. a different staff member) briefly sees the previous
  // user's stores/products/customers out of the React Query cache.
  useEffect(() => {
    if (status === "unauthenticated") {
      queryClient.clear();
    }
  }, [status]);

  if (!loaded || status === "loading") return null;

  return (
    <GestureHandlerRootView style={{ flex: 1 }}>
      <StatusBar style="dark" />
      <SafeAreaProvider>
        <PersistQueryClientProvider
          client={queryClient}
          persistOptions={{
            persister: queryPersister,
            maxAge: 24 * 60 * 60 * 1000,
            buster: "v1",
          }}
        >
          <StoreScopeProvider>
            <Stack screenOptions={{ headerShown: false }}>
              <Stack.Screen name="(tabs)" />
              <Stack.Screen name="(screens)" />
              <Stack.Screen name="(auth)" />
            </Stack>
            {status === "unauthenticated" && (
              <Redirect href="/(auth)/welcome" />
            )}
            {status === "token_expired" && (
              <Redirect href="/(auth)/biometric" />
            )}
            {status === "authenticated" && <Redirect href="/(tabs)" />}
            {status === "authenticated" && <SubscriptionGate />}
          </StoreScopeProvider>
        </PersistQueryClientProvider>
      </SafeAreaProvider>
    </GestureHandlerRootView>
  );
}
