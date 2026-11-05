import { View, Text, Pressable, StyleSheet, Linking } from "react-native";
import { router } from "expo-router";
import { Feather } from "@expo/vector-icons";
import { Colors } from "@/shared/constants/colors";
import type { OrderCustomer } from "../types/order.type";
import { customerName } from "../lib/order-addresses";

function ContactRow({
  icon,
  value,
  onPress,
}: {
  icon: keyof typeof Feather.glyphMap;
  value: string;
  onPress: () => void;
}) {
  return (
    <Pressable style={styles.contactRow} onPress={onPress} hitSlop={4}>
      <Feather name={icon} size={14} color={Colors.placeholder} />
      <Text style={styles.contactText} numberOfLines={1}>
        {value}
      </Text>
    </Pressable>
  );
}

/**
 * Who the order is for, as admin's Customer card: from `order.customer`,
 * which comes with the order (backend #207). In-store and till sales
 * often have no address, so this is where the customer shows, not the
 * address card. The name opens the customer for people who can read
 * customers; the phone and email open the dialler and mail.
 */
export function OrderCustomerCard({
  customer,
  canOpenCustomer,
}: {
  customer: OrderCustomer;
  canOpenCustomer: boolean;
}) {
  const name = customerName(customer) ?? customer.email ?? "Customer";

  return (
    <View style={styles.card}>
      <Text style={styles.title}>Customer</Text>

      <Pressable
        style={styles.nameRow}
        disabled={!canOpenCustomer}
        onPress={() =>
          router.push(`/(screens)/customers/${customer.id}` as any)
        }
        hitSlop={4}
      >
        <Text
          style={[styles.name, canOpenCustomer && styles.nameLink]}
          numberOfLines={1}
        >
          {name}
        </Text>
        {canOpenCustomer && (
          <Feather name="chevron-right" size={16} color={Colors.placeholder} />
        )}
      </Pressable>

      {customer.email && customer.email !== name && (
        <ContactRow
          icon="mail"
          value={customer.email}
          onPress={() => Linking.openURL(`mailto:${customer.email}`)}
        />
      )}
      {customer.phone && (
        <ContactRow
          icon="phone"
          value={customer.phone}
          onPress={() => Linking.openURL(`tel:${customer.phone}`)}
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: Colors.card,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: Colors.border,
    padding: 12,
    gap: 8,
  },
  title: { fontSize: 15, fontWeight: "600", color: Colors.foreground },
  nameRow: { flexDirection: "row", alignItems: "center", gap: 4 },
  name: {
    flexShrink: 1,
    fontSize: 14,
    fontWeight: "600",
    color: Colors.foreground,
  },
  nameLink: { color: Colors.primary },
  contactRow: { flexDirection: "row", alignItems: "center", gap: 8 },
  contactText: { flexShrink: 1, fontSize: 13, color: "#4b4b6b" },
});
