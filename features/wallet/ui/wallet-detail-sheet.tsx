import { View, Text, Pressable, ScrollView, StyleSheet } from "react-native";
import { Feather } from "@expo/vector-icons";
import { router } from "expo-router";
import { Colors } from "@/shared/constants/colors";
import { SheetModal } from "@/shared/ui/sheet-modal";

// Building blocks for the Wallet's row details — laid out like Payments'
// PaymentDetailSheet: amount and status up top, then the breakdown and
// the details, then a link through to the order.

export function DetailSheet({
  open,
  onClose,
  title,
  amount,
  status,
  children,
}: {
  open: boolean;
  onClose: () => void;
  title: string;
  amount: string;
  status?: { label: string; color: string };
  children: React.ReactNode;
}) {
  return (
    <SheetModal
      visible={open}
      onClose={onClose}
      padded={false}
      sheetStyle={{ maxHeight: "88%" }}
    >
      <View style={styles.header}>
        <Text style={styles.title} numberOfLines={1}>
          {title}
        </Text>
        <Pressable onPress={onClose} hitSlop={8}>
          <Feather name="x" size={22} color={Colors.placeholder} />
        </Pressable>
      </View>
      <ScrollView contentContainerStyle={styles.body}>
        <View style={styles.amountRow}>
          <Text style={styles.amount} numberOfLines={1} adjustsFontSizeToFit>
            {amount}
          </Text>
          {status ? (
            <Text style={[styles.status, { color: status.color }]}>
              {status.label}
            </Text>
          ) : null}
        </View>
        {children}
      </ScrollView>
    </SheetModal>
  );
}

/** How the amount was reached: label on the left, amount on the right. */
export function Breakdown({
  lines,
}: {
  lines: { label: string; value: string; strong?: boolean }[];
}) {
  return (
    <View style={styles.block}>
      {lines.map((l) => (
        <View key={l.label} style={styles.line}>
          <Text style={[styles.lineLabel, l.strong && styles.strong]}>
            {l.label}
          </Text>
          <Text style={[styles.lineValue, l.strong && styles.strong]}>
            {l.value}
          </Text>
        </View>
      ))}
    </View>
  );
}

export function MetaGrid({
  items,
}: {
  items: { label: string; value: string }[];
}) {
  return (
    <View style={[styles.block, styles.metaGrid]}>
      {items.map((m) => (
        <View key={m.label} style={styles.metaItem}>
          <Text style={styles.metaLabel}>{m.label}</Text>
          <Text style={styles.metaValue}>{m.value}</Text>
        </View>
      ))}
    </View>
  );
}

/** Closes the sheet, then opens the order — as PaymentDetailSheet does. */
export function openOrder(orderId: string, onClose: () => void) {
  onClose();
  router.push(`/orders/${orderId}` as any);
}

export function ViewOrderButton({
  orderId,
  onClose,
}: {
  orderId: string | null;
  onClose: () => void;
}) {
  if (!orderId) return null;
  return (
    <Pressable
      style={({ pressed }) => [styles.linkBtn, pressed && styles.pressed]}
      onPress={() => openOrder(orderId, onClose)}
    >
      <Feather name="file-text" size={14} color={Colors.primary} />
      <Text style={styles.linkBtnText}>View order</Text>
    </Pressable>
  );
}

/** A titled list inside the sheet (a payout's payments or sales). */
export function DetailList({
  title,
  children,
}: {
  title: string;
  children: React.ReactNode;
}) {
  return (
    <View style={styles.block}>
      <Text style={styles.listTitle}>{title}</Text>
      {children}
    </View>
  );
}

/** One line in a DetailList; taps through to the order when it has one. */
export function DetailListRow({
  title,
  meta,
  amount,
  onPress,
}: {
  title: string;
  meta?: string;
  amount: string;
  onPress?: () => void;
}) {
  return (
    <Pressable
      style={({ pressed }) => [styles.listRow, pressed && styles.pressed]}
      onPress={onPress}
      disabled={!onPress}
    >
      <View style={styles.listInfo}>
        <Text style={styles.listRowTitle} numberOfLines={1}>
          {title}
        </Text>
        {meta ? (
          <Text style={styles.listMeta} numberOfLines={1}>
            {meta}
          </Text>
        ) : null}
      </View>
      <Text style={styles.listAmount}>{amount}</Text>
      {onPress ? (
        <Feather name="chevron-right" size={16} color={Colors.placeholder} />
      ) : null}
    </Pressable>
  );
}

export function SheetNote({ text }: { text: string }) {
  return <Text style={styles.note}>{text}</Text>;
}

const styles = StyleSheet.create({
  header: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 12,
    padding: 16,
    borderBottomWidth: 1,
    borderBottomColor: Colors.borderFaint,
  },
  title: { flex: 1, fontSize: 17, fontWeight: "600", color: Colors.foreground },
  body: { paddingHorizontal: 16, paddingBottom: 36 },
  amountRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 12,
    paddingVertical: 14,
  },
  amount: {
    flexShrink: 1,
    fontSize: 24,
    fontWeight: "600",
    color: Colors.foreground,
    fontVariant: ["tabular-nums"],
  },
  status: { fontSize: 13, fontWeight: "600" },
  block: {
    borderTopWidth: 1,
    borderTopColor: Colors.borderFaint,
    paddingVertical: 12,
  },
  line: {
    flexDirection: "row",
    justifyContent: "space-between",
    paddingVertical: 5,
  },
  lineLabel: { fontSize: 14, color: Colors.foregroundMuted },
  lineValue: {
    fontSize: 14,
    color: Colors.foreground,
    fontVariant: ["tabular-nums"],
  },
  strong: { fontWeight: "600", color: Colors.foreground },
  metaGrid: { flexDirection: "row", flexWrap: "wrap", rowGap: 14 },
  metaItem: { width: "50%", paddingRight: 8 },
  metaLabel: { fontSize: 11, color: Colors.placeholder, marginBottom: 2 },
  metaValue: { fontSize: 14, fontWeight: "500", color: Colors.foreground },
  linkBtn: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 6,
    marginTop: 4,
    paddingVertical: 11,
    borderRadius: 10,
    backgroundColor: Colors.primaryLight,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  linkBtnText: { fontSize: 13, fontWeight: "600", color: Colors.primary },
  pressed: { opacity: 0.7 },
  listTitle: {
    fontSize: 12,
    fontWeight: "600",
    color: Colors.placeholder,
    marginBottom: 4,
  },
  listRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    paddingVertical: 10,
  },
  listInfo: { flex: 1, gap: 2 },
  listRowTitle: { fontSize: 14, fontWeight: "500", color: Colors.foreground },
  listMeta: { fontSize: 12, color: Colors.placeholder },
  listAmount: {
    fontSize: 14,
    fontWeight: "600",
    color: Colors.foreground,
    fontVariant: ["tabular-nums"],
  },
  note: { fontSize: 13, color: Colors.foregroundMuted, paddingVertical: 8 },
});
