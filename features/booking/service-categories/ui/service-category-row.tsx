import { View, Text, Pressable, StyleSheet } from "react-native";
import { Feather } from "@expo/vector-icons";
import { Colors } from "@/shared/constants/colors";
import type { ServiceCategory } from "../types/service-category.type";

type Props = {
  category: ServiceCategory;
  onPress: () => void;
  trailing?: React.ReactNode;
  /** Rendered on the far left, outside the tap-to-edit area — e.g. a drag handle, kept away from trailing actions like delete. */
  leading?: React.ReactNode;
};

// Outer row is a plain View, not a Pressable — a raw onTouchStart drag
// handle nested inside a Pressable is unreliable, since the outer
// Pressable's own responder negotiation competes with and often wins
// over it. onPress is scoped to just the tappable inner section instead,
// leaving `leading`/`trailing` (rendered outside this inner Pressable)
// free of any competing responder.
export function ServiceCategoryRow({
  category,
  onPress,
  trailing,
  leading,
}: Props) {
  return (
    <View style={styles.row}>
      {leading}

      <Pressable
        style={({ pressed }) => [styles.tapArea, pressed && styles.pressed]}
        onPress={onPress}
      >
        <View style={styles.info}>
          <Text style={styles.name} numberOfLines={1}>
            {category.name}
          </Text>

          {!!category.description && (
            <Text style={styles.desc} numberOfLines={1}>
              {category.description}
            </Text>
          )}

          <Text style={styles.meta}>
            {category.serviceCount} service
            {category.serviceCount !== 1 ? "s" : ""}
          </Text>
        </View>

        <View style={styles.statusWrap}>
          <View
            style={[
              styles.statusBadge,
              {
                backgroundColor: category.isActive
                  ? Colors.paidBg
                  : Colors.muted,
              },
            ]}
          >
            <Text
              style={[
                styles.statusText,
                {
                  color: category.isActive
                    ? Colors.paidText
                    : Colors.placeholder,
                },
              ]}
            >
              {category.isActive ? "Active" : "Inactive"}
            </Text>
          </View>
        </View>
      </Pressable>

      <View style={styles.trailingCol}>
        {trailing ?? (
          <Feather name="chevron-right" size={18} color={Colors.subtle} />
        )}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 16,
    paddingVertical: 12,
    gap: 12,
  },
  tapArea: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
  },
  pressed: { backgroundColor: Colors.muted },
  info: { flex: 1, gap: 3 },
  statusWrap: { justifyContent: "center" },
  name: { fontSize: 14, fontWeight: "500", color: Colors.foreground },
  desc: { fontSize: 12, color: Colors.foregroundMuted },
  meta: { fontSize: 12, color: Colors.foregroundMuted },
  trailingCol: {
    alignItems: "flex-end",
    justifyContent: "center",
    gap: 8,
  },
  statusBadge: { paddingHorizontal: 8, paddingVertical: 3, borderRadius: 6 },
  statusText: { fontSize: 11, fontWeight: "600" },
});
