import { View, Text, StyleSheet } from "react-native";
import { router } from "expo-router";
import { Colors } from "@/shared/constants/colors";
import { SectionHeading } from "@/shared/ui/section-heading";
import { ListRow } from "@/shared/ui/list-row";

export type NeedsYouItem = {
  key: string;
  icon: React.ComponentProps<typeof ListRow>["icon"];
  title: string;
  subtitle: string;
  count: number;
  route: string;
};

/**
 * What's waiting on the merchant, as rows with a count, in place of the
 * four quick-action circles (redesign, 2026-11-06). Only rows with
 * something in them show; with nothing waiting, one quiet line says so.
 * With no rows at all (nothing here is this person's to do), the section
 * goes, since "nothing is waiting" would be noise.
 */
export function HomeNeedsYou({ items }: { items: NeedsYouItem[] }) {
  if (!items.length) return null;
  const waiting = items.filter((i) => i.count > 0);
  return (
    <View style={styles.wrap}>
      <SectionHeading title="Needs you" />
      {waiting.length ? (
        <View>
          {waiting.map((item, i) => (
            <ListRow
              key={item.key}
              icon={item.icon}
              title={item.title}
              subtitle={item.subtitle}
              value={item.count > 99 ? "99+" : String(item.count)}
              onPress={() => router.push(item.route as any)}
              last={i === waiting.length - 1}
            />
          ))}
        </View>
      ) : (
        <Text style={styles.none}>Nothing is waiting on you.</Text>
      )}
    </View>
  );
}

export type CommerceRow =
  | "on-hold"
  | "to-fulfil"
  | "dispatch"
  | "quotes"
  | "low-stock";

/**
 * What each role is expected to deal with, as on the admin's Overview. A
 * role not listed here (Owner, Manager, Accountant, or one a merchant
 * made) gets every row it can open.
 */
const ROWS_BY_ROLE: Record<string, CommerceRow[]> = {
  sales: ["on-hold", "quotes"],
  sales_lead: ["on-hold", "quotes"],
  staff: ["on-hold"],
  support: ["on-hold"],
  warehouse_staff: ["dispatch", "low-stock"],
  inventory_manager: ["to-fulfil", "dispatch", "low-stock"],
  marketing: [],
};

/**
 * The commerce rows. On hold and To fulfil are the Orders tabs' own counts
 * (every order waiting, not just this period's), so the two always agree;
 * dispatch and quotes come from /api/dashboard/home-summary.
 */
export function commerceNeedsYou(
  counts: { onHold: number; paid: number },
  summary?: { dispatchRequestsCount?: number; newQuotesCount?: number },
  /** Variants low where they're working (backend low-stock-count). */
  lowStockCount = 0,
): (NeedsYouItem & { key: CommerceRow })[] {
  return [
    {
      key: "on-hold",
      icon: "clock",
      title: "On hold",
      subtitle: "Orders waiting for payment",
      count: counts.onHold,
      route: "/(drawer)/(tabs)/orders?tab=on_hold",
    },
    {
      key: "to-fulfil",
      icon: "package",
      title: "To fulfil",
      subtitle: "Paid, waiting to go out",
      count: counts.paid,
      route: "/(drawer)/(tabs)/orders?tab=paid",
    },
    {
      key: "dispatch",
      icon: "truck",
      title: "Dispatch requests",
      subtitle: "Stock to send between locations",
      count: summary?.dispatchRequestsCount ?? 0,
      route: "/(screens)/inventory/dispatches",
    },
    {
      key: "quotes",
      icon: "file-text",
      title: "New quotes",
      subtitle: "Not picked up yet",
      count: summary?.newQuotesCount ?? 0,
      route: "/(screens)/quotes",
    },
    {
      key: "low-stock",
      icon: "alert-triangle",
      title: "Low on stock",
      subtitle: "Variants at or below their safety stock",
      count: lowStockCount,
      route: "/(screens)/inventory?low=1",
    },
  ];
}

/** The rows that are this person's: their role's, among those they can
 * open on this store and plan. */
export function needsYouFor<T extends { key: CommerceRow }>(
  rows: T[],
  role: string | undefined,
  canOpen: Record<CommerceRow, boolean>,
): T[] {
  const forRole = role ? ROWS_BY_ROLE[role] : undefined;
  return rows.filter(
    (row) => canOpen[row.key] && (!forRole || forRole.includes(row.key)),
  );
}

const styles = StyleSheet.create({
  wrap: { paddingHorizontal: 16, gap: 4 },
  none: { paddingVertical: 8, fontSize: 14, color: Colors.foregroundMuted },
});
