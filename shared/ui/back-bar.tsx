import { View, Pressable, StyleSheet } from "react-native";
import { router } from "expo-router";
import { Feather } from "@expo/vector-icons";
import { Colors } from "@/shared/constants/colors";

/**
 * A record page's top bar on a white page: back on the left, an optional
 * ⋯ (or anything else) on the right. The page's own title sits under it,
 * large (redesign, 2026-11-06).
 */
export function BackBar({
  onBack,
  onMore,
  moreLabel = "More actions",
  right,
}: {
  onBack?: () => void;
  /** Shows a ⋯ button. */
  onMore?: () => void;
  moreLabel?: string;
  right?: React.ReactNode;
}) {
  return (
    <View style={styles.bar}>
      <Pressable
        style={styles.btn}
        hitSlop={8}
        onPress={onBack ?? (() => router.canGoBack() && router.back())}
        accessibilityRole="button"
        accessibilityLabel="Back"
      >
        <Feather name="arrow-left" size={22} color={Colors.foreground} />
      </Pressable>
      <View style={styles.right}>
        {right}
        {onMore ? (
          <Pressable
            style={styles.btn}
            hitSlop={8}
            onPress={onMore}
            accessibilityRole="button"
            accessibilityLabel={moreLabel}
          >
            <Feather
              name="more-horizontal"
              size={22}
              color={Colors.foreground}
            />
          </Pressable>
        ) : null}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  bar: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 8,
    height: 48,
  },
  right: { flexDirection: "row", alignItems: "center" },
  btn: {
    width: 44,
    height: 44,
    alignItems: "center",
    justifyContent: "center",
  },
});
