import { View, Text, StyleSheet } from "react-native";
import { format } from "date-fns";
import { Colors } from "@/shared/constants/colors";
import { RowCardGroup } from "@/shared/ui/row-card";

/** "12 Sep 2026", or a dash. */
export function shortDate(iso: string | null | undefined) {
  if (!iso) return "—";
  const d = new Date(iso);
  return Number.isNaN(d.getTime()) ? "—" : format(d, "d MMM yyyy");
}

// Same labels as admin's payouts (Paystack's and SalesCenta's statuses).
export const PAYOUT_STATUS: Record<string, { label: string; color: string }> = {
  success: { label: "Paid", color: Colors.paidText },
  processing: { label: "Processing", color: Colors.fulfilledText },
  pending: { label: "Pending", color: Colors.pendingText },
  pending_approval: { label: "Scheduled", color: Colors.pendingText },
  failed: { label: "Failed", color: Colors.refundedText },
};

export function payoutStatus(status: string) {
  return (
    PAYOUT_STATUS[status] ?? { label: status, color: Colors.cancelledText }
  );
}

/** A titled group of rows: one surface, header row first. */
export function WalletSection({
  title,
  right,
  children,
}: {
  title: string;
  right?: string;
  children: React.ReactNode;
}) {
  return (
    <RowCardGroup>
      <View style={styles.sectionHeader}>
        <Text style={styles.sectionTitle}>{title}</Text>
        {right ? <Text style={styles.sectionRight}>{right}</Text> : null}
      </View>
      {children}
    </RowCardGroup>
  );
}

/** A figure: label and note on the left, the amount on the right. */
export function FigureRow({
  label,
  value,
  note,
}: {
  label: string;
  value: string;
  note?: string;
}) {
  return (
    <View style={[styles.row, styles.divider]}>
      <View style={styles.rowInfo}>
        <Text style={styles.figureLabel}>{label}</Text>
        {note ? <Text style={styles.meta}>{note}</Text> : null}
      </View>
      <Text style={styles.figureValue}>{value}</Text>
    </View>
  );
}

/** A list line: title and amount, then status (coloured) and details. */
export function WalletRow({
  title,
  amount,
  status,
  meta,
}: {
  title: string;
  amount: string;
  status?: { label: string; color: string };
  meta?: string;
}) {
  return (
    <View style={[styles.row, styles.divider]}>
      <View style={styles.rowInfo}>
        <View style={styles.topRow}>
          <Text style={styles.rowTitle} numberOfLines={1}>
            {title}
          </Text>
          <Text style={styles.rowAmount}>{amount}</Text>
        </View>
        <Text style={styles.meta} numberOfLines={2}>
          {status ? (
            <Text style={[styles.status, { color: status.color }]}>
              {status.label}
            </Text>
          ) : null}
          {status && meta ? " · " : null}
          {meta}
        </Text>
      </View>
    </View>
  );
}

/** A quiet line inside a section with nothing to list. */
export function EmptyRow({ title, text }: { title: string; text: string }) {
  return (
    <View style={[styles.row, styles.divider, styles.emptyRow]}>
      <Text style={styles.rowTitle}>{title}</Text>
      <Text style={styles.meta}>{text}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  sectionHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 16,
    paddingVertical: 8,
    backgroundColor: Colors.card,
  },
  sectionTitle: { fontSize: 12, fontWeight: "600", color: Colors.placeholder },
  sectionRight: { fontSize: 11, color: Colors.subtle },
  row: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 16,
    paddingVertical: 13,
    gap: 12,
    backgroundColor: Colors.card,
  },
  divider: { borderTopWidth: 1, borderTopColor: Colors.borderFaint },
  rowInfo: { flex: 1, gap: 3 },
  topRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 8,
  },
  rowTitle: {
    flex: 1,
    fontSize: 14,
    fontWeight: "500",
    color: Colors.foreground,
  },
  rowAmount: {
    fontSize: 15,
    fontWeight: "600",
    color: Colors.foreground,
    flexShrink: 0,
  },
  figureLabel: { fontSize: 14, color: Colors.foreground },
  figureValue: {
    fontSize: 17,
    fontWeight: "600",
    color: Colors.foreground,
    flexShrink: 0,
  },
  meta: { fontSize: 12, color: Colors.placeholder },
  status: { fontWeight: "600" },
  emptyRow: { flexDirection: "column", alignItems: "flex-start", gap: 4 },
});
