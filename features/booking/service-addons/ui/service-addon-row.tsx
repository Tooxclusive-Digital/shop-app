import { View, Text, Pressable, StyleSheet } from "react-native";
import { Colors } from "@/shared/constants/colors";
import { useFormatMoney } from "@/shared/hooks/use-format-money";
import type { ServiceAddon } from "../types/service-addon.type";

type Props = {
  addon: ServiceAddon;
  onPress: () => void;
  trailing?: React.ReactNode;
  /** Rendered on the far left, outside the tap-to-edit area — e.g. a drag handle. */
  leading?: React.ReactNode;
};

// Outer row is a plain View, not a Pressable — a raw onTouchStart drag
// handle nested inside a Pressable is unreliable, since the outer
// Pressable's own responder negotiation competes with and often wins
// over it. onPress is scoped to just the tappable inner section instead,
// leaving `leading`/`trailing` free of any competing responder.
export function ServiceAddonRow({ addon, onPress, trailing, leading }: Props) {
  const { fromMinor } = useFormatMoney();

  return (
    <View style={styles.row}>
      {leading}

      <Pressable
        style={({ pressed }) => [styles.tapArea, pressed && styles.pressed]}
        onPress={onPress}
      >
        <View style={styles.info}>
          <View style={styles.topRow}>
            <Text style={styles.name} numberOfLines={1}>
              {addon.name}
            </Text>
            <Text style={styles.price}>
              {fromMinor(addon.priceMinor, addon.currency)}
            </Text>
          </View>

          {!!addon.description && (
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

      {trailing}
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
