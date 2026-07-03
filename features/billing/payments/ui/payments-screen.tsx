import {
  View,
  Text,
  StyleSheet,
  RefreshControl,
  ActivityIndicator,
  SectionList,
} from "react-native";
import { useState, useMemo, useCallback } from "react";
import { SafeAreaView } from "react-native-safe-area-context";
import { useStoreScope } from "@/shared/providers/store-scope-provider";
import { useGetPayments } from "../hooks/use-payments";
import { PaymentRow } from "./payment-row";
import { PaymentDetailSheet } from "./payment-detail-sheet";
import { ScreenHeader } from "@/shared/ui/screen-header";
import { Colors } from "@/shared/constants/colors";
import type { Payment } from "../types/payment.type";
import { SkeletonList, SkeletonListRow } from "@/shared/ui/skeleton";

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
  const { activeStoreId } = useStoreScope();
  const [refreshing, setRefreshing] = useState(false);
  const [selectedPayment, setSelectedPayment] = useState<Payment | null>(null);

  const params = useMemo(
    () => ({ storeId: activeStoreId, limit: 100, offset: 0 }),
    [activeStoreId],
  );

  const { data: payments = [], isLoading, refetch } = useGetPayments(params);
  const sections = useMemo(() => groupIntoSections(payments), [payments]);

  const onRefresh = useCallback(async () => {
    setRefreshing(true);
    await refetch();
    setRefreshing(false);
  }, [refetch]);

  const renderItem = useCallback(
    ({ item }: { item: Payment }) => (
      <PaymentRow payment={item} onPress={() => setSelectedPayment(item)} />
    ),
    [],
  );

  const renderSectionHeader = useCallback(
    ({ section }: { section: Section }) => (
      <View style={styles.sectionHeader}>
        <Text style={styles.sectionTitle}>{section.title}</Text>
        <Text style={styles.sectionCount}>
          {section.data.length} payment{section.data.length !== 1 ? "s" : ""}
        </Text>
      </View>
    ),
    [],
  );

  return (
    <SafeAreaView style={styles.safe} edges={["top"]}>
      <View style={styles.container}>
        <ScreenHeader title="Payments Received" />

        {isLoading ? (
          <SkeletonList
            count={6}
            RowComponent={() => <SkeletonListRow lines={3} />}
          />
        ) : payments.length === 0 ? (
          <View style={styles.emptyBox}>
            <Text style={styles.emptyTitle}>No payments found</Text>
            <Text style={styles.emptySubtitle}>
              Payments will appear here once recorded
            </Text>
          </View>
        ) : (
          <SectionList
            sections={sections}
            keyExtractor={(item) => item.id}
            renderItem={renderItem}
            renderSectionHeader={renderSectionHeader}
            ItemSeparatorComponent={() => <View style={styles.separator} />}
            refreshControl={
              <RefreshControl
                refreshing={refreshing}
                onRefresh={onRefresh}
                tintColor={Colors.primary}
              />
            }
            showsVerticalScrollIndicator={false}
            contentContainerStyle={styles.listContent}
            stickySectionHeadersEnabled
            ListFooterComponent={
              <View style={styles.endRow}>
                <Text style={styles.endText}>
                  {payments.length} payment{payments.length !== 1 ? "s" : ""}{" "}
                  total
                </Text>
              </View>
            }
          />
        )}

        <PaymentDetailSheet
          open={!!selectedPayment}
          onClose={() => setSelectedPayment(null)}
          payment={selectedPayment}
        />
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: Colors.card },
  container: { flex: 1, backgroundColor: Colors.card },
  listContent: { paddingBottom: 40 },
  sectionHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 16,
    paddingVertical: 8,
    backgroundColor: Colors.background,
    borderBottomWidth: 1,
    borderBottomColor: Colors.borderFaint,
  },
  sectionTitle: {
    fontSize: 12,
    fontWeight: "700",
    color: Colors.placeholder,
    textTransform: "uppercase",
    letterSpacing: 0.5,
  },
  sectionCount: { fontSize: 11, color: Colors.subtle },
  separator: {
    height: 1,
    backgroundColor: Colors.borderFaint,
    marginLeft: 16,
  },
  loadingBox: { flex: 1, alignItems: "center", justifyContent: "center" },
  emptyBox: { flex: 1, paddingTop: 80, alignItems: "center", gap: 8 },
  emptyTitle: { fontSize: 16, fontWeight: "700", color: Colors.foreground },
  emptySubtitle: { fontSize: 13, color: Colors.placeholder },
  endRow: { paddingVertical: 20, alignItems: "center" },
  endText: { fontSize: 12, color: Colors.placeholder },
});
