import { Fragment } from "react";
import { View, Text, Pressable, StyleSheet } from "react-native";
import { Feather } from "@expo/vector-icons";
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

type Figure = { label: string; value: string; note?: string };

/**
 * The tab's money at a glance, on the brand colour so it reads as the
 * point of the screen: one figure large (what's coming next), and the two
 * supporting figures smaller in a band underneath.
 */
export function BalanceCard({
  label,
  value,
  note,
  stats,
}: Figure & { stats: Figure[] }) {
  return (
    <View style={styles.balance}>
      <Text style={styles.balanceLabel}>{label}</Text>
      <Text style={styles.balanceValue} numberOfLines={1} adjustsFontSizeToFit>
        {value}
      </Text>
      {note ? <Text style={styles.balanceNote}>{note}</Text> : null}

      <View style={styles.stats}>
        {stats.map((s, i) => (
          <Fragment key={s.label}>
            {i > 0 ? <View style={styles.statDivider} /> : null}
            <View style={styles.stat}>
              <Text style={styles.statLabel} numberOfLines={1}>
                {s.label}
              </Text>
              <Text
                style={styles.statValue}
                numberOfLines={1}
                adjustsFontSizeToFit
              >
                {s.value}
              </Text>
              {s.note ? (
                <Text style={styles.statNote} numberOfLines={1}>
                  {s.note}
                </Text>
              ) : null}
            </View>
          </Fragment>
        ))}
      </View>
    </View>
  );
}

/** A list line: title and amount, then status (coloured) and details. */
export function WalletRow({
  title,
  amount,
  status,
  meta,
  onPress,
}: {
  title: string;
  amount: string;
  status?: { label: string; color: string };
  meta?: string;
  /** Opens the row's details. */
  onPress?: () => void;
}) {
  return (
    <Pressable
      style={({ pressed }) => [
        styles.row,
        styles.divider,
        pressed && onPress ? styles.pressed : null,
      ]}
      onPress={onPress}
      disabled={!onPress}
    >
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
      {onPress ? (
        <Feather name="chevron-right" size={18} color={Colors.placeholder} />
      ) : null}
    </Pressable>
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
  pressed: { backgroundColor: Colors.muted },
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
  balance: {
    marginHorizontal: 16,
    padding: 20,
    gap: 4,
    borderRadius: 18,
    backgroundColor: Colors.primary,
  },
  balanceLabel: { fontSize: 13, color: "rgba(255,255,255,0.78)" },
  balanceValue: {
    fontSize: 32,
    fontWeight: "600",
    color: "#fff",
    letterSpacing: -0.5,
    fontVariant: ["tabular-nums"],
  },
  balanceNote: { fontSize: 12, color: "rgba(255,255,255,0.72)" },
  stats: {
    flexDirection: "row",
    marginTop: 14,
    paddingVertical: 12,
    borderRadius: 12,
    backgroundColor: "rgba(255,255,255,0.1)",
  },
  stat: { flex: 1, paddingHorizontal: 12, gap: 2 },
  statDivider: { width: 1, backgroundColor: "rgba(255,255,255,0.18)" },
  statLabel: { fontSize: 12, color: "rgba(255,255,255,0.72)" },
  statValue: {
    fontSize: 16,
    fontWeight: "600",
    color: "#fff",
    fontVariant: ["tabular-nums"],
  },
  statNote: { fontSize: 11, color: "rgba(255,255,255,0.6)" },
  meta: { fontSize: 12, color: Colors.placeholder },
  status: { fontWeight: "600" },
  emptyRow: { flexDirection: "column", alignItems: "flex-start", gap: 4 },
});
