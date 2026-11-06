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
 */
export function HomeNeedsYou({ items }: { items: NeedsYouItem[] }) {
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

/**
 * The commerce rows. On hold is the Orders tab's own count (every order
 * awaiting payment, not just this period's), so the two always agree;
 * dispatch and quotes come from /api/dashboard/home-summary.
 */
export function commerceNeedsYou(
  onHoldCount: number,
  summary?: { dispatchRequestsCount: number; newQuotesCount: number },
): NeedsYouItem[] {
  return [
    {
      key: "on-hold",
      icon: "clock",
      title: "On hold",
      subtitle: "Orders waiting for payment",
      count: onHoldCount,
      route: "/(drawer)/(tabs)/orders?tab=on_hold",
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
  ];
}

const styles = StyleSheet.create({
  wrap: { paddingHorizontal: 16, gap: 4 },
  none: { paddingVertical: 8, fontSize: 14, color: Colors.foregroundMuted },
});
