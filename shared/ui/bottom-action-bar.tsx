import {
  View,
  Text,
  Pressable,
  ActivityIndicator,
  StyleSheet,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Colors } from "@/shared/constants/colors";

type Action = {
  label: string;
  onPress: () => void;
  loading?: boolean;
  disabled?: boolean;
};

/**
 * A record page's main action, pinned under the content: one blue button,
 * and at most one plain secondary beside it. Everything else belongs in
 * the page's ⋯ menu (redesign, 2026-11-06). Render it after the scroll
 * view, inside the screen's flex column.
 */
export function BottomActionBar({
  primary,
  secondary,
}: {
  primary?: Action;
  secondary?: Action;
}) {
  const insets = useSafeAreaInsets();
  if (!primary && !secondary) return null;
  return (
    <View style={[styles.bar, { paddingBottom: Math.max(insets.bottom, 12) }]}>
      {primary ? (
        <Pressable
          onPress={primary.onPress}
          disabled={primary.disabled || primary.loading}
          accessibilityRole="button"
          accessibilityState={{ disabled: !!primary.disabled, busy: !!primary.loading }}
          style={({ pressed }) => [
            styles.button,
            styles.primary,
            (primary.disabled || primary.loading) && styles.disabled,
            pressed && styles.pressed,
          ]}
        >
          {primary.loading ? (
            <ActivityIndicator color="#fff" />
          ) : (
            <Text style={styles.primaryText} numberOfLines={1}>
              {primary.label}
            </Text>
          )}
        </Pressable>
      ) : null}
      {secondary ? (
        <Pressable
          onPress={secondary.onPress}
          disabled={secondary.disabled || secondary.loading}
          accessibilityRole="button"
          accessibilityState={{ disabled: !!secondary.disabled, busy: !!secondary.loading }}
          style={({ pressed }) => [
            styles.button,
            styles.secondary,
            !primary && styles.secondaryAlone,
            (secondary.disabled || secondary.loading) && styles.disabled,
            pressed && styles.pressed,
          ]}
        >
          {secondary.loading ? (
            <ActivityIndicator color={Colors.foreground} />
          ) : (
            <Text style={styles.secondaryText} numberOfLines={1}>
              {secondary.label}
            </Text>
          )}
        </Pressable>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  bar: {
    flexDirection: "row",
    gap: 10,
    paddingHorizontal: 16,
    paddingTop: 12,
    borderTopWidth: 1,
    borderTopColor: Colors.border,
    backgroundColor: Colors.background,
  },
  button: {
    height: 50,
    borderRadius: 12,
    alignItems: "center",
    justifyContent: "center",
  },
  primary: { flex: 1, backgroundColor: Colors.primary, paddingHorizontal: 16 },
  primaryText: { fontSize: 16, fontWeight: "600", color: "#fff" },
  secondary: {
    paddingHorizontal: 16,
    borderWidth: 1,
    borderColor: Colors.border,
    backgroundColor: Colors.background,
  },
  secondaryAlone: { flex: 1 },
  secondaryText: { fontSize: 15, fontWeight: "600", color: Colors.foreground },
  disabled: { opacity: 0.5 },
  pressed: { opacity: 0.8 },
});
