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
import { useContentWidth } from "@/shared/ui/content-container";
import { BackBar } from "@/shared/ui/back-bar";
import { SearchField } from "@/shared/ui/search-field";
import { DayHeading, dayGroupTitle } from "@/shared/ui/day-heading";
import { useFormatMoney } from "@/shared/hooks/use-format-money";
import { Colors } from "@/shared/constants/colors";
import type { Payment } from "../types/payment.type";
import { SkeletonList, SkeletonListRow } from "@/shared/ui/skeleton";
import { EmptyState } from "@/shared/ui/empty-state";

type Section = { title: string; data: Payment[] };

function groupIntoSections(payments: Payment[]): Section[] {
  const map = new Map<string, Payment[]>();
  for (const payment of payments) {
    const title = dayGroupTitle(payment.createdAt);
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

  const { money } = useFormatMoney();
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

  // Each day's heading carries what came in that day (when the payments
  // share a currency; a mixed day shows the count).
  const renderSection = useCallback(
    ({ item: section }: { item: Section }) => {
      const currencies = new Set(section.data.map((p) => p.currency));
      const total =
        currencies.size === 1
          ? money(
              section.data.reduce(
                (sum, p) => sum + Number(p.amountMinor ?? 0),
                0,
              ) / 100,
              section.data[0].currency,
            )
          : `${section.data.length} payments`;
      return (
        <View>
          <DayHeading title={section.title} total={total} />
          {section.data.map((payment, index) => (
            <PaymentRow
              key={payment.id}
              payment={payment}
              onPress={() => setSelectedPayment(payment)}
              last={index === section.data.length - 1}
            />
          ))}
        </View>
      );
    },
    [money],
  );

  return (
    <SafeAreaView style={styles.safe} edges={["top"]}>
      <View style={styles.container}>
        <View style={[styles.contentColumn, contentWidth]}>
        <BackBar />
        <Text style={styles.title} accessibilityRole="header">
          Payments received
        </Text>
        <SearchField
          value={search}
          onChangeText={setSearch}
          placeholder="Search payer, reference or number"
          style={styles.search}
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
  title: {
    paddingHorizontal: 16,
    fontSize: 22,
    fontWeight: "600",
    letterSpacing: -0.2,
    color: Colors.foreground,
  },
  search: { marginHorizontal: 16, marginTop: 12, marginBottom: 4 },
  listContent: { paddingHorizontal: 16, paddingBottom: 40 },
  endRow: { paddingVertical: 20, alignItems: "center" },
  endText: { fontSize: 12, color: Colors.placeholder },
});
