import {
  View,
  Text,
  StyleSheet,
  Pressable,
  RefreshControl,
} from "react-native";
import { router } from "expo-router";
import { SafeAreaView } from "react-native-safe-area-context";
import { format } from "date-fns";
import { Colors } from "@/shared/constants/colors";
import { BackBar } from "@/shared/ui/back-bar";
import { BottomActionBar } from "@/shared/ui/bottom-action-bar";
import { SectionHeading } from "@/shared/ui/section-heading";
import { useContentWidth } from "@/shared/ui/content-container";
import { KeyboardAwareScrollView } from "@/shared/ui/keyboard-aware-scroll-view";
import { useFormatMoney } from "@/shared/hooks/use-format-money";
import { useAuthPermissions } from "@/shared/hooks/use-auth-permissions";
import { useCustomerPermissions } from "../hooks/use-customer-permissions";
import { useStoreCredit } from "./use-store-credit";
import { describeEntry } from "./describe-entry";

/**
 * A customer's store credit: the balance, then every change behind it,
 * newest first (the admin shows the same in a modal off the customer
 * page). Owners and managers adjust it from here. A change from an order
 * opens the order.
 */
export function StoreCreditScreen({ customerId }: { customerId: string }) {
  const contentWidth = useContentWidth();
  const { fromMinor } = useFormatMoney();
  const { permissions } = useAuthPermissions();
  const { canAdjustCredit } = useCustomerPermissions(permissions);
  const { data, isLoading, isError, refetch, isRefetching } =
    useStoreCredit(customerId);

  const balance = data?.balanceMinor ?? 0;
  const currency = data?.currency;
  const entries = data?.entries ?? [];

  return (
    <SafeAreaView style={styles.safe} edges={["top"]}>
      <View style={[styles.column, contentWidth]}>
        <BackBar />
        <KeyboardAwareScrollView
          style={styles.scroll}
          contentContainerStyle={styles.content}
          showsVerticalScrollIndicator={false}
          refreshControl={
            <RefreshControl
              refreshing={isRefetching}
              onRefresh={refetch}
              tintColor={Colors.primary}
            />
          }
        >
          <View style={styles.head}>
            <Text style={styles.title} accessibilityRole="header">
              Store credit
            </Text>
            <Text style={styles.balance}>
              {isLoading ? "—" : fromMinor(balance, currency)}
            </Text>
            <Text style={styles.hint}>
              Spent as a way to pay with Record Payment.
            </Text>
          </View>

          {isError ? (
            <Text style={styles.none}>
              Couldn&apos;t load the store credit.
            </Text>
          ) : !isLoading && entries.length === 0 ? (
            <Text style={styles.none}>
              No store credit yet. It&apos;s added when a return or overpayment
              is kept as credit, and spent as a way to pay.
            </Text>
          ) : (
            <View style={styles.section}>
              <SectionHeading title="History" />
              {entries.map((e, i) => {
                const opensOrder = !!e.orderId;
                const body = (
                  <>
                    <View style={styles.rowText}>
                      <Text
                        style={[styles.rowTitle, opensOrder && styles.link]}
                      >
                        {describeEntry(e)}
                      </Text>
                      {!!e.note && e.kind !== "overpaid" && (
                        <Text style={styles.rowNote}>{e.note}</Text>
                      )}
                      <Text style={styles.rowMeta}>
                        {format(new Date(e.createdAt), "d MMM yyyy, HH:mm")}
                        {e.createdByName ? ` · ${e.createdByName}` : ""}
                      </Text>
                    </View>
                    <Text
                      style={[
                        styles.amount,
                        e.amountMinor < 0 && styles.amountOut,
                      ]}
                    >
                      {e.amountMinor > 0 ? "+" : "−"}
                      {fromMinor(Math.abs(e.amountMinor), e.currency)}
                    </Text>
                  </>
                );
                const rowStyle = [
                  styles.row,
                  i < entries.length - 1 && styles.divider,
                ];
                return opensOrder ? (
                  <Pressable
                    key={e.id}
                    style={({ pressed }) => [
                      rowStyle,
                      pressed && styles.pressed,
                    ]}
                    onPress={() =>
                      router.push(`/(screens)/orders/${e.orderId}` as any)
                    }
                    accessibilityRole="button"
                  >
                    {body}
                  </Pressable>
                ) : (
                  <View key={e.id} style={rowStyle}>
                    {body}
                  </View>
                );
              })}
            </View>
          )}
        </KeyboardAwareScrollView>

        {canAdjustCredit && (
          <BottomActionBar
            primary={{
              label: "Adjust credit",
              onPress: () =>
                router.push(
                  `/(screens)/customers/${customerId}/store-credit/adjust` as any,
                ),
              disabled: isLoading || isError,
            }}
          />
        )}
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: Colors.background },
  column: { flex: 1 },
  scroll: { flex: 1 },
  content: { paddingHorizontal: 16, paddingTop: 4, paddingBottom: 40, gap: 24 },
  head: { gap: 4 },
  title: {
    fontSize: 20,
    fontWeight: "600",
    letterSpacing: -0.2,
    color: Colors.foreground,
  },
  balance: {
    marginTop: 8,
    fontSize: 28,
    fontWeight: "600",
    letterSpacing: -0.4,
    color: Colors.foreground,
    fontVariant: ["tabular-nums"],
  },
  hint: { fontSize: 13, color: Colors.foregroundMuted },
  none: { fontSize: 14, lineHeight: 20, color: Colors.foregroundMuted },
  section: { gap: 4 },
  row: {
    flexDirection: "row",
    alignItems: "flex-start",
    justifyContent: "space-between",
    gap: 12,
    paddingVertical: 12,
  },
  divider: { borderBottomWidth: 1, borderBottomColor: Colors.borderLight },
  pressed: { opacity: 0.6 },
  rowText: { flex: 1, minWidth: 0, gap: 2 },
  rowTitle: { fontSize: 15, fontWeight: "500", color: Colors.foreground },
  link: { color: Colors.primary },
  rowNote: { fontSize: 13, lineHeight: 18, color: Colors.foregroundMuted },
  rowMeta: { fontSize: 12, color: Colors.foregroundMuted },
  amount: {
    fontSize: 15,
    fontWeight: "500",
    color: Colors.foreground,
    fontVariant: ["tabular-nums"],
  },
  amountOut: { color: Colors.foregroundMuted },
});
