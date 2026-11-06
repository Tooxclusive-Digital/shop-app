import { customerName } from "../lib/customer-name";
import { View, Text, Pressable, StyleSheet } from "react-native";
import { Colors } from "@/shared/constants/colors";
import type { AdminCustomerRow } from "../types/admin-customer.type";
import { FormattedDateTime } from "@/shared/utils/format-date";

type Props = {
  customer: AdminCustomerRow;
  onPress: () => void;
};

// The name invoices print (admin #96): display name, else contact, else
// email.
function displayName(c: AdminCustomerRow) {
  return customerName(c);
}

function normalizeDate(dateStr: string) {
  return (
    dateStr
      // convert +00 → +00:00
      .replace(/([+-]\d{2})$/, "$1:00")
      // trim microseconds to milliseconds (6 → 3 digits)
      .replace(/\.(\d{3})\d+/, ".$1")
  );
}

export function CustomerRow({ customer, onPress }: Props) {
  const isSubscriber = customer.entityType === "subscriber";
  const date = customer.createdAt ? (
    <FormattedDateTime date={normalizeDate(customer.createdAt)} />
  ) : (
    "—"
  );

  return (
    <Pressable
      style={({ pressed }) => [styles.row, pressed && styles.pressed]}
      onPress={onPress}
    >
      <View style={styles.avatar}>
        <Text style={styles.avatarText}>
          {/* customerName gives "—" when there's nothing to go on. */}
          {(displayName(customer) === "—"
            ? "?"
            : (displayName(customer)[0] ?? "?")
          ).toUpperCase()}
        </Text>
      </View>

      <View style={styles.info}>
        <View style={styles.nameRow}>
          <Text style={styles.name} numberOfLines={1}>
            {displayName(customer)}
          </Text>
          {isSubscriber && (
            <View style={styles.subscriberBadge}>
              <Text style={styles.subscriberText}>Subscriber</Text>
            </View>
          )}
        </View>
        {/* No email, no line: the date moves up under the name. */}
        {customer.email ? (
          <Text style={styles.email} numberOfLines={1}>
            {customer.email}
          </Text>
        ) : null}
        <Text style={styles.meta}>
          {date}
          {customer.phone ? ` · ${customer.phone}` : ""}
        </Text>
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 14,
    paddingVertical: 12,
    gap: 12,
  },
  pressed: { backgroundColor: Colors.muted },
  avatar: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: Colors.primaryLight,
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 1,
    borderColor: Colors.border,
  },
  avatarText: { fontSize: 15, fontWeight: "600", color: Colors.primary },
  info: { flex: 1, gap: 2 },
  nameRow: { flexDirection: "row", alignItems: "center", gap: 6 },
  name: { fontSize: 14, fontWeight: "500", color: Colors.foreground, flex: 1 },
  email: { fontSize: 13, color: Colors.foregroundMuted },
  meta: { fontSize: 12, color: Colors.foregroundMuted },
  subscriberBadge: {
    paddingHorizontal: 6,
    paddingVertical: 2,
    backgroundColor: Colors.muted,
    borderRadius: 6,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  subscriberText: { fontSize: 9, fontWeight: "600", color: Colors.placeholder },
  right: { flexDirection: "row", alignItems: "center", gap: 6 },
  dot: { width: 8, height: 8, borderRadius: 4 },
});
