// shared/ui/permission-screen-gate.tsx
import { View, Text, Pressable, StyleSheet } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { router } from "expo-router";
import { Feather } from "@expo/vector-icons";
import { Colors } from "@/shared/constants/colors";
import { HeaderWash } from "@/shared/ui/header-wash";
import { useAuthPermissions } from "@/shared/hooks/use-auth-permissions";

type Props = {
  /** User needs at least one of these keys to see the screen. */
  anyOf: string[];
  /** Human name shown in the locked state, e.g. "Products". */
  name: string;
  children: React.ReactNode;
};

/**
 * Keeps a tab/screen visible for every role but swaps the content for a
 * locked state when the user lacks read access — mirrors the admin, which
 * disables rather than hides. Backend still enforces on every request;
 * this is purely the friendlier front door.
 */
export function PermissionScreenGate({ anyOf, name, children }: Props) {
  const { permissions, status } = useAuthPermissions();

  // Don't flash the locked state while the session is still loading.
  if (status !== "authenticated") return <>{children}</>;

  const allowed = anyOf.some((p) => permissions.includes(p));
  if (allowed) return <>{children}</>;

  return (
    <SafeAreaView style={styles.safe} edges={["top"]}>
      <HeaderWash />
      {/* Pushed screens have no tab bar to escape through — always give
          a way back so the lock state can't trap the user. */}
      {router.canGoBack() && (
        <Pressable
          style={styles.backBtn}
          onPress={() => router.back()}
          hitSlop={8}
          accessibilityRole="button"
          accessibilityLabel="Go back"
        >
          <Feather name="chevron-left" size={22} color={Colors.foreground} />
        </Pressable>
      )}
      <View style={styles.body}>
        <View style={styles.iconWrap}>
          <Feather name="lock" size={28} color={Colors.placeholder} />
        </View>
        <Text style={styles.title}>No access to {name}</Text>
        <Text style={styles.subtitle}>
          Your role doesn&apos;t include {name.toLowerCase()} access. Ask an
          admin to update your permissions if you need it.
        </Text>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: Colors.background },
  backBtn: {
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: Colors.card,
    alignItems: "center",
    justifyContent: "center",
    marginTop: 8,
    marginLeft: 16,
  },
  body: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 40,
    gap: 12,
  },
  iconWrap: {
    width: 64,
    height: 64,
    borderRadius: 32,
    backgroundColor: Colors.muted,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 4,
  },
  title: { fontSize: 17, fontWeight: "600", color: Colors.foreground },
  subtitle: {
    fontSize: 13,
    color: Colors.foregroundMuted,
    textAlign: "center",
    lineHeight: 19,
  },
});
