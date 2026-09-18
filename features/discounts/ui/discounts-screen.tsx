import {
  View,
  Text,
  Pressable,
  FlatList,
  StyleSheet,
  Alert,
  RefreshControl,
} from "react-native";
import { useState, useCallback } from "react";
import { SafeAreaView } from "react-native-safe-area-context";
import { router } from "expo-router";
import { Feather } from "@expo/vector-icons";
import { HeaderWash } from "@/shared/ui/header-wash";
import { useAuthPermissions } from "@/shared/hooks/use-auth-permissions";
import { useDiscountPermissions } from "../hooks/use-discount-permissions";
import { useContentWidth } from "@/shared/ui/content-container";
import { WashHeader } from "@/shared/ui/wash-header";
import { RowCard } from "@/shared/ui/row-card";
import { Colors } from "@/shared/constants/colors";
import { SkeletonList, SkeletonListRow } from "@/shared/ui/skeleton";
import { EmptyState } from "@/shared/ui/empty-state";
import { SegmentedTabs, type SegmentedTab } from "@/shared/ui/segmented-tabs";
import { PlanScreenGate } from "@/features/subscriptions/ui/plan-gate";
import { useStoreScope } from "@/shared/providers/store-scope-provider";
import { useFormatMoney } from "@/shared/hooks/use-format-money";
import {
  useGetDiscountCodes,
  useDeleteDiscountCode,
} from "../hooks/use-discounts";
import type {
  DiscountCode,
  DiscountStatusFilter,
  DiscountType,
} from "../types/discount.type";

// ── Discount row ──────────────────────────────────────────────────────────────

const TYPE_LABEL: Record<DiscountType, string> = {
  percentage: "Percentage",
  fixed: "Fixed amount",
  free_shipping: "Free shipping",
};

function formatValue(row: DiscountCode, money: (value: unknown) => string) {
  if (row.type === "free_shipping") return "Free shipping";
  if (row.type === "percentage") return `${Number(row.value ?? 0)}%`;
  return money(row.value ?? 0);
}

function isExpired(row: DiscountCode) {
  return !!row.endsAt && new Date(row.endsAt) < new Date();
}

function DiscountRow({
  discount,
  onEdit,
  onDelete,
}: {
  discount: DiscountCode;
  onEdit: () => void;
  onDelete?: () => void;
}) {
  const expired = isExpired(discount);
  const { money } = useFormatMoney();

  return (
    <Pressable
      style={({ pressed }) => [styles.row, pressed && styles.rowPressed]}
      onPress={onEdit}
    >
      <View style={styles.rowLeft}>
        <View style={styles.rowNameRow}>
          <Text style={styles.rowCode}>{discount.code}</Text>
          <View
            style={[
              styles.badge,
              expired
                ? styles.badgeMuted
                : discount.isActive
                  ? styles.badgeActive
                  : styles.badgeMuted,
            ]}
          >
            <Text
              style={[
                styles.badgeText,
                !expired && discount.isActive && styles.badgeTextActive,
              ]}
            >
              {expired ? "Expired" : discount.isActive ? "Active" : "Inactive"}
            </Text>
          </View>
        </View>
        <Text style={styles.rowMeta}>
          {TYPE_LABEL[discount.type]} · {formatValue(discount, money)}
        </Text>
        <Text style={styles.rowUsage}>
          {discount.timesRedeemed}
          {discount.usageLimitTotal != null
            ? ` / ${discount.usageLimitTotal}`
            : ""}{" "}
          used ·{" "}
          {discount.eligibility === "first_time_customer"
            ? "First-time only"
            : "All customers"}
        </Text>
      </View>
      {onDelete && (
        <Pressable onPress={onDelete} hitSlop={8}>
          <Feather name="trash-2" size={16} color={Colors.error} />
        </Pressable>
      )}
    </Pressable>
  );
}

// ── Screen ────────────────────────────────────────────────────────────────────

const TABS: SegmentedTab<DiscountStatusFilter>[] = [
  { label: "Active", value: "active" },
  { label: "Inactive", value: "inactive" },
  { label: "All", value: "all" },
];

