import { useMemo, useState } from "react";
import {
  FlatList,
  Pressable,
  RefreshControl,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { Feather } from "@expo/vector-icons";
import { router } from "expo-router";

import { Colors } from "@/shared/constants/colors";
import { EmptyState } from "@/shared/ui/empty-state";
import { HeaderWash } from "@/shared/ui/header-wash";
import { ListScreenHeader } from "@/shared/ui/list-screen-header";
import { RowCard } from "@/shared/ui/row-card";
import { SkeletonList, SkeletonListRow } from "@/shared/ui/skeleton";
import { useContentWidth } from "@/shared/ui/content-container";
import { useFormatMoney } from "@/shared/hooks/use-format-money";
import { useStoreScope } from "@/shared/providers/store-scope-provider";
import { useAuthPermissions } from "@/shared/hooks/use-auth-permissions";

import { useExpenses } from "../hooks/use-expenses";
import type { Expense } from "../types/expense.type";

/** First and last day of the current month, YYYY-MM-DD. */
function thisMonth() {
  const now = new Date();
  const iso = (d: Date) =>
    new Date(d.getTime() - d.getTimezoneOffset() * 60000)
      .toISOString()
      .slice(0, 10);
  return {
    from: iso(new Date(now.getFullYear(), now.getMonth(), 1)),
    to: iso(new Date(now.getFullYear(), now.getMonth() + 1, 0)),
  };
}

/** "12 Sep" — the year is noise inside a month view. */
function shortDate(iso: string) {
  const d = new Date(`${iso}T00:00:00`);
  return Number.isNaN(d.getTime())
    ? iso
    : d.toLocaleDateString(undefined, { day: "numeric", month: "short" });
}

export function ExpensesScreen() {
  const contentWidth = useContentWidth();
  const { money } = useFormatMoney();
  const { activeStoreId } = useStoreScope();
  const { permissions } = useAuthPermissions();
  const canCreate = permissions.includes("expenses.create");

  const [search, setSearch] = useState("");
  const [range] = useState(thisMonth);

  const { expenses, total, totalAmount, isLoading, refetch } = useExpenses({
    from: range.from,
    to: range.to,
    storeId: activeStoreId ?? undefined,
    limit: 100,
  });

  // Filtered here rather than round-tripping: a month of expenses is a
  // short list, and typing should not wait on a request.
  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return expenses;
    return expenses.filter((e) =>
      [e.categoryName, e.supplierName, e.note]
        .filter(Boolean)
        .some((f) => f!.toLowerCase().includes(q)),
    );
  }, [expenses, search]);

  const openNew = () => router.push("/(screens)/expenses/new" as any);

  const renderRow = ({ item: e }: { item: Expense }) => (
    <RowCard>
      <Pressable
        style={styles.row}
        onPress={() => router.push(`/(screens)/expenses/${e.id}` as any)}
      >
        <View style={styles.rowInfo}>
          <View style={styles.rowTop}>
            <Text style={styles.rowCategory} numberOfLines={1}>
              {e.categoryName ?? "Uncategorised"}
            </Text>
            <Text style={styles.rowAmount}>{money(e.amount)}</Text>
          </View>

          <Text style={styles.rowMeta} numberOfLines={1}>
            {shortDate(e.spentAt)}
            {e.supplierName ? ` · ${e.supplierName}` : ""}
            {e.receiptKey ? " · 📎" : ""}
          </Text>

          {/* A prepaid expense behaves differently in the P&L, so the row
              says so where the merchant is looking at it. */}
          {e.coversFrom && e.coversTo ? (
            <Text style={styles.rowCovers} numberOfLines={1}>
              covers {shortDate(e.coversFrom)} – {shortDate(e.coversTo)}
            </Text>
          ) : null}
        </View>

        <Feather name="chevron-right" size={18} color={Colors.placeholder} />
      </Pressable>
    </RowCard>
  );

  return (
    <SafeAreaView style={styles.safe} edges={["top"]}>
      <HeaderWash />
      <View style={[styles.column, contentWidth]}>
        <ListScreenHeader
          title="Expenses"
          search={search}
          onSearchChange={setSearch}
          searchPlaceholder="Category, supplier or note…"
          onAdd={canCreate ? openNew : undefined}
        />

        {isLoading ? (
          <View style={styles.pad}>
            <SkeletonList
              count={5}
              RowComponent={() => <SkeletonListRow lines={2} />}
            />
          </View>
        ) : total === 0 ? (
          <EmptyState
            icon="credit-card"
            title="Nothing recorded this month"
            description="Log what the business spends — rent, transport, data — and it counts against your sales to show what you really made."
            primaryAction={
              canCreate
                ? { label: "Record an expense", onPress: openNew }
                : undefined
            }
          />
        ) : (
          <FlatList
            data={filtered}
            keyExtractor={(e) => e.id}
            renderItem={renderRow}
            contentContainerStyle={styles.pad}
            refreshControl={
              <RefreshControl
                refreshing={false}
                onRefresh={refetch}
                tintColor={Colors.primary}
              />
            }
            ListHeaderComponent={
              // The figure a merchant came for, above the detail rather
              // than a total they have to scroll to reach.
              <View style={styles.totalCard}>
                <Text style={styles.totalLabel}>Spent this month</Text>
                <Text style={styles.totalValue}>{money(totalAmount)}</Text>
                <Text style={styles.totalMeta}>
                  across {total} {total === 1 ? "expense" : "expenses"}
                </Text>
              </View>
            }
            ListEmptyComponent={
              <Text style={styles.noMatch}>Nothing matched “{search}”.</Text>
            }
            ListFooterComponent={<View style={{ height: 40 }} />}
          />
        )}
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: Colors.background },
  column: { flex: 1 },
  pad: { paddingHorizontal: 16, paddingTop: 8 },

  totalCard: {
    backgroundColor: Colors.card,
    borderWidth: 1,
    borderColor: Colors.border,
    borderRadius: 14,
    padding: 16,
    marginBottom: 12,
  },
  totalLabel: { fontSize: 12, color: Colors.foregroundMuted },
  totalValue: {
    fontSize: 26,
    fontWeight: "700",
    color: Colors.foreground,
    marginTop: 4,
  },
  totalMeta: { fontSize: 12, color: Colors.placeholder, marginTop: 2 },

  row: { flexDirection: "row", alignItems: "center", gap: 12, padding: 14 },
  rowInfo: { flex: 1, minWidth: 0 },
  rowTop: { flexDirection: "row", alignItems: "center", gap: 8 },
  rowCategory: {
    flex: 1,
    fontSize: 14,
    fontWeight: "600",
    color: Colors.foreground,
  },
  rowAmount: { fontSize: 14, fontWeight: "700", color: Colors.foreground },
  rowMeta: { fontSize: 12, color: Colors.placeholder, marginTop: 3 },
  rowCovers: { fontSize: 11, color: Colors.subtle, marginTop: 2 },

  noMatch: {
    textAlign: "center",
    paddingVertical: 32,
    fontSize: 13,
    color: Colors.foregroundMuted,
  },
});
