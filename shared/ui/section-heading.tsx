import {
  View,
  Text,
  Pressable,
  StyleSheet,
  type StyleProp,
  type ViewStyle,
} from "react-native";
import { Colors } from "@/shared/constants/colors";

/**
 * A group's heading on a flat page: sentence case, 15px, ink. Optionally
 * a link on the right ("Add", "Calendar") or any other small node (a
 * count, a total). Replaces the uppercase tracked labels (redesign,
 * 2026-11-06).
 */
export function SectionHeading({
  title,
  action,
  right,
  style,
}: {
  title: string;
  action?: { label: string; onPress: () => void };
  right?: React.ReactNode;
  style?: StyleProp<ViewStyle>;
}) {
  return (
    <View style={[styles.row, style]}>
      <Text style={styles.title} accessibilityRole="header">
        {title}
      </Text>
      {action ? (
        <Pressable onPress={action.onPress} hitSlop={10}>
          {({ pressed }) => (
            <Text style={[styles.action, pressed && styles.pressed]}>
              {action.label}
            </Text>
          )}
        </Pressable>
      ) : (
        right
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 12,
    minHeight: 24,
  },
  title: { fontSize: 15, fontWeight: "600", color: Colors.foreground },
  action: { fontSize: 14, fontWeight: "600", color: Colors.primary },
  pressed: { opacity: 0.6 },
});
