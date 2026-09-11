import { useEffect } from "react";
import { View, Text, ActivityIndicator, StyleSheet } from "react-native";
import { router } from "expo-router";
import { Colors } from "@/shared/constants/colors";

/**
 * Landing point for the `payment-callback` deep link.
 *
 * Every hosted checkout / OAuth flow in the app redirects here —
 * use-paystack-checkout.ts, use-stripe-connect.ts and
 * use-google-calendar-connection.ts all build their redirect URL from this
 * path. Until this route existed the deep link resolved to nothing, so a
 * returning merchant could land on a blank "unmatched route" screen.
 *
 * In the normal case nobody sees this: openAuthSessionAsync intercepts the
 * redirect and closes the sheet before the app ever navigates here, and the
 * caller resolves the payment itself. This route only renders when the
 * system hands the deep link to the app directly — a cold start from the
 * link, or a channel that opened the URL outside the auth session — where
 * the honest thing to do is send the merchant somewhere real rather than
 * leave them on a dead screen.
 *
 * It deliberately does NOT verify the payment: the reference isn't in scope
 * here, the initiating screen already verifies once its sheet closes, and
 * the backend's charge.success webhook settles the subscription server-side
 * regardless. Billing reads fresh state on mount, so redirecting there shows
 * the real outcome.
 */
export default function PaymentCallbackRoute() {
  useEffect(() => {
    const timer = setTimeout(() => {
      router.replace("/(screens)/billing");
    }, 400);
    return () => clearTimeout(timer);
  }, []);

  return (
    <View style={styles.container}>
      <ActivityIndicator color={Colors.primary} />
      <Text style={styles.text}>Finishing up…</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    gap: 12,
    backgroundColor: Colors.background,
  },
  text: { fontSize: 14, color: Colors.foregroundMuted },
});
