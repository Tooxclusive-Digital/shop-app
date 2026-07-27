import { useEffect, useRef } from "react";
import { Platform } from "react-native";
import * as Notifications from "expo-notifications";
import * as Device from "expo-device";
import Constants from "expo-constants";
import { router } from "expo-router";
import { useQueryClient } from "@tanstack/react-query";
import useAxiosAuth from "./use-axios-auth";
import { useAuthStore } from "../store/auth-store";

// Foreground behaviour. shouldShowAlert is deprecated in SDK 56 — banner
// and list are now specified separately.
Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowBanner: true,
    shouldShowList: true,
    shouldPlaySound: true,
    shouldSetBadge: true,
  }),
});

/**
 * Routes a tapped notification to the screen it's about. The backend
 * puts the originating entity ids in the payload (see
 * NotificationsService.create), so this mirrors the notification `type`
 * values defined in create-notification.type.ts.
 */
function routeFromNotificationData(data: Record<string, any> | undefined) {
  if (!data) return;

  const orderId = data.orderId as string | undefined;
  const quoteId = data.quoteId as string | undefined;

  switch (data.type) {
    case "new_order":
    case "payment_received":
    case "order_cancelled":
    case "order_fulfilled":
    case "dispatch_requested":
      if (orderId) router.push(`/(screens)/orders/${orderId}` as any);
      return;
    case "new_quote":
      if (quoteId) router.push(`/(screens)/quotes/${quoteId}` as any);
      return;
    case "low_stock":
      router.push("/(screens)/inventory" as any);
      return;
    default:
      // Unknown type — the notifications list is always a safe landing
      // spot rather than swallowing the tap entirely.
      router.push("/(screens)/notifications" as any);
  }
}

async function getPushToken(): Promise<string | null> {
  // iOS simulators have no APNs connection, so a token can never work
  // there. Android emulators running a Google Play system image DO
  // receive real FCM pushes, so they're allowed through — otherwise
  // there'd be no way to test push without physical hardware.
  if (!Device.isDevice && Platform.OS !== "android") return null;

  const existing = await Notifications.getPermissionsAsync();
  let status = existing.status;

  if (status !== "granted") {
    // Only ask if we haven't been permanently denied — re-asking after a
    // denial is a no-op that just burns the one prompt Android gives us.
    if (!existing.canAskAgain) return null;
    const requested = await Notifications.requestPermissionsAsync();
    status = requested.status;
  }

  if (status !== "granted") return null;

  const projectId =
    Constants.expoConfig?.extra?.eas?.projectId ??
    Constants.easConfig?.projectId;

  if (!projectId) return null;

  const { data } = await Notifications.getExpoPushTokenAsync({ projectId });
  return data;
}

/**
 * Registers this device for push once the user is signed in, and keeps
 * the in-app notification badge in sync while the app is open. Mounted
 * once at the app root.
 */
export function usePushNotifications() {
  const { session } = useAuthStore();
  const axios = useAxiosAuth();
  const qc = useQueryClient();
  const registeredToken = useRef<string | null>(null);

  const isAuthed = Boolean(session?.backendTokens?.accessToken);

  // Register the device token after sign-in.
  useEffect(() => {
    if (!isAuthed) return;

    let cancelled = false;

    (async () => {
      try {
        if (Platform.OS === "android") {
          // Android requires a channel before any notification will
          // display; without this they arrive silently.
          await Notifications.setNotificationChannelAsync("default", {
            name: "Default",
            importance: Notifications.AndroidImportance.DEFAULT,
          });
        }

        const token = await getPushToken();
        if (!token || cancelled || registeredToken.current === token) return;

        await axios.post("/api/notifications/device-tokens", {
          token,
          platform: Platform.OS,
        });
        registeredToken.current = token;
      } catch {
        // Push is an enhancement — a merchant who can't register still
        // gets every notification in-app.
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [isAuthed, axios]);

  // Refresh the badge/list when a notification arrives in the
  // foreground, and route to the relevant screen when one is tapped.
  useEffect(() => {
    const received = Notifications.addNotificationReceivedListener(() => {
      qc.invalidateQueries({ queryKey: ["notifications"] });
    });

    const responded = Notifications.addNotificationResponseReceivedListener(
      (response) => {
        qc.invalidateQueries({ queryKey: ["notifications"] });
        routeFromNotificationData(
          response.notification.request.content.data as Record<string, any>,
        );
      },
    );

    return () => {
      received.remove();
      responded.remove();
    };
  }, [qc]);
}

/**
 * Detaches this device from push. Called before sign-out and account
 * deletion so a logged-out device stops receiving another user's
 * notifications.
 */
export async function unregisterPushToken(
  axios: ReturnType<typeof useAxiosAuth>,
): Promise<void> {
  try {
    // Mirrors the guard in getPushToken — an Android emulator can hold a
    // real token, so it needs to be able to release it on sign-out too.
    if (!Device.isDevice && Platform.OS !== "android") return;
    const projectId =
      Constants.expoConfig?.extra?.eas?.projectId ??
      Constants.easConfig?.projectId;
    if (!projectId) return;

    const { status } = await Notifications.getPermissionsAsync();
    if (status !== "granted") return;

    const { data: token } = await Notifications.getExpoPushTokenAsync({
      projectId,
    });
    await axios.delete("/api/notifications/device-tokens", {
      data: { token },
    });
  } catch {
    // Best-effort: the token is also pruned server-side once Expo
    // reports it as unregistered.
  }
}
