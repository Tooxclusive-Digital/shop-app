import { Pressable, StyleSheet, Text, View } from "react-native";
import { Colors } from "@/shared/constants/colors";
import { Fonts } from "@/shared/constants/fonts";
import { useAuthStore } from "@/shared/store/auth-store";
import { IS_DEMO } from "../is-demo";
import { startFree } from "../start-free";

/**
 * Across the top of every screen in the demo, as in the desktop demo: whose
 * store this is, that nothing here lasts, and the way to a store of your
 * own (on a phone, the app: see startFree). The brand colour with a clean
 * white button. Not dismissible: someone who forgets they're in the demo
 * shouldn't think their changes are kept.
 */
export function DemoBar() {
  const signedIn = useAuthStore((s) => s.status === "authenticated");
  if (!IS_DEMO || !signedIn) return null;

  return (
    <View style={styles.bar}>
      <View style={styles.copy}>
        <Text style={styles.title} numberOfLines={1}>
          Ìtura is a demo store
        </Text>
        <Text style={styles.text} numberOfLines={1}>
          Try anything. It resets overnight.
        </Text>
      </View>
      <Pressable
        accessibilityRole="link"
        onPress={startFree}
        style={({ pressed }) => [styles.button, pressed && styles.pressed]}
      >
        <Text style={styles.buttonText}>Start free</Text>
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  bar: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    paddingHorizontal: 16,
    paddingVertical: 8,
    backgroundColor: Colors.primary,
  },
  copy: { flex: 1, minWidth: 0 },
  title: {
    fontFamily: Fonts.semiBold,
    fontWeight: "600",
    fontSize: 13,
    lineHeight: 18,
    color: "#ffffff",
  },
  text: {
    fontFamily: Fonts.regular,
    fontSize: 12,
    lineHeight: 16,
    color: "rgba(255,255,255,0.8)",
  },
  button: {
    height: 32,
    paddingHorizontal: 12,
    borderRadius: 8,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "#ffffff",
  },
  pressed: { opacity: 0.85 },
  buttonText: {
    fontFamily: Fonts.semiBold,
    fontWeight: "600",
    fontSize: 13,
    color: Colors.primary,
  },
});
