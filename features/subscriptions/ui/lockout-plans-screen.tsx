import { View, Text, Alert, StyleSheet } from "react-native";
import { Feather } from "@expo/vector-icons";
import { SafeAreaView, useSafeAreaInsets } from "react-native-safe-area-context";
import { useRouter } from "expo-router";
import { Colors } from "@/shared/constants/colors";
import { useAuthStore } from "@/shared/store/auth-store";
import { useContentWidth } from "@/shared/ui/content-container";
import { PlansScreenInner } from "./plans-screen";
import { KeyboardAwareScrollView } from "@/shared/ui/keyboard-aware-scroll-view";

// Shared body for every hard, company-wide lockout destination (trial
// ended, lapsed self-serve subscription) — same plan picker, same escape
// hatch, different copy. Deliberately not wrapped in PermissionScreenGate
// the way the ordinary /billing/plans route is: a hard lockout must stay
// reachable by whichever teammate happens to be logged in, not just
// whoever holds credits.manage — a staff member with no billing
// permission still needs to see what's blocking the app and be able to
// sign out, even if only the account owner can actually act on the plan
// picker underneath (its own upgrade action still requires the role that
// can complete checkout, same as PlansScreenInner's own mutations).
export function LockoutPlansScreen({
  headerTitle,
  icon,
  title,
  subtitle,
}: {
  headerTitle: string;
  icon: keyof typeof Feather.glyphMap;
  title: string;
  subtitle: string;
}) {
  const insets = useSafeAreaInsets();
  const contentWidth = useContentWidth();
  const router = useRouter();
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

  return (
    <SafeAreaView style={styles.safe} edges={["top"]}>
      <View style={[styles.contentColumn, contentWidth]}>
        <View style={styles.header}>
          <Text style={styles.headerTitle}>{headerTitle}</Text>
          <Text style={styles.signOutLink} onPress={handleSignOut}>
            Sign out
          </Text>
        </View>

        <KeyboardAwareScrollView
          contentContainerStyle={[
            styles.content,
            { paddingBottom: insets.bottom + 24 },
          ]}
          showsVerticalScrollIndicator={false}
        >
          <View style={styles.iconWrap}>
            <Feather name={icon} size={26} color={Colors.foregroundMuted} />
          </View>
          <Text style={styles.title}>{title}</Text>
          <Text style={styles.subtitle}>{subtitle}</Text>

          <PlansScreenInner embedded />
        </KeyboardAwareScrollView>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: Colors.background },
  contentColumn: { flex: 1 },
  header: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: Colors.borderFaint,
  },
  headerTitle: { fontSize: 17, fontWeight: "600", color: Colors.foreground },
  signOutLink: { fontSize: 14, fontWeight: "600", color: Colors.error },
  content: { paddingHorizontal: 16, paddingTop: 24, alignItems: "center" },
  iconWrap: {
    width: 56,
    height: 56,
    borderRadius: 28,
    backgroundColor: Colors.muted,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 12,
  },
  title: {
    fontSize: 20,
    fontWeight: "700",
    color: Colors.foreground,
    textAlign: "center",
  },
  subtitle: {
    fontSize: 13,
    color: Colors.foregroundMuted,
    textAlign: "center",
    marginTop: 6,
    marginBottom: 8,
    maxWidth: 320,
  },
});
