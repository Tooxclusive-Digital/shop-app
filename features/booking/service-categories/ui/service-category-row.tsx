import { View, Text, Pressable, StyleSheet } from "react-native";
import { Feather } from "@expo/vector-icons";
import { Colors } from "@/shared/constants/colors";
import type { ServiceCategory } from "../types/service-category.type";

type Props = {
  category: ServiceCategory;
  onPress: () => void;
  trailing?: React.ReactNode;
};

export function ServiceCategoryRow({ category, onPress, trailing }: Props) {
  return (
    <Pressable
      style={({ pressed }) => [styles.row, pressed && styles.pressed]}
      onPress={onPress}
    >
      <View style={styles.iconWrap}>
        <Feather name="folder" size={16} color={Colors.subtle} />
      </View>

      <View style={styles.info}>
        <Text style={styles.name} numberOfLines={1}>
          {category.name}
        </Text>

        {category.description && (
          <Text style={styles.desc} numberOfLines={1}>
            {category.description}
          </Text>
        )}

        <Text style={styles.meta}>
          {category.serviceCount} service
          {category.serviceCount !== 1 ? "s" : ""}
        </Text>
      </View>

      <View style={styles.trailingCol}>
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

        {trailing ?? (
          <Feather name="chevron-right" size={18} color={Colors.subtle} />
        )}
      </View>
    </Pressable>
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
  pressed: { backgroundColor: Colors.muted },
  iconWrap: {
    width: 40,
    height: 40,
    borderRadius: 8,
    backgroundColor: Colors.muted,
    alignItems: "center",
    justifyContent: "center",
    flexShrink: 0,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  info: { flex: 1, gap: 3 },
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
