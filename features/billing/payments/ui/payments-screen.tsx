import {
  View,
  Text,
  StyleSheet,
  RefreshControl,
  FlatList,
  ActivityIndicator,
} from "react-native";
import { useState, useMemo, useCallback } from "react";
import { SafeAreaView } from "react-native-safe-area-context";
import { useStoreScope } from "@/shared/providers/store-scope-provider";
import { useInfinitePayments } from "../hooks/use-payments";
import { useDebounceValue } from "@/shared/hooks/use-debounce";
import { PaymentRow } from "./payment-row";
import { PaymentDetailSheet } from "./payment-detail-sheet";
import { HeaderWash } from "@/shared/ui/header-wash";
import { useContentWidth } from "@/shared/ui/content-container";
import { WashHeader } from "@/shared/ui/wash-header";
import { RowCardGroup } from "@/shared/ui/row-card";
import { Colors } from "@/shared/constants/colors";
import type { Payment } from "../types/payment.type";
import { SkeletonList, SkeletonListRow } from "@/shared/ui/skeleton";
import { EmptyState } from "@/shared/ui/empty-state";

type Section = { title: string; data: Payment[] };

function getSectionTitle(dateStr: string): string {
  const date = new Date(dateStr);
  const now = new Date();

  const startOfToday = new Date(
    now.getFullYear(),
    now.getMonth(),
    now.getDate(),
  );
  const startOfYesterday = new Date(startOfToday);
  startOfYesterday.setDate(startOfYesterday.getDate() - 1);

  const startOfThisWeek = new Date(startOfToday);
  startOfThisWeek.setDate(startOfThisWeek.getDate() - startOfThisWeek.getDay());

  const startOfLastWeek = new Date(startOfThisWeek);
  startOfLastWeek.setDate(startOfLastWeek.getDate() - 7);

  const startOfThisMonth = new Date(now.getFullYear(), now.getMonth(), 1);

  if (date >= startOfToday) return "Today";
  if (date >= startOfYesterday) return "Yesterday";
  if (date >= startOfThisWeek) return "This Week";
  if (date >= startOfLastWeek) return "Last Week";
  if (date >= startOfThisMonth) return "This Month";

  return date.toLocaleDateString("en-GB", { month: "long", year: "numeric" });
}

function groupIntoSections(payments: Payment[]): Section[] {
  const map = new Map<string, Payment[]>();

  for (const payment of payments) {
    const title = getSectionTitle(payment.createdAt);
    if (!map.has(title)) map.set(title, []);
    map.get(title)!.push(payment);
  }

  const sections: Section[] = [];
  map.forEach((data, title) => sections.push({ title, data }));
  return sections;
}

export function PaymentsScreen() {
  const contentWidth = useContentWidth();
  const { activeStoreId } = useStoreScope();
  const [refreshing, setRefreshing] = useState(false);
  const [selectedPayment, setSelectedPayment] = useState<Payment | null>(null);

  const [search, setSearch] = useState("");
  const debouncedSearch = useDebounceValue(search, 400);
  const params = useMemo(
    () => ({ storeId: activeStoreId, q: debouncedSearch.trim() }),
    [activeStoreId, debouncedSearch],
  );

  const {
    data,
    isLoading,
    refetch,
    fetchNextPage,
    hasNextPage,
    isFetchingNextPage,
  } = useInfinitePayments(params);
  const payments = useMemo(
    () => data?.pages.flatMap((p) => p.rows) ?? [],
    [data],
  );
  const total = data?.pages[0]?.count ?? payments.length;
  const sections = useMemo(() => groupIntoSections(payments), [payments]);

  const onRefresh = useCallback(async () => {
    setRefreshing(true);
    await refetch();
    setRefreshing(false);
  }, [refetch]);

  const renderSection = useCallback(
    ({ item: section }: { item: Section }) => (
      <RowCardGroup>
        <View style={styles.sectionHeader}>
          <Text style={styles.sectionTitle}>{section.title}</Text>
          <Text style={styles.sectionCount}>
            {section.data.length} payment{section.data.length !== 1 ? "s" : ""}
          </Text>
        </View>
        {section.data.map((payment, index) => (
          <PaymentRow
            key={payment.id}
            payment={payment}
            onPress={() => setSelectedPayment(payment)}
            showDivider={index > 0}
          />
        ))}
      </RowCardGroup>
    ),
    [],
  );

  return (
    <SafeAreaView style={styles.safe} edges={["top"]}>
      <HeaderWash />
      <View style={styles.container}>
        {/* Capped column: title bar + content share one width; wash stays full-bleed */}
        <View style={[styles.contentColumn, contentWidth]}>
        <WashHeader
          title="Payments Received"
          search={{
            value: search,
            onChange: setSearch,
            placeholder: "Search payer, reference or number",
          }}
        />

        {isLoading ? (
          <SkeletonList
            count={6}
            RowComponent={() => <SkeletonListRow lines={3} />}
          />
        ) : payments.length === 0 ? (
          <EmptyState
            icon="dollar-sign"
            title="No payments found"
            description={
              search
                ? "Try a different search term"
                : "Payments will appear here once recorded"
            }
          />
        ) : (
          <FlatList
            data={sections}
            keyExtractor={(section) => section.title}
            renderItem={renderSection}
            ItemSeparatorComponent={() => <View style={styles.sectionGap} />}
            refreshControl={
              <RefreshControl
                refreshing={refreshing}
                onRefresh={onRefresh}
                tintColor={Colors.primary}
              />
            }
            showsVerticalScrollIndicator={false}
            contentContainerStyle={styles.listContent}
            onEndReached={() => {
              if (hasNextPage && !isFetchingNextPage) fetchNextPage();
            }}
            onEndReachedThreshold={0.5}
            ListFooterComponent={
              isFetchingNextPage ? (
                <ActivityIndicator
                  style={styles.endRow}
                  color={Colors.primary}
                />
              ) : (
                <View style={styles.endRow}>
                  <Text style={styles.endText}>
                    {hasNextPage
                      ? `${payments.length} of ${total} payments`
                      : `${total} payment${total !== 1 ? "s" : ""}`}
                  </Text>
                </View>
              )
            }
          />
        )}

        <PaymentDetailSheet
          open={!!selectedPayment}
          onClose={() => setSelectedPayment(null)}
          payment={selectedPayment}
        />
      </View>
        </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  contentColumn: { flex: 1 },
  safe: { flex: 1, backgroundColor: Colors.background },
  container: { flex: 1 },
  listContent: { paddingTop: 4, paddingBottom: 40 },
  sectionGap: { height: 14 },
  sectionHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 14,
    paddingVertical: 8,
    backgroundColor: Colors.card,
  },
  sectionTitle: {
    fontSize: 12,
    fontWeight: "600",
    color: Colors.placeholder,
  },
  sectionCount: { fontSize: 11, color: Colors.subtle },
  loadingBox: { flex: 1, alignItems: "center", justifyContent: "center" },
  endRow: { paddingVertical: 20, alignItems: "center" },
  endText: { fontSize: 12, color: Colors.placeholder },
});
