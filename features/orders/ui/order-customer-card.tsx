import { View, Text, Pressable, StyleSheet, Linking } from "react-native";
import { router } from "expo-router";
import { Feather } from "@expo/vector-icons";
import { Colors } from "@/shared/constants/colors";
import type { OrderCustomer } from "../types/order.type";
import { customerName } from "../lib/order-addresses";

function ContactButton({
  icon,
  label,
  onPress,
}: {
  icon: keyof typeof Feather.glyphMap;
  label: string;
  onPress: () => void;
}) {
  return (
    <Pressable
      style={({ pressed }) => [styles.contact, pressed && styles.pressed]}
      onPress={onPress}
      hitSlop={4}
      accessibilityRole="button"
      accessibilityLabel={label}
    >
      <Feather name={icon} size={18} color={Colors.foregroundMuted} />
    </Pressable>
  );
}

/**
 * Who the order is for, as one row: initials, name, and how to reach
 * them (redesign, 2026-11-06). From `order.customer`, which comes with
 * the order (backend #207); in-store and till sales often have no
 * address, so this is where the customer shows. The row opens the
 * customer for people who can read customers; the buttons call or email.
 */
export function OrderCustomerCard({
  customer,
  canOpenCustomer,
  guest,
}: {
  customer: OrderCustomer;
  canOpenCustomer: boolean;
  /** Someone who checked out without an account: their details come
   * from the order's address, and there's no customer to open. */
  guest?: boolean;
}) {
  const name = customerName(customer) ?? customer.email ?? "Customer";
  const initials =
    name
      .split(/\s+/)
      .slice(0, 2)
      .map((w) => w[0])
      .join("")
      .toUpperCase() || "?";
  const contact = [
    guest ? "Guest" : null,
    customer.email !== name ? customer.email : null,
    customer.phone,
  ]
    .filter(Boolean)
    .join(" · ");

  return (
    <View style={styles.row}>
      <Pressable
        style={({ pressed }) => [styles.main, pressed && styles.pressed]}
        disabled={!canOpenCustomer || guest}
        onPress={() =>
          router.push(`/(screens)/customers/${customer.id}` as any)
        }
        accessibilityRole={canOpenCustomer && !guest ? "button" : undefined}
      >
        <View style={styles.avatar}>
          <Text style={styles.initials}>{initials}</Text>
        </View>
        <View style={styles.text}>
          <Text style={styles.name} numberOfLines={1}>
            {name}
          </Text>
          {!!contact && (
            <Text style={styles.sub} numberOfLines={1}>
              {contact}
            </Text>
          )}
        </View>
      </Pressable>
      {!!customer.phone && (
        <ContactButton
          icon="phone"
          label={`Call ${name}`}
          onPress={() => Linking.openURL(`tel:${customer.phone}`)}
        />
      )}
      {!!customer.email && (
        <ContactButton
          icon="mail"
          label={`Email ${name}`}
          onPress={() => Linking.openURL(`mailto:${customer.email}`)}
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: "row", alignItems: "center", gap: 4 },
  main: {
    flex: 1,
    minWidth: 0,
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    paddingVertical: 4,
  },
  pressed: { opacity: 0.6 },
  avatar: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: Colors.muted,
    alignItems: "center",
    justifyContent: "center",
  },
  initials: { fontSize: 14, fontWeight: "600", color: Colors.foregroundMuted },
  text: { flex: 1, minWidth: 0, gap: 2 },
  name: { fontSize: 15, fontWeight: "600", color: Colors.foreground },
  sub: { fontSize: 13, color: Colors.foregroundMuted },
  contact: {
    width: 40,
    height: 40,
    alignItems: "center",
    justifyContent: "center",
  },
});
