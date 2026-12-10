import { View, Text, Pressable, StyleSheet } from "react-native";
import { useFormatMoney } from "@/shared/hooks/use-format-money";
import { minorToMajor } from "../utils/invoice.utils";
import { INVOICE_STATUS_CONFIG } from "../constants/invoice-status";
import { Colors } from "@/shared/constants/colors";
import type { Invoice } from "../types/invoice.type";
import { FormattedDate } from "@/shared/utils/format-date";

function StatusBadge({ status }: { status: string }) {
  const cfg = INVOICE_STATUS_CONFIG[status] ?? {
    label: status,
    bg: "transparent",
    color: Colors.cancelledText,
  };
  return (
    <View style={[styles.badge, { backgroundColor: cfg.bg }]}>
      <Text style={[styles.badgeText, { color: cfg.color }]}>{cfg.label}</Text>
    </View>
  );
}

type Props = {
  invoice: Invoice;
  onPress: () => void;
};

export function InvoiceRow({ invoice, onPress }: Props) {
  const { money } = useFormatMoney();
  const date = invoice.createdAt ? (
    <FormattedDate date={invoice.createdAt} />
  ) : (
    "—"
  );

  return (
    <Pressable
      style={({ pressed }) => [styles.row, pressed && styles.pressed]}
      onPress={onPress}
    >
      <View style={styles.left}>
        <Text style={styles.number}>
          {invoice.type === "credit_note"
            ? `Credit note ${invoice.number ?? ""}`.trim()
            : invoice.number
              ? `Invoice ${invoice.number}`
              : "Draft"}
        </Text>
        {!!invoice.customerSnapshot?.name && (
          <Text style={styles.customer} numberOfLines={1}>
            {invoice.customerSnapshot.name}
          </Text>
        )}
        <Text style={styles.meta}>
          {invoice.meta?.orderNumber ? `#${invoice.meta.orderNumber} · ` : ""}
          {date}
        </Text>
      </View>

      <View style={styles.right}>
        <Text style={styles.amount}>
          {money(minorToMajor(invoice.totalMinor), invoice.currency)}
        </Text>
        <StatusBadge status={invoice.status} />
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
  left: { flex: 1, gap: 4 },
  number: { fontSize: 14, fontWeight: "500", color: Colors.foreground },
  customer: { fontSize: 13, color: Colors.foregroundMuted },
  meta: { fontSize: 12, color: Colors.placeholder },
  right: { alignItems: "flex-end", gap: 6 },
  amount: { fontSize: 14, fontWeight: "600", color: Colors.foreground },
  badge: { paddingHorizontal: 8, paddingVertical: 3, borderRadius: 6 },
  badgeText: { fontSize: 11, fontWeight: "600" },
});
