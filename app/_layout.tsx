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
import { useEffect } from "react";
import "react-native-reanimated";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { GestureHandlerRootView } from "react-native-gesture-handler";
import { useAuthStore } from "@/shared/store/auth-store";
import { StoreScopeProvider } from "@/shared/providers/store-scope-provider";
import { SafeAreaProvider } from "react-native-safe-area-context";
import { View } from "react-native";
import { OfflineBanner } from "@/shared/ui/offline-banner";
import { usePOSStore } from "@/shared/store/pos-store";

export { ErrorBoundary } from "expo-router";

export const unstable_settings = {
  initialRouteName: "(auth)",
};

SplashScreen.preventAutoHideAsync();

const queryClient = new QueryClient();

export default function RootLayout() {
  const [loaded, error] = useFonts({
    PlusJakartaSans_400Regular,
    PlusJakartaSans_500Medium,
    PlusJakartaSans_600SemiBold,
    PlusJakartaSans_700Bold,
    PlusJakartaSans_800ExtraBold,
  });

  const { hydrate, status } = useAuthStore();
  const { hydrate: hydrateMode } = usePOSStore();

  useEffect(() => {
    if (error) throw error;
  }, [error]);

  useEffect(() => {
    (async () => {
      await Promise.all([hydrate(), hydrateMode()]);
    })();
  }, []);

  useEffect(() => {
    if (loaded && status !== "loading") {
      SplashScreen.hideAsync();
    }
  }, [loaded, status]);

  if (!loaded || status === "loading") return null;

  return (
    <GestureHandlerRootView style={{ flex: 1 }}>
      <SafeAreaProvider>
        <QueryClientProvider client={queryClient}>
          <StoreScopeProvider>
            <View style={{ flex: 1 }}>
              <OfflineBanner />
              <Stack screenOptions={{ headerShown: false }}>
                <Stack.Screen name="(tabs)" />
                <Stack.Screen name="(screens)" />
                <Stack.Screen name="(pos)" />
                <Stack.Screen name="(auth)" />
              </Stack>
            </View>
            {status === "unauthenticated" && <Redirect href="/(auth)/login" />}
            {status === "token_expired" && (
              <Redirect href="/(auth)/biometric" />
            )}
            {status === "authenticated" && <Redirect href="/(tabs)" />}
          </StoreScopeProvider>
        </QueryClientProvider>
      </SafeAreaProvider>
    </GestureHandlerRootView>
  );
}
