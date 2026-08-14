import { View, Text, Pressable, StyleSheet } from "react-native";
import { Feather } from "@expo/vector-icons";
import { Colors } from "@/shared/constants/colors";
import { useFormatMoney } from "@/shared/hooks/use-format-money";
import { formatDistanceToNow, parseISO, isValid } from "date-fns";
import type { AbandonedCart } from "../types/abandoned-cart.type";

function timeAgo(iso: string | null | undefined) {
  if (!iso) return "—";
  const d = parseISO(iso);
  return isValid(d) ? formatDistanceToNow(d, { addSuffix: true }) : "—";
}

function Avatar({ name, email }: { name: string; email: string | null }) {
  const initials = name
    ? name
        .split(" ")
        .map((w) => w[0])
        .slice(0, 2)
        .join("")
        .toUpperCase()
    : null;

  return (
    <View style={styles.avatar}>
      {initials ? (
        <Text style={styles.avatarText}>{initials}</Text>
      ) : (
        <Feather name="user" size={18} color={Colors.primary} />
      )}
    </View>
  );
}

function RecoveryBadge({ sentAt }: { sentAt: string | null }) {
  const sent = !!sentAt;
  return (
    <View
      style={[
        styles.recoveryBadge,
        sent ? styles.recoveryBadgeSent : styles.recoveryBadgePending,
      ]}
    >
      <Feather
        name="mail"
        size={11}
        color={sent ? Colors.success : Colors.warning}
        style={{ marginRight: 3 }}
      />
      <Text
        style={[
          styles.recoveryText,
          { color: sent ? Colors.success : Colors.warning },
        ]}
      >
        {sent ? "Sent" : "Not sent"}
      </Text>
    </View>
  );
}

type Props = {
  cart: AbandonedCart;
  onPress: () => void;
};

export function AbandonedCartRow({ cart, onPress }: Props) {
  const { money } = useFormatMoney();
  const name = [cart.customerFirstName, cart.customerLastName]
    .filter(Boolean)
    .join(" ");

  return (
    <Pressable
      style={({ pressed }) => [styles.row, pressed && styles.pressed]}
      onPress={onPress}
    >
      <Avatar name={name} email={cart.customerEmail} />

      <View style={styles.info}>
        <Text style={styles.name} numberOfLines={1}>
          {name || "Guest"}
        </Text>
        {cart.customerEmail ? (
          <Text style={styles.email} numberOfLines={1}>
            {cart.customerEmail}
          </Text>
        ) : null}
        <Text style={styles.time}>{timeAgo(cart.abandonedAt)}</Text>
      </View>

      <View style={styles.right}>
        <Text style={styles.amount}>
          {money(Number(cart.total ?? 0), cart.currency)}
        </Text>
        <RecoveryBadge sentAt={cart.recoverySentAt} />
        <Text style={styles.items}>
          {cart.itemCount} item{cart.itemCount !== 1 ? "s" : ""}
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
    paddingVertical: 13,
    gap: 12,
  },
  pressed: { backgroundColor: Colors.muted },

  avatar: {
    width: 42,
    height: 42,
    borderRadius: 21,
    backgroundColor: Colors.primaryLight,
    alignItems: "center",
    justifyContent: "center",
    flexShrink: 0,
    borderWidth: 1,
    borderColor: Colors.primaryMuted,
  },
  avatarText: {
    fontSize: 14,
    fontWeight: "600",
    color: Colors.primary,
  },

  info: { flex: 1, gap: 2 },
  name: { fontSize: 14, fontWeight: "500", color: Colors.foreground },
  email: { fontSize: 12, color: Colors.foregroundMuted },
  time: { fontSize: 11, color: Colors.placeholder, marginTop: 2 },

  right: { alignItems: "flex-end", gap: 5, flexShrink: 0 },
  amount: { fontSize: 14, fontWeight: "600", color: Colors.foreground },
  items: { fontSize: 11, color: Colors.placeholder },

  recoveryBadge: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 7,
    paddingVertical: 3,
    borderRadius: 6,
    borderWidth: 1,
  },
  recoveryBadgeSent: {
    backgroundColor: Colors.successLight,
    borderColor: "#bbf7d0",
  },
  recoveryBadgePending: {
    backgroundColor: Colors.warningLight,
    borderColor: "#fde68a",
  },
  recoveryText: {
    fontSize: 11,
    fontWeight: "600",
  },
});
