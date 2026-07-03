import { View, Text, Pressable, StyleSheet } from "react-native";
import { QUOTE_STATUS_CONFIG } from "../constants/quote-status";
import { Colors } from "@/shared/constants/colors";
import type { Quote } from "../types/quote.type";
import { FormattedDate } from "@/shared/utils/format-date";

function StatusBadge({ status }: { status: string }) {
  const cfg = QUOTE_STATUS_CONFIG[status] ?? {
    label: status,
    bg: Colors.cancelledBg,
    color: Colors.cancelledText,
  };
  return (
    <View style={[styles.badge, { backgroundColor: cfg.bg }]}>
      <Text style={[styles.badgeText, { color: cfg.color }]}>{cfg.label}</Text>
    </View>
  );
}

type Props = {
  quote: Quote;
  onPress: () => void;
};

export function QuoteRow({ quote, onPress }: Props) {
  const date = quote.createdAt ? <FormattedDate date={quote.createdAt} /> : "—";

  return (
    <Pressable
      style={({ pressed }) => [styles.row, pressed && styles.pressed]}
      onPress={onPress}
    >
      <View style={styles.left}>
        <Text style={styles.name}>
          {quote.customerName || quote.customerEmail}
        </Text>
        <Text style={styles.meta}>
          {quote.quoteNumber ? `#${quote.quoteNumber} · ` : ""}
          {date}
        </Text>
        {quote.customerNote && (
          <Text style={styles.note} numberOfLines={1}>
            {quote.customerNote}
          </Text>
        )}
      </View>

      <View style={styles.right}>
        <StatusBadge status={quote.status} />
        {quote.convertedOrderId && (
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
    backgroundColor: Colors.card,
    paddingHorizontal: 12,
    paddingVertical: 14,
    gap: 12,
  },
  pressed: { backgroundColor: Colors.muted },
  left: { flex: 1, gap: 3 },
  name: { fontSize: 14, fontWeight: "700", color: Colors.foreground },
  meta: { fontSize: 12, color: Colors.placeholder },
  note: { fontSize: 11, color: Colors.placeholder, fontStyle: "italic" },
  right: { alignItems: "flex-end", gap: 4 },
  badge: { paddingHorizontal: 8, paddingVertical: 3, borderRadius: 6 },
  badgeText: { fontSize: 11, fontWeight: "600" },
  converted: { fontSize: 10, color: Colors.info },
});
