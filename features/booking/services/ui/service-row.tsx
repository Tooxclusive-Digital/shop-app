import { View, Text, Pressable, StyleSheet, Image } from "react-native";
import { Feather } from "@expo/vector-icons";
import { Colors } from "@/shared/constants/colors";
import { useFormatMoney } from "@/shared/hooks/use-format-money";
import type { Service } from "../types/service.type";

type Props = {
  service: Service;
  onPress: () => void;
  trailing?: React.ReactNode;
};

export function ServiceRow({ service, onPress, trailing }: Props) {
  const { fromMinor } = useFormatMoney();

  const priceLabel = (() => {
    if (service.pricingType === "custom") return "Custom pricing";
    if (service.priceMinor == null) return "—";
    let label = fromMinor(service.priceMinor, service.currency);
    if (service.pricingType === "fromPrice") label = `From ${label}`;
    if (service.pricingType === "perPerson") label = `${label}/person`;
    if (service.priceSuffix) label = `${label}${service.priceSuffix}`;
    return label;
  })();

  return (
    <Pressable
      style={({ pressed }) => [styles.row, pressed && styles.pressed]}
      onPress={onPress}
    >
      {service.imageUrl ? (
        <Image
          source={{ uri: service.imageUrl }}
          style={styles.image}
          resizeMode="cover"
        />
      ) : (
        <View style={styles.imagePlaceholder}>
          <Feather name="briefcase" size={16} color={Colors.subtle} />
        </View>
      )}

      <View style={styles.info}>
        <Text style={styles.name} numberOfLines={1}>
          {service.name}
        </Text>

        <View style={styles.metaRow}>
          <Text style={styles.meta}>{service.durationMinutes} min</Text>

          <View
            style={[
              styles.badge,
              {
                backgroundColor: service.isActive
                  ? Colors.paidBg
                  : Colors.muted,
              },
            ]}
          >
            <Text
              style={[
                styles.badgeText,
                {
                  color: service.isActive
                    ? Colors.paidText
                    : Colors.placeholder,
                },
              ]}
            >
              {service.isActive ? "Active" : "Inactive"}
            </Text>
          </View>

          {service.isBookableOnline && (
            <View style={[styles.badge, styles.onlineBadge]}>
              <Text style={[styles.badgeText, styles.onlineBadgeText]}>
                Bookable online
              </Text>
            </View>
          )}
        </View>
      </View>

      <View style={styles.trailingCol}>
        <Text style={styles.price} numberOfLines={1}>
          {priceLabel}
        </Text>
        {trailing}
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
  image: {
    width: 40,
    height: 40,
    borderRadius: 8,
    backgroundColor: Colors.muted,
    flexShrink: 0,
  },
  imagePlaceholder: {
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
  info: { flex: 1, gap: 4 },
  name: { fontSize: 14, fontWeight: "500", color: Colors.foreground },
  trailingCol: {
    alignItems: "flex-end",
    justifyContent: "center",
    gap: 8,
  },
  price: { fontSize: 14, fontWeight: "600", color: Colors.foreground },
  metaRow: { flexDirection: "row", alignItems: "center", gap: 8 },
  meta: { fontSize: 12, color: Colors.foregroundMuted },
  badge: { paddingHorizontal: 8, paddingVertical: 3, borderRadius: 6 },
  badgeText: { fontSize: 11, fontWeight: "600" },
  onlineBadge: { backgroundColor: Colors.primaryLight },
  onlineBadgeText: { color: Colors.primary },
});
