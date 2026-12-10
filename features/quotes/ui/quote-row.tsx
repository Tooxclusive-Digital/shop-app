import { View, Text, Pressable, StyleSheet } from "react-native";
import { QUOTE_STATUS_CONFIG } from "../constants/quote-status";
import { Colors } from "@/shared/constants/colors";
import type { Quote } from "../types/quote.type";
import { FormattedDate } from "@/shared/utils/format-date";
import { StatusDot } from "@/shared/ui/status-dot";
import { useFormatMoney } from "@/shared/hooks/use-format-money";

function StatusBadge({ status }: { status: string }) {
  const cfg = QUOTE_STATUS_CONFIG[status] ?? {
    label: status,
    bg: "transparent",
    color: Colors.cancelledText,
  };
  return <StatusDot label={cfg.label} color={cfg.color} />;
}

type Props = {
  quote: Quote;
  onPress: () => void;
};

export function QuoteRow({ quote, onPress }: Props) {
  const date = quote.createdAt ? <FormattedDate date={quote.createdAt} /> : "—";
  const { money } = useFormatMoney();
  // Whole naira despite the name (admin #247): money(), not fromMinor().
  const total = Number(quote.totalMinor ?? 0);

  return (
    <Pressable
      style={({ pressed }) => [styles.row, pressed && styles.pressed]}
      onPress={onPress}
    >
      <View style={styles.left}>
        <Text style={styles.name} numberOfLines={1}>
          {quote.customerName || quote.customerEmail}
        </Text>
        {!!quote.customerName && !!quote.customerEmail && (
          <Text style={styles.meta} numberOfLines={1}>
            {quote.customerEmail}
          </Text>
        )}
        <Text style={styles.meta}>
          {quote.quoteNumber ? `#${quote.quoteNumber} · ` : ""}
          {date}
        </Text>
        {!!quote.customerNote && (
          <Text style={styles.note} numberOfLines={1}>
            {quote.customerNote}
          </Text>
        )}
      </View>

      <View style={styles.right}>
        {total > 0 && (
          <Text style={styles.total}>
            {money(total, quote.currency ?? undefined)}
          </Text>
        )}
        <StatusBadge status={quote.status} />
        {!!quote.convertedOrderId && (
          <Text style={styles.converted}>Has order</Text>
        )}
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
  pressed: { opacity: 0.6 },
  left: { flex: 1, minWidth: 0, gap: 3 },
  name: { fontSize: 15, fontWeight: "600", color: Colors.foreground },
  meta: { fontSize: 13, color: Colors.foregroundMuted },
  note: { fontSize: 13, color: Colors.foregroundMuted, fontStyle: "italic" },
  right: { alignItems: "flex-end", gap: 4 },
  total: { fontSize: 15, fontWeight: "600", color: Colors.foreground },
  converted: { fontSize: 12, color: Colors.foregroundMuted },
});
