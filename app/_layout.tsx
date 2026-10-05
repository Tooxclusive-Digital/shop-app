import {
  useFonts,
  PlusJakartaSans_400Regular,
  PlusJakartaSans_500Medium,
  PlusJakartaSans_600SemiBold,
  PlusJakartaSans_700Bold,
  PlusJakartaSans_800ExtraBold,
} from "@expo-google-fonts/plus-jakarta-sans";
import { Stack } from "expo-router";
import * as SplashScreen from "expo-splash-screen";
import { StatusBar } from "expo-status-bar";
import { useEffect } from "react";
import { Platform, View } from "react-native";
import "react-native-reanimated";
import { KeyboardProvider } from "react-native-keyboard-controller";
import { QueryClient } from "@tanstack/react-query";
import { PersistQueryClientProvider } from "@tanstack/react-query-persist-client";
import { createAsyncStoragePersister } from "@tanstack/query-async-storage-persister";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { GestureHandlerRootView } from "react-native-gesture-handler";
import { useAuthStore } from "@/shared/store/auth-store";
import { StoreScopeProvider } from "@/shared/providers/store-scope-provider";
import {
  SafeAreaProvider,
  useSafeAreaInsets,
} from "react-native-safe-area-context";
import { SubscriptionGate } from "@/features/subscriptions/ui/subscription-gate";
import { AuthRedirect } from "@/shared/navigation/auth-redirect";
import { OfflineBanner } from "@/shared/ui/offline-banner";
import { ScreenErrorBoundary } from "@/shared/ui/screen-error-boundary";
import { usePushNotifications } from "@/shared/hooks/use-push-notifications";
// Importing this starts the connectivity poller that drives React Query's
// onlineManager as a module-level side effect (see the file for why) —
// must run before any query fires, so it's imported here at the app root.
import "@/shared/hooks/use-network-status";
import { applyDefaultFont } from "@/shared/lib/apply-default-font";

// Plus Jakarta Sans is loaded below, but React Native doesn't inherit
// fontFamily — without this, only the handful of screens that set it
// explicitly would use it and the rest would fall back to the system font.
// Runs at module scope so the patch is in place before the first render.
applyDefaultFont();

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
      // Without this, every remount refetches even data that rarely
      // changes; 30s avoids redundant round-trips on quick tab flips while
      // still keeping a live storefront's data fresh.
      staleTime: 30 * 1000,
      // Default (3 retries, exponential backoff) means a dead connection
      // takes ~4x the axios timeout before an error can render. One retry
      // still tolerates a single flaky request without that multi-attempt
      // hang.
      retry: 1,
    },
  },
});

const queryPersister = createAsyncStoragePersister({
  storage: AsyncStorage,
  key: "salescenta-admin-query-cache",
  throttleTime: 2000,
});

// Renders nothing — exists so the push hook runs inside the query
// provider, which it needs for cache invalidation on incoming pushes.
function PushNotificationsBridge() {
  usePushNotifications();
  return null;
}

/**
 * Keeps every screen clear of the Android navigation bar.
 *
 * Expo draws edge-to-edge on Android and offers no way to turn it off,
 * so the app renders underneath the Back/Home/Recents strip — or the
 * gesture pill, which is a different height again. Ninety-odd screens
 * declare edges={["top"]} and reserve nothing at the bottom, so anything
 * pinned there sat under it.
 *
 * Applied once here rather than per screen: it is the same inset on every
 * one, and a screen added later gets it without anyone remembering.
 *
 * Android only. iOS reports a bottom inset for the home indicator too,
 * but screens there already sit above it — padding again would leave a
 * visible band under every screen.
 */
function NavBarInset({ children }: { children: React.ReactNode }) {
  const insets = useSafeAreaInsets();
  const bottom = Platform.OS === "android" ? insets.bottom : 0;
  return <View style={{ flex: 1, paddingBottom: bottom }}>{children}</View>;
}

export default function RootLayout() {
  const [loaded, error] = useFonts({
    PlusJakartaSans_400Regular,
    PlusJakartaSans_500Medium,
    PlusJakartaSans_600SemiBold,
    PlusJakartaSans_700Bold,
    PlusJakartaSans_800ExtraBold,
  });

  // Selectors, not the whole store: a token refresh replaces the session,
  // and re-rendering the root layout for it is wasted work at best.
  const hydrate = useAuthStore((s) => s.hydrate);
  const status = useAuthStore((s) => s.status);

  // A font that fails to load is not worth crashing over — text falls back
  // to the system font and everything still works. Throwing here sent the
  // whole app to the ErrorBoundary; worse, `loaded` never flips on error,
  // so without treating error as "ready" the splash screen never hides.
  const fontsReady = loaded || !!error;

  useEffect(() => {
    if (error) console.warn("Font loading failed, using system fonts:", error);
  }, [error]);

  useEffect(() => {
    (async () => {
      await hydrate();
    })();
  }, []);

  useEffect(() => {
    if (fontsReady && status !== "loading") {
      SplashScreen.hideAsync();
    }
  }, [fontsReady, status]);

  // Wipe every cached query on sign-out — otherwise the next login on
  // this device (e.g. a different staff member) briefly sees the previous
  // user's stores/products/customers out of the React Query cache.
  useEffect(() => {
    if (status === "unauthenticated") {
      queryClient.clear();
    }
  }, [status]);

  // Never return null here — an empty root render has no background, so
  // on a cold relaunch the frame between the native splash hiding and
  // the first real frame shows whatever's behind the app (black) instead
  // of a continuous white screen. Match the splash screen's own
  // backgroundColor (app.json) so the transition is invisible.
  if (!fontsReady || status === "loading") {
    return <View style={{ flex: 1, backgroundColor: "#ffffff" }} />;
  }

  return (
    <GestureHandlerRootView style={{ flex: 1 }}>
      <StatusBar style="dark" />
      {/* Wraps the whole tree so KeyboardAvoidingView works on Android.
          Expo draws edge-to-edge from SDK 54, which stops the OS
          resizing the window for the keyboard — so RN's own
          KeyboardAvoidingView had nothing to react to there and the
          keyboard simply covered the field. This reads the keyboard
          directly rather than relying on a window resize. */}
      <KeyboardProvider>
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
            <PushNotificationsBridge />
            <OfflineBanner />
            <ScreenErrorBoundary>
              <NavBarInset>
                <Stack screenOptions={{ headerShown: false }}>
                  <Stack.Screen name="(drawer)" />
                  <Stack.Screen name="(screens)" />
                  <Stack.Screen name="(auth)" />
                  {/* Deep-link landing for hosted checkout / OAuth returns
                      (Paystack, Stripe Connect, Google Calendar). */}
                  <Stack.Screen name="payment-callback" />
                </Stack>
              </NavBarInset>
            </ScreenErrorBoundary>
            {/* Signed out -> auth screens, owner mid-setup -> setup,
                otherwise the tabs; see AuthRedirect for why this isn't a
                pair of <Redirect>s any more. */}
            <AuthRedirect />
            {status === "authenticated" && <SubscriptionGate />}
          </StoreScopeProvider>
        </PersistQueryClientProvider>
      </SafeAreaProvider>
      </KeyboardProvider>
    </GestureHandlerRootView>
  );
}
