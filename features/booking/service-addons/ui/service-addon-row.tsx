import { View, Text, Pressable, StyleSheet } from "react-native";
import { Feather } from "@expo/vector-icons";
import { Colors } from "@/shared/constants/colors";
import { useFormatMoney } from "@/shared/hooks/use-format-money";
import type { ServiceAddon } from "../types/service-addon.type";

type Props = {
  addon: ServiceAddon;
  onPress: () => void;
};

export function ServiceAddonRow({ addon, onPress }: Props) {
  const { fromMinor } = useFormatMoney();

  return (
    <Pressable
      style={({ pressed }) => [styles.row, pressed && styles.pressed]}
      onPress={onPress}
    >
      <View style={styles.iconWrap}>
        <Feather name="plus-circle" size={16} color={Colors.subtle} />
      </View>

      <View style={styles.info}>
        <View style={styles.topRow}>
          <Text style={styles.name} numberOfLines={1}>
            {addon.name}
          </Text>
          <Text style={styles.price}>
            {fromMinor(addon.priceMinor, addon.currency)}
          </Text>
        </View>

        {addon.description && (
          <Text style={styles.desc} numberOfLines={1}>
            {addon.description}
          </Text>
        )}

        {!addon.isActive && (
          <View style={styles.badge}>
            <Text style={styles.badgeText}>Inactive</Text>
          </View>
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
  topRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 8,
  },
  name: { flex: 1, fontSize: 14, fontWeight: "500", color: Colors.foreground },
  price: { fontSize: 14, fontWeight: "600", color: Colors.foreground },
  desc: { fontSize: 12, color: Colors.foregroundMuted },
  badge: {
    alignSelf: "flex-start",
    marginTop: 2,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 6,
    backgroundColor: Colors.muted,
  },
  badgeText: { fontSize: 11, fontWeight: "600", color: Colors.foregroundMuted },
});
