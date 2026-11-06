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
import { SummaryStats } from "@/shared/ui/summary-stats";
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

  // What the month's money went on, for the summary card's band. From the
  // loaded month (up to 100 expenses), which is the whole month for any
  // normal business.
  const breakdown = useMemo(() => {
    const byCategory = new Map<string, number>();
    let largest: Expense | null = null;
    for (const e of expenses) {
      const name = e.categoryName ?? "Uncategorised";
      byCategory.set(name, (byCategory.get(name) ?? 0) + Number(e.amount));
      if (!largest || Number(e.amount) > Number(largest.amount)) largest = e;
    }
    const top = [...byCategory.entries()].sort((a, b) => b[1] - a[1])[0];
    return { top, largest };
  }, [expenses]);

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
              <SummaryStats
                style={styles.summary}
                lead={{
                  label: "Spent this month",
                  value: money(totalAmount),
                  note: `Across ${total} ${total === 1 ? "expense" : "expenses"}`,
                }}
                stats={[
                  ...(breakdown.top
                    ? [
                        {
                          label: "Biggest category",
                          value: breakdown.top[0],
                          note: money(breakdown.top[1]),
                        },
                      ]
                    : []),
                  ...(breakdown.largest
                    ? [
                        {
                          label: "Largest expense",
                          value: money(breakdown.largest.amount),
                          note:
                            breakdown.largest.categoryName ?? "Uncategorised",
                        },
                      ]
                    : []),
                ]}
              />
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

  // The list already pads 16 a side.
  summary: { marginHorizontal: 0, marginBottom: 12 },

  row: { flexDirection: "row", alignItems: "center", gap: 12, padding: 14 },
  rowInfo: { flex: 1, minWidth: 0 },
  rowTop: { flexDirection: "row", alignItems: "center", gap: 8 },
  rowCategory: {
    flex: 1,
    fontSize: 14,
    fontWeight: "600",
    color: Colors.foreground,
  },
  rowAmount: { fontSize: 14, fontWeight: "600", color: Colors.foreground },
  rowMeta: { fontSize: 12, color: Colors.placeholder, marginTop: 3 },
  rowCovers: { fontSize: 11, color: Colors.subtle, marginTop: 2 },

  noMatch: {
    textAlign: "center",
    paddingVertical: 32,
    fontSize: 13,
    color: Colors.foregroundMuted,
  },
});
