// features/subscriptions/ui/subscription-gate.tsx
import { View, Text, StyleSheet, TouchableOpacity, Alert } from "react-native";
import { useRouter, useSegments } from "expo-router";
import { Feather } from "@expo/vector-icons";
import { SafeAreaView } from "react-native-safe-area-context";
import { Colors } from "@/shared/constants/colors";
import { useAuthStore } from "@/shared/store/auth-store";
import { useMySubscription } from "../hooks/use-my-subscription";
import { isSubscriptionUsable } from "../config/plan-features.map";

/**
 * App-wide lock overlay: renders on top of the whole app (as a sibling of
 * the root Stack, not a wrapper) when the company's subscription is
 * expired/past its grace period. Unlike PlanGate/PlanScreenGate (which gate
 * individual plan-tier features), this ignores plan tier entirely and only
 * checks subscription status — the mobile equivalent of "your account is
 * suspended," not "upgrade to unlock X."
 *
 * The Stack keeps rendering underneath so /(screens)/billing stays
 * navigable — this is an overlay, not a replacement. Mount as a sibling of
 * <Stack>, only once authenticated — see app/_layout.tsx.
 */
export function SubscriptionGate() {
  // /subscriptions/me is open to every role; billing-summary needs
  // credits.read and would 403 for staff, falsely showing "suspended".
  const { data, isLoading, isError } = useMySubscription();
  const router = useRouter();
  const segments = useSegments();
  const { signOut } = useAuthStore();

  const handleSignOut = () => {
    Alert.alert("Sign out", "Are you sure you want to sign out?", [
      { text: "Cancel", style: "cancel" },
      {
        text: "Sign out",
        style: "destructive",
        onPress: async () => {
          await signOut();
          router.replace("/(auth)/login");
        },
      },
    ]);
  };

  // Don't block on the first render while billing summary is loading —
  // avoids a flash of the lock screen on every app open.
  // Never lock on a failed check (network blip, etc.) — a false
  // "suspended" screen is worse than a delayed one.
  if (isLoading || isError) return null;

  if (isSubscriptionUsable(data)) return null;

  // Let the merchant actually reach and use the billing screen —
  // otherwise "Go to billing" would push a route the overlay immediately
  // covers again, making it impossible to renew.
  const onBillingScreen = segments.includes("billing" as never);
  if (onBillingScreen) return null;

  return (
    <SafeAreaView style={[StyleSheet.absoluteFill, styles.safeArea]}>
      <View style={styles.center}>
        <View style={styles.iconWrap}>
          <Feather name="lock" size={26} color={Colors.error} />
        </View>
        <Text style={styles.title}>Your account is suspended</Text>
        <Text style={styles.subtitle}>
          Your subscription has lapsed. Renew now to restore access to your
          dashboard.
        </Text>
        <TouchableOpacity
          style={styles.button}
          onPress={() => router.push("/(screens)/billing" as any)}
          activeOpacity={0.8}
        >
          <Text style={styles.buttonText}>Go to billing</Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={styles.signOutButton}
          onPress={handleSignOut}
          activeOpacity={0.7}
        >
          <Text style={styles.signOutText}>Sign out</Text>
        </TouchableOpacity>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: { flex: 1, backgroundColor: Colors.background },
  center: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    padding: 32,
    gap: 8,
  },
  iconWrap: {
    width: 56,
    height: 56,
    borderRadius: 28,
    borderWidth: 1,
    borderColor: Colors.border,
    backgroundColor: Colors.card,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 8,
  },
  title: {
    fontSize: 18,
    fontWeight: "700",
    color: Colors.foreground,
    textAlign: "center",
  },
  subtitle: {
    fontSize: 14,
    color: Colors.foregroundMuted,
    textAlign: "center",
    lineHeight: 20,
    marginTop: 2,
  },
  button: {
    marginTop: 16,
    backgroundColor: Colors.primary,
    paddingHorizontal: 24,
    paddingVertical: 12,
    borderRadius: 10,
  },
  buttonText: {
    color: "#ffffff",
    fontSize: 15,
    fontWeight: "600",
  },
  signOutButton: {
    marginTop: 12,
    paddingHorizontal: 24,
    paddingVertical: 10,
  },
  signOutText: {
    color: Colors.foregroundMuted,
    fontSize: 14,
    fontWeight: "600",
  },
});
