import { useState } from "react";
import { View, StyleSheet, Linking } from "react-native";
import { useFormatMoney } from "@/shared/hooks/use-format-money";
import { SummaryStats } from "@/shared/ui/summary-stats";
import { EmptyState } from "@/shared/ui/empty-state";
import { ErrorState } from "@/shared/ui/error-state";
import { SkeletonList, SkeletonListRow } from "@/shared/ui/skeleton";
import { usePayouts, usePendingPayouts } from "../hooks/use-wallet";
import type { DateRange } from "../config/wallet-range";
import type {
  Payout,
  PayoutTransaction,
  PendingPayout,
} from "../types/wallet.type";
import { AwaitingPaymentSheet, PayoutDetailSheet } from "./local-details";
import {
  EmptyRow,
  WalletRow,
  WalletSection,
  payoutStatus,
  shortDate,
} from "./wallet-parts";

/**
 * The Local tab: what Paystack has paid into the merchant's bank from card
 * and bank-transfer sales, and what's still on its way. Admin's Local tab:
 * the figures on a balance card, then the lists as grouped rows.
 */
export function LocalPayouts({
  range,
  rangeLabel,
}: {
  range: DateRange;
  rangeLabel: string;
}) {
  const { fromMinor } = useFormatMoney();
  const payoutsQuery = usePayouts(range);
  const { data: pending } = usePendingPayouts();
  // Tapping a row opens its details.
  const [selectedPayout, setSelectedPayout] = useState<Payout | null>(null);
  const [selectedPayment, setSelectedPayment] =
    useState<PayoutTransaction | null>(null);

  if (payoutsQuery.isLoading) {
    return (
      <View style={styles.pad}>
        <SkeletonList
          count={4}
          RowComponent={() => <SkeletonListRow lines={2} />}
        />
      </View>
    );
  }

  if (payoutsQuery.error) {
    return (
      <ErrorState
        title="Couldn't load your payouts"
        onRetry={() => payoutsQuery.refetch()}
        error={payoutsQuery.error}
      />
    );
  }

  const data = payoutsQuery.data;
  if (data && !data.available) {
    return (
      <View style={styles.stack}>
        {data.reason === "own_keys" ? (
          <EmptyState
            icon="credit-card"
            title="Your payouts are in Paystack"
            description="Your store takes payments with your own Paystack account, so Paystack shows your payouts in your Paystack dashboard."
            primaryAction={{
              label: "Open Paystack dashboard",
              onPress: () => Linking.openURL("https://dashboard.paystack.com"),
            }}
          />
        ) : (
          <EmptyState
            icon="credit-card"
            title="No payout account yet"
            description="Add the bank account Paystack should pay you into. Your payouts will show here once your first one is made."
            primaryAction={{
              label: "Set up payouts",
              href: "/(screens)/settings/payment-methods",
            }}
          />
        )}
      </View>
    );
  }

  const payouts = data?.available ? data.payouts : [];
  const awaiting = pending?.available
    ? (pending as Extract<PendingPayout, { available: true }>)
    : null;
  const awaitingCount = awaiting?.transactions.length ?? 0;
  const paid = payouts.filter((p) => p.status === "success");
  const paidOutMinor = paid.reduce((sum, p) => sum + (p.paidOutMinor ?? 0), 0);
  const lastPaid = paid[0];
  const currency = awaiting?.currency ?? payouts[0]?.currency;

  return (
    <View style={styles.stack}>
      <SummaryStats
        lead={{
          label: "On the way to your bank",
          value: fromMinor(awaiting?.totalMinor ?? 0, currency),
          note:
            awaitingCount > 0
              ? `${awaitingCount} payment${awaitingCount === 1 ? "" : "s"} awaiting payout`
              : "Nothing waiting",
        }}
        stats={[
          {
            label: "Paid out",
            value: fromMinor(paidOutMinor, currency),
            note: rangeLabel,
          },
          {
            label: "Last payout",
            value: lastPaid
              ? fromMinor(lastPaid.paidOutMinor, lastPaid.currency)
              : "—",
            note: lastPaid
              ? shortDate(lastPaid.settlementDate)
              : "No payouts yet",
          },
        ]}
      />

      {awaitingCount > 0 && awaiting ? (
        <WalletSection
          title="Awaiting payout"
          right={`${awaitingCount} payment${awaitingCount === 1 ? "" : "s"}`}
        >
          {awaiting.transactions.map((t) => (
            <WalletRow
              key={t.reference}
              title={t.orderNumber ? `Order #${t.orderNumber}` : t.reference}
              amount={fromMinor(t.merchantMinor ?? 0, awaiting.currency)}
              onPress={() => setSelectedPayment(t)}
              meta={[
                shortDate(t.paidAt),
                t.channel ? capitalise(t.channel) : null,
              ]
                .filter(Boolean)
                .join(" · ")}
            />
          ))}
        </WalletSection>
      ) : null}

      <WalletSection
        title="Payouts"
        right={payouts.length ? `${payouts.length}` : undefined}
      >
        {payouts.length === 0 ? (
          <EmptyRow
            title="No payouts in this period"
            text="Paystack usually pays you the next business day after a sale. A new payout account's first payout can take longer while Paystack verifies it."
          />
        ) : (
          payouts.map((p) => (
            <WalletRow
              key={p.id}
              title={shortDate(p.settlementDate)}
              amount={fromMinor(p.paidOutMinor ?? 0, p.currency)}
              status={payoutStatus(p.status)}
              onPress={() => setSelectedPayout(p)}
              meta={`Sales ${fromMinor(p.salesMinor ?? 0, p.currency)} · fees ${fromMinor(p.feesMinor ?? 0, p.currency)}`}
            />
          ))
        )}
      </WalletSection>

      {selectedPayout ? (
        <PayoutDetailSheet
          payout={selectedPayout}
          onClose={() => setSelectedPayout(null)}
        />
      ) : null}
      {selectedPayment && awaiting ? (
        <AwaitingPaymentSheet
          payment={selectedPayment}
          currency={awaiting.currency}
          onClose={() => setSelectedPayment(null)}
        />
      ) : null}
    </View>
  );
}

function capitalise(text: string) {
  return text.charAt(0).toUpperCase() + text.slice(1).replace(/_/g, " ");
}

const styles = StyleSheet.create({
  stack: { gap: 16 },
  pad: { paddingHorizontal: 16 },
});
