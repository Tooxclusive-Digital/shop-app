import { View, Text, StyleSheet } from "react-native";
import { Feather } from "@expo/vector-icons";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Colors } from "@/shared/constants/colors";
import { useNetworkStatus } from "@/shared/hooks/use-network-status";

// Mounted once at the root so any screen showing cached data (24h query
// persistence) is paired with a visible signal that it may be stale,
// instead of a merchant on bad signal silently looking at yesterday's
// stock/orders.
export function OfflineBanner() {
  const isOnline = useNetworkStatus();
  const insets = useSafeAreaInsets();

  if (isOnline) return null;

  return (
    <View style={[styles.banner, { paddingTop: insets.top + 6 }]}>
      <Feather name="wifi-off" size={13} color="#fff" />
      <Text style={styles.text}>You're offline — showing saved data</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  banner: {
    position: "absolute",
    top: 0,
    left: 0,
    right: 0,
    zIndex: 999,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 6,
    paddingBottom: 6,
    backgroundColor: Colors.warning,
  },
  text: { fontSize: 12, fontWeight: "600", color: "#fff" },
});