function DiscountsScreenInner() {
  const contentWidth = useContentWidth();
  const { permissions } = useAuthPermissions();
  const { canCreate: canCreateDiscount, canDelete: canDeleteDiscount } =
    useDiscountPermissions(permissions);
  const { activeStoreId } = useStoreScope();
  const [tab, setTab] = useState<DiscountStatusFilter>("active");

  const {
    data: discounts = [],
    isLoading,
    refetch,
  } = useGetDiscountCodes(activeStoreId, tab);
  const { mutateAsync: deleteDiscount } = useDeleteDiscountCode();

  const [refreshing, setRefreshing] = useState(false);

  const openCreate = () => router.push("/(screens)/discounts/new");
  const openEdit = (discount: DiscountCode) =>
    router.push(`/(screens)/discounts/${discount.id}`);

  const handleDelete = (discount: DiscountCode) => {
    Alert.alert(
      "Delete Discount Code",
      `Delete "${discount.code}"? This cannot be undone.`,
      [
        { text: "Cancel", style: "cancel" },
        {
          text: "Delete",
          style: "destructive",
          onPress: async () => {
            try {
              await deleteDiscount(discount.id);
            } catch {
              Alert.alert("Error", "Failed to delete discount code");
            }
          },
        },
      ],
    );
  };

  const onRefresh = useCallback(async () => {
    setRefreshing(true);
    await refetch();
    setRefreshing(false);
  }, [refetch]);

  return (
    <SafeAreaView style={styles.safe} edges={["top"]}>
      <HeaderWash />
      {/* Capped column: title bar + content share one width; wash stays full-bleed */}
      <View style={[styles.contentColumn, contentWidth]}>
        <WashHeader
          title="Discounts"
          right={
            canCreateDiscount ? (
              <Pressable style={styles.headerAddBtn} onPress={openCreate}>
                <Feather name="plus" size={20} color="#fff" />
              </Pressable>
            ) : undefined
          }
        />

        <View style={styles.tabsWrapper}>
          <SegmentedTabs tabs={TABS} value={tab} onChange={setTab} />
        </View>

        {isLoading ? (
          <SkeletonList
            count={4}
            RowComponent={() => <SkeletonListRow lines={2} />}
          />
        ) : (
          <FlatList
            data={discounts}
            keyExtractor={(d) => d.id}
            renderItem={({ item }) => (
              <RowCard>
                <DiscountRow
                  discount={item}
                  onEdit={() => openEdit(item)}
                  onDelete={
                    canDeleteDiscount ? () => handleDelete(item) : undefined
                  }
                />
              </RowCard>
            )}
            refreshControl={
              <RefreshControl
                refreshing={refreshing}
                onRefresh={onRefresh}
                tintColor={Colors.primary}
              />
            }
            contentContainerStyle={
              discounts.length === 0
                ? styles.emptyContainer
                : styles.listContent
            }
            showsVerticalScrollIndicator={false}
            ListEmptyComponent={
              <EmptyState
                icon="tag"
                title="No discount codes yet"
                description="Create a percentage, fixed-amount, or free-shipping code and share it with customers."
                primaryAction={
                  canCreateDiscount
                    ? { label: "Create Discount", onPress: openCreate }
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

export function DiscountsScreen() {
  return (
    <PlanScreenGate feature="discountCodes" featureName="Discounts">
      <DiscountsScreenInner />
    </PlanScreenGate>
  );
}

// ── Styles ────────────────────────────────────────────────────────────────────

const styles = StyleSheet.create({
  contentColumn: { flex: 1 },
  safe: { flex: 1, backgroundColor: Colors.background },
  headerAddBtn: {
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: Colors.primary,
    alignItems: "center",
    justifyContent: "center",
  },
  tabsWrapper: { paddingTop: 10, paddingBottom: 10, paddingHorizontal: 16 },
  listContent: { paddingTop: 4, paddingBottom: 40 },
  emptyContainer: { flex: 1 },

  row: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 14,
    paddingVertical: 14,
    gap: 12,
  },
  rowPressed: { backgroundColor: Colors.muted },
  rowLeft: { flex: 1, gap: 4 },
  rowNameRow: { flexDirection: "row", alignItems: "center", gap: 8 },
  rowCode: {
    fontSize: 14,
    fontWeight: "600",
    color: Colors.foreground,
    fontFamily: "monospace",
  },
  rowMeta: { fontSize: 12, color: Colors.foregroundMuted },
  rowUsage: { fontSize: 11, color: Colors.subtle },

  badge: { paddingHorizontal: 8, paddingVertical: 2, borderRadius: 6 },
  badgeActive: {},
  badgeMuted: {},
  badgeText: { fontSize: 10, fontWeight: "600", color: Colors.foregroundMuted },
  badgeTextActive: { color: Colors.primary },

  header: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    padding: 16,
    borderBottomWidth: 1,
    borderBottomColor: Colors.borderFaint,
  },




});
