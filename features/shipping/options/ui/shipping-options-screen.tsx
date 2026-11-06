import { View, Text, Pressable, FlatList, StyleSheet, RefreshControl } from "react-native";
import { useState, useCallback } from "react";
import { router } from "expo-router";
import { SafeAreaView } from "react-native-safe-area-context";
import { useAuthPermissions } from "@/shared/hooks/use-auth-permissions";
import { useShippingPermissions } from "@/features/shipping/hooks/use-shipping-permissions";
import { useContentWidth } from "@/shared/ui/content-container";
import { WashHeader } from "@/shared/ui/wash-header";
import { Colors } from "@/shared/constants/colors";
import { SkeletonList, SkeletonListRow } from "@/shared/ui/skeleton";
import { EmptyState } from "@/shared/ui/empty-state";
import { StatusDot } from "@/shared/ui/status-dot";
import { NewButton } from "@/shared/ui/new-button";
import { useFormatMoney } from "@/shared/hooks/use-format-money";
import {
  useGetShippingOptions,
  type ShippingOption,
} from "../hooks/use-shipping-options";
import { shippingFeeLabel } from "../lib/shipping-option-form";

/** Where it delivers: "All states", or the first few and how many more. */
function coverage(option: ShippingOption) {
  const states = option.states ?? [];
  if (states.length === 0) return "All states";
  if (states.length <= 3) return states.join(", ");
  return `${states.slice(0, 3).join(", ")} +${states.length - 3} more`;
}

function OptionRow({
  option,
  onPress,
  last,
}: {
  option: ShippingOption;
  onPress: () => void;
  last: boolean;
}) {
  const { money } = useFormatMoney();
  const threshold =
    option.freeShippingThreshold != null
      ? Number(option.freeShippingThreshold)
      : 0;
  const sub = [
    coverage(option),
    option.pricingMode === "weight" ? "By weight" : null,
    threshold > 0 ? `Free from ${money(threshold)}` : null,
  ]
    .filter(Boolean)
    .join(" · ");

  return (
    <Pressable
      style={({ pressed }) => [
        styles.row,
        !last && styles.divider,
        pressed && styles.pressed,
      ]}
      onPress={onPress}
      accessibilityRole="button"
    >
      <View style={styles.left}>
        <Text
          style={[styles.name, !option.isActive && styles.muted]}
          numberOfLines={1}
        >
          {option.name}
        </Text>
        <Text style={styles.sub} numberOfLines={1}>
          {sub}
        </Text>
      </View>
      <View style={styles.right}>
        <Text style={styles.fee} numberOfLines={1}>
          {shippingFeeLabel(option, money)}
        </Text>
        {!option.isActive && (
          <StatusDot label="Off" color={Colors.placeholder} />
        )}
      </View>
    </Pressable>
  );
}

/**
 * The store's shipping options as rows: where each delivers, its fee (or
 * the range of its weight bands) and free delivery over an amount. A row
 * opens the option's page, where it's edited, turned off or deleted.
 */
export function ShippingOptionsScreen() {
  const { permissions } = useAuthPermissions();
  const { canCreate } = useShippingPermissions(permissions);
  const contentWidth = useContentWidth();
  const { data: options = [], isLoading, refetch } = useGetShippingOptions();
  const [refreshing, setRefreshing] = useState(false);

  const onRefresh = useCallback(async () => {
    setRefreshing(true);
    await refetch();
    setRefreshing(false);
  }, [refetch]);

  const openNew = () => router.push("/(screens)/shipping/options/new" as any);

  return (
    <SafeAreaView style={styles.safe} edges={["top"]}>
      <View style={[styles.column, contentWidth]}>
        <WashHeader
          title="Shipping options"
          right={canCreate ? <NewButton onPress={openNew} /> : undefined}
        />

        {isLoading ? (
          <SkeletonList
            count={4}
            RowComponent={() => <SkeletonListRow lines={2} />}
          />
        ) : (
          <FlatList
            data={options}
            keyExtractor={(o) => o.id}
            renderItem={({ item, index }) => (
              <OptionRow
                option={item}
                last={index === options.length - 1}
                onPress={() =>
                  router.push(`/(screens)/shipping/options/${item.id}` as any)
                }
              />
            )}
            refreshControl={
              <RefreshControl
                refreshing={refreshing}
                onRefresh={onRefresh}
                tintColor={Colors.primary}
              />
            }
            contentContainerStyle={
              options.length === 0 ? styles.emptyContainer : styles.list
            }
            showsVerticalScrollIndicator={false}
            ListEmptyComponent={
              <EmptyState
                icon="truck"
                title="No shipping options"
                description="Add a delivery fee for where you ship to."
                primaryAction={
                  canCreate
                    ? { label: "New shipping option", onPress: openNew }
                    : undefined
                }
              />
            }
          />
        )}
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: Colors.background },
  column: { flex: 1 },
  list: { paddingHorizontal: 16, paddingBottom: 40 },
  emptyContainer: { flex: 1 },
  row: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    paddingVertical: 12,
  },
  divider: { borderBottomWidth: 1, borderBottomColor: Colors.borderLight },
  pressed: { opacity: 0.6 },
  left: { flex: 1, minWidth: 0, gap: 3 },
  name: { fontSize: 15, fontWeight: "600", color: Colors.foreground },
  muted: { color: Colors.foregroundMuted },
  sub: { fontSize: 13, color: Colors.foregroundMuted },
  right: { alignItems: "flex-end", gap: 3, flexShrink: 0, maxWidth: "45%" },
  fee: {
    fontSize: 15,
    fontWeight: "600",
    color: Colors.foreground,
    fontVariant: ["tabular-nums"],
  },
});
