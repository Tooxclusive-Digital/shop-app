import { View, Text, StyleSheet } from "react-native";
import { Colors } from "@/shared/constants/colors";
import type { OrderAddress, OrderWithItems } from "../types/order.type";
import { orderAddresses } from "../lib/order-addresses";

function AddressBlock({
  title,
  address,
}: {
  title: string;
  address: OrderAddress;
}) {
  const name = [address.firstName, address.lastName].filter(Boolean).join(" ");
  const cityLine = [address.city, address.state, address.postalCode]
    .filter(Boolean)
    .join(", ");
  return (
    <View style={styles.block}>
      <Text style={styles.blockTitle}>{title}</Text>
      {!!name && <Text style={styles.addressText}>{name}</Text>}
      {!!address.address1 && (
        <Text style={styles.addressText}>{address.address1}</Text>
      )}
      {!!address.address2 && (
        <Text style={styles.addressText}>{address.address2}</Text>
      )}
      {!!cityLine && <Text style={styles.addressText}>{cityLine}</Text>}
      {!!address.country && (
        <Text style={styles.addressText}>{address.country}</Text>
      )}
    </View>
  );
}

const sameAddress = (a: OrderAddress | null, b: OrderAddress | null) =>
  !!a &&
  !!b &&
  [a.address1, a.address2, a.city, a.state, a.country].join("|") ===
    [b.address1, b.address2, b.city, b.state, b.country].join("|");

/**
 * The order's shipping and billing addresses, or the customer's saved
 * ones when the order has none. Addresses only: who the customer is lives
 * in OrderCustomerCard. Hidden when there's no address at all.
 */
export function OrderAddressCard({ order }: { order: OrderWithItems }) {
  const { shipping, billing, fromCustomer } = orderAddresses(order);
  if (!shipping && !billing) return null;

  return (
    <View style={styles.card}>
      <Text style={styles.title}>Address</Text>
      {fromCustomer && (
        <Text style={styles.note}>The customer&apos;s saved address</Text>
      )}
      {shipping && <AddressBlock title="Shipping" address={shipping} />}
      {billing && !sameAddress(billing, shipping) && (
        <AddressBlock title="Billing" address={billing} />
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
    gap: 10,
  },
  title: { fontSize: 15, fontWeight: "600", color: Colors.foreground },
  note: { fontSize: 12, color: Colors.placeholder, marginTop: -4 },
  block: { gap: 2 },
  blockTitle: {
    fontSize: 12,
    fontWeight: "600",
    color: "#8888a0",
    marginBottom: 4,
  },
  addressText: { fontSize: 13, color: "#4b4b6b" },
});
