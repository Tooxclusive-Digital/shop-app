import { useEffect, useRef } from "react";
import { Platform } from "react-native";
import * as Notifications from "expo-notifications";
import * as Device from "expo-device";
import Constants from "expo-constants";
import { router } from "expo-router";
import { useQueryClient } from "@tanstack/react-query";
import useAxiosAuth from "./use-axios-auth";
import { useAuthStore } from "../store/auth-store";
import { useGetUnreadCount } from "@/features/notifications/hooks/use-notifications";
import { openWebOnlyNotification } from "@/features/notifications/lib/web-only-link";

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
  const appointmentId = data.appointmentId as string | undefined;

  // Follow-ups is web-only: its notifications open the admin.
  if (openWebOnlyNotification(data.type, data)) return;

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
    case "transfer_requested":
    case "transfer_declined":
    case "transfer_dispatched":
    case "transfer_received_short":
      if (data.transferId) {
        router.push(`/(screens)/inventory/transfers/${data.transferId}` as any);
      } else {
        router.push("/(screens)/inventory/transfers" as any);
      }
      return;
    case "new_booking_request":
    case "new_booking":
    case "booking_cancelled":
    case "deposit_received":
      if (appointmentId)
        router.push(`/(screens)/bookings/${appointmentId}` as any);
      return;
    default:
      // Unknown type — the notifications list is always a safe landing
      // spot rather than swallowing the tap entirely.
      router.push("/(screens)/notifications" as any);
  }
}

async function getPushToken(): Promise<string | null> {
  // No push on the web: the web build is for trying the app in a browser,
  // and a browser asking to send notifications the moment it opens is the
  // wrong start.
  if (Platform.OS === "web") return null;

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

  // Keeps the home-screen app icon badge in sync with real unread count.
  // shouldSetBadge in the notification handler above only affects a
  // notification arriving while the app is foregrounded — it does
  // nothing for the badge shown while the app is closed/backgrounded,
  // which is what setBadgeCountAsync actually controls.
  const { data: unreadCount } = useGetUnreadCount();
  useEffect(() => {
    if (!isAuthed) return;
    Notifications.setBadgeCountAsync(unreadCount?.count ?? 0).catch(() => {});
  }, [isAuthed, unreadCount?.count]);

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

        // getExpoPushTokenAsync above already registered this token with
        // Expo's push service — it's live and deliverable right now,
        // independent of whether this save succeeds. A failure here
        // silently leaves that gap (a device that can receive push but
        // has no backend record of it), so it's worth one retry rather
        // than giving up on the first transient blip (e.g. a token
        // refresh race in useAxiosAuth right at sign-in).
        const save = () =>
          axios.post("/api/notifications/device-tokens", {
            token,
            platform: Platform.OS,
          });

        try {
          await save();
        } catch {
          if (cancelled) return;
          await new Promise((resolve) => setTimeout(resolve, 2000));
          if (cancelled) return;
          try {
            await save();
          } catch (secondErr) {
            console.warn(
              "[usePushNotifications] Failed to save device token after retry:",
              secondErr,
            );
            return;
          }
        }
        registeredToken.current = token;
      } catch (err) {
        // Push is an enhancement — a merchant who can't register still
        // gets every notification in-app. This only catches failures
        // before the save attempt (permission/channel setup/getting the
        // token itself) — save failures are logged above instead.
        console.warn("[usePushNotifications] Registration failed:", err);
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
  // Clear the icon badge on sign-out — otherwise a stale unread count
  // from this user lingers on the icon for whoever signs in next (or
  // no one, if the device goes idle on the sign-in screen).
  await Notifications.setBadgeCountAsync(0).catch(() => {});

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
