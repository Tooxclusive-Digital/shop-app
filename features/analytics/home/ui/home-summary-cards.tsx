import { View, Text, StyleSheet } from "react-native";
import { Feather } from "@expo/vector-icons";
import { Card } from "@/shared/ui/card";
import { Colors } from "@/shared/constants/colors";
import { useFormatMoney } from "@/shared/hooks/use-format-money";
import { HomeTrendBadge } from "./home-trend-badge";
import type { HomeSummary } from "../hooks/use-home-summary";

function fmtInt(n: number) {
  return new Intl.NumberFormat().format(Math.round(n));
}

function Stat({
  label,
  value,
  iconName,
  iconColor,
  iconBg,
  deltaPct,
  isEmpty,
}: {
  label: string;
  value: string;
  iconName: string;
  iconColor: string;
  /** Tints the CARD, not the icon tile — see admin's statCardBg/
   * statCardIconTile split. A tinted tile sitting on the card's own
   * plain white body was the only thing carrying colour before; now the
   * wash lives on the card and the tile stays plain white, matching the
   * admin dashboard's stat cards (analytics-overview-cards.tsx). */
  iconBg: string;
  deltaPct: number | null;
  isEmpty?: boolean;
}) {
  return (
    <Card style={[styles.stat, { backgroundColor: iconBg }]}>
      <View style={styles.statHeader}>
        <Text style={styles.label} numberOfLines={1}>
          {label}
        </Text>
        <View style={styles.iconBadge}>
          <Feather name={iconName as any} size={12} color={iconColor} />
        </View>
      </View>
      {isEmpty ? (
        <Text style={styles.emptyValue}>—</Text>
      ) : (
        <Text style={styles.value} numberOfLines={1}>
          {value}
        </Text>
      )}
      {!isEmpty && <HomeTrendBadge pct={deltaPct} />}
    </Card>
  );
}

export function HomeSummaryCards({
  data,
  isLoading,
  forBookings,
}: {
  data?: HomeSummary;
  isLoading?: boolean;
  /** Reword for a business that takes bookings rather than shipping
   * goods. Only the wording changes — every figure is the same one. */
  forBookings?: boolean;
}) {
  const { compact } = useFormatMoney();
  const currency = data?.currency ?? undefined;

  if (isLoading && !data) {
    return (
      <View style={styles.grid}>
        {[0, 1, 2, 3].map((i) => (
          <Card key={i} style={[styles.stat, styles.skeleton]} />
        ))}
      </View>
    );
  }

  return (
    // Top row is the business, bottom row is the website. They were
    // interleaved — sales, page views, visits, orders — which put two
    // unrelated numbers side by side and split each pair across rows.
    <View style={styles.grid}>
      <Stat
        label={forBookings ? "Revenue" : "Gross sales"}
        value={compact((data?.grossSalesMinor ?? 0) / 100, currency)}
        iconName="trending-up"
        iconColor={Colors.primary}
        iconBg={Colors.primaryMuted}
        deltaPct={data?.grossSalesDeltaPct ?? null}
        isEmpty={!data?.grossSalesMinor}
      />
      {/* "Orders fulfilled" describes shipping something. The figure is
          the same either way — completed orders, which for a bookings
          merchant are the paid appointments that produced one — but a
          salon doesn't fulfil orders, it completes them. */}
      <Stat
        label={forBookings ? "Completed" : "Orders fulfilled"}
        value={fmtInt(data?.fulfilledOrders ?? 0)}
        iconName="check-circle"
        iconColor={Colors.success}
        iconBg={Colors.successLight}
        deltaPct={data?.fulfilledOrdersDeltaPct ?? null}
        isEmpty={!data?.fulfilledOrders}
      />
      {/* "Website" says where these two numbers come from, separating
          them from the sales figures above. Visitors, not visits: this
          counts distinct sessions, so it is people rather than trips. */}
      <Stat
        label="Website visitors"
        value={fmtInt(data?.visits ?? 0)}
        iconName="users"
        iconColor={Colors.chart2}
        iconBg={Colors.infoLight}
        deltaPct={data?.visitsDeltaPct ?? null}
        isEmpty={!data?.visits}
      />
      <Stat
        label="Pages viewed"
        value={fmtInt(data?.pageViews ?? 0)}
        iconName="eye"
        iconColor={Colors.info}
        iconBg={Colors.infoLight}
        deltaPct={data?.pageViewsDeltaPct ?? null}
        isEmpty={!data?.pageViews}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  grid: {
    flexDirection: "row",
    flexWrap: "wrap",
    paddingHorizontal: 16,
    gap: 10,
  },
  stat: {
    flexGrow: 1,
    flexBasis: "45%",
    padding: 12,
    gap: 6,
    minHeight: 88,
    justifyContent: "space-between",
  },
  skeleton: { opacity: 0.4 },
  statHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  label: {
    fontSize: 11,
    fontWeight: "500",
    color: Colors.foregroundMuted,
    flexShrink: 1,
  },
  iconBadge: {
    width: 22,
    height: 22,
    borderRadius: 11,
    alignItems: "center",
    justifyContent: "center",
    // Plain white, not tinted — the card body now carries the tint (see
    // Stat's iconBg comment above), so a second tinted layer here would
    // muddy the icon rather than frame it, same fix as admin's cards.
    backgroundColor: Colors.card,
  },
  value: {
    fontSize: 17,
    fontWeight: "600",
    color: Colors.foreground,
  },
  emptyValue: {
    fontSize: 17,
    fontWeight: "600",
    color: Colors.placeholder,
  },
});
