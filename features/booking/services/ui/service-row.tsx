import { View, Text, Pressable, StyleSheet, Image } from "react-native";
import { Colors } from "@/shared/constants/colors";
import { useFormatMoney } from "@/shared/hooks/use-format-money";
import type { Service } from "../types/service.type";

type Props = {
  service: Service;
  onPress: () => void;
  trailing?: React.ReactNode;
};

/** "45 min", "1 h", "1 h 30 min". */
function formatDuration(minutes: number) {
  if (!minutes || minutes < 60) return `${minutes ?? 0} min`;
  const h = Math.floor(minutes / 60);
  const m = minutes % 60;
  return m ? `${h} h ${m} min` : `${h} h`;
}

/**
 * One service as a ledger row (redesign, 2026-11-06): its name, then how
 * long it takes and whether it can be booked online, as text; the price
 * on the right. The photo shows when there is one; no placeholder box or
 * tinted badges.
 */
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

  const sub = [
    formatDuration(service.durationMinutes),
    !service.isActive
      ? "Inactive"
      : service.isBookableOnline
        ? "Bookable online"
        : "Not bookable online",
  ].join(" · ");

  return (
    <Pressable
      style={({ pressed }) => [styles.row, pressed && styles.pressed]}
      onPress={onPress}
      accessibilityRole="button"
    >
      {service.imageUrl ? (
        <Image
          source={{ uri: service.imageUrl }}
          style={styles.image}
          resizeMode="cover"
        />
      ) : null}

      <View style={styles.info}>
        <Text
          style={[styles.name, !service.isActive && styles.inactive]}
          numberOfLines={1}
        >
          {service.name}
        </Text>
        <Text style={styles.meta} numberOfLines={1}>
          {sub}
        </Text>
      </View>

      <Text style={styles.price} numberOfLines={1}>
        {priceLabel}
      </Text>
      {trailing}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    paddingVertical: 12,
  },
  pressed: { opacity: 0.6 },
  image: {
    width: 40,
    height: 40,
    borderRadius: 8,
    backgroundColor: Colors.muted,
    flexShrink: 0,
  },
  info: { flex: 1, minWidth: 0, gap: 3 },
  name: { fontSize: 15, fontWeight: "600", color: Colors.foreground },
  inactive: { color: Colors.foregroundMuted },
  meta: { fontSize: 13, color: Colors.foregroundMuted },
  price: {
    flexShrink: 0,
    maxWidth: "40%",
    fontSize: 15,
    fontWeight: "600",
    color: Colors.foreground,
    fontVariant: ["tabular-nums"],
  },
});
