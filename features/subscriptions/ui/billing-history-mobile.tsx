import { View, Text, StyleSheet } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { Colors } from "@/shared/constants/colors";
import { format, parseISO } from "date-fns";
import type {
  CreditTopupRequest,
  SubscriptionInvoice,
} from "../types/subscriptions.types";

type HistoryRow = {
  id: string;
  type: "credits" | "subscription";
  description: string;
  amount: number;
  status: string;
  date: string;
};

function buildHistory(
  topups: CreditTopupRequest[],
  invoices: SubscriptionInvoice[],
): HistoryRow[] {
  return [
    ...topups.map((t) => ({
      id: t.id,
      type: "credits" as const,
      description: `${t.credits.toLocaleString()} credits`,
      amount: t.amountNGN,
      status: t.status,
      date: t.paidAt ?? t.createdAt,
    })),
    ...invoices
      .filter((i) => i.type === "subscription")
      .map((i) => ({
        id: i.id,
        type: "subscription" as const,
        description: "Subscription payment",
        amount: i.amountNGN,
        status: i.status,
        date: i.paidAt ?? i.createdAt,
      })),
  ]
    .sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime())
    .slice(0, 5);
}

type Props = {
  topups: CreditTopupRequest[];
  invoices: SubscriptionInvoice[];
};

export function BillingHistoryMobile({ topups, invoices }: Props) {
  const rows = buildHistory(topups, invoices);
  if (rows.length === 0) return null;

  return (
    <View style={styles.historyCard}>
      {rows.map((item, idx) => (
        <View key={item.id}>
          <View style={styles.historyRow}>
            <View
              style={[
                styles.historyIcon,
                {
                  backgroundColor:
                    item.type === "credits"
                      ? Colors.primaryLight
                      : Colors.muted,
                },
              ]}
            >
              <Ionicons
                name={item.type === "credits" ? "flash" : "card-outline"}
                size={14}
                color={
                  item.type === "credits" ? Colors.primary : Colors.placeholder
                }
              />
            </View>
            <View style={styles.historyInfo}>
              <Text style={styles.historyDesc}>{item.description}</Text>
              <Text style={styles.historyDate}>
                {format(parseISO(item.date), "MMM d, yyyy")}
              </Text>
            </View>
            <View style={styles.historyRight}>
              <Text style={styles.historyAmount}>
                ₦{item.amount.toLocaleString()}
              </Text>
              <View
                style={[
                  styles.historyStatus,
                  {
                    backgroundColor:
                      item.status === "paid"
                        ? Colors.paidBg
                        : Colors.errorLight,
                  },
                ]}
              >
                <Text
                  style={[
                    styles.historyStatusText,
                    {
                      color:
                        item.status === "paid" ? Colors.paidText : Colors.error,
                    },
                  ]}
                >
                  {item.status}
                </Text>
              </View>
            </View>
          </View>
          {idx < rows.length - 1 && <View style={styles.historySep} />}
        </View>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  historyCard: {
    backgroundColor: Colors.card,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: Colors.borderFaint,
    overflow: "hidden",
  },
  historyRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    padding: 14,
  },
  historyIcon: {
    width: 32,
    height: 32,
    borderRadius: 10,
    alignItems: "center",
    justifyContent: "center",
  },
  historyInfo: { flex: 1 },
  historyDesc: { fontSize: 13, fontWeight: "600", color: Colors.foreground },
  historyDate: { fontSize: 11, color: Colors.placeholder, marginTop: 2 },
  historyRight: { alignItems: "flex-end", gap: 4 },
  historyAmount: { fontSize: 13, fontWeight: "700", color: Colors.foreground },
  historyStatus: { paddingHorizontal: 8, paddingVertical: 2, borderRadius: 6 },
  historyStatusText: { fontSize: 10, fontWeight: "600" },
  historySep: { height: 1, backgroundColor: Colors.borderFaint },
});
