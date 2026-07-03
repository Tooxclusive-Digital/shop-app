import { View, Text, StyleSheet } from "react-native";

type Address = {
  firstName?: string;
  lastName?: string;
  address1?: string;
  city?: string;
  state?: string;
  country?: string;
};

type Props = {
  shippingAddress?: Address | null;
  billingAddress?: Address | null;
};

function AddressBlock({ title, address }: { title: string; address: Address }) {
  return (
    <View style={styles.block}>
      <Text style={styles.blockTitle}>{title}</Text>
      <Text style={styles.addressText}>
        {[address.firstName, address.lastName].filter(Boolean).join(" ")}
      </Text>
      {address.address1 && (
        <Text style={styles.addressText}>{address.address1}</Text>
      )}
      {(address.city || address.state) && (
        <Text style={styles.addressText}>
          {[address.city, address.state].filter(Boolean).join(", ")}
        </Text>
      )}
      {address.country && (
        <Text style={styles.addressText}>{address.country}</Text>
      )}
    </View>
  );
}

export function OrderAddressCard({ shippingAddress, billingAddress }: Props) {
  if (!shippingAddress && !billingAddress) return null;

  return (
    <View style={styles.card}>
      <Text style={styles.title}>Address</Text>
      {shippingAddress && (
        <AddressBlock title="Shipping" address={shippingAddress} />
      )}
      {billingAddress && billingAddress !== shippingAddress && (
        <AddressBlock title="Billing" address={billingAddress} />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: "#fff",
    borderRadius: 8,
    borderWidth: 1,
    borderColor: "#e2e2ef",
    padding: 16,
    gap: 12,
  },
  title: { fontSize: 15, fontWeight: "700", color: "#1a1a2e" },
  block: { gap: 2 },
  blockTitle: {
    fontSize: 12,
    fontWeight: "700",
    color: "#8888a0",
    marginBottom: 4,
  },
  addressText: { fontSize: 13, color: "#4b4b6b" },
});
