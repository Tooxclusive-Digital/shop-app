import { useState } from "react";
import { View, StyleSheet } from "react-native";
import { useFormatMoney } from "@/shared/hooks/use-format-money";
import { SummaryStats } from "@/shared/ui/summary-stats";
import { ErrorState } from "@/shared/ui/error-state";
import { SkeletonList, SkeletonListRow } from "@/shared/ui/skeleton";
import type { WalletOverview, WalletPayout } from "../types/wallet.type";
import { SALE_STATUS, toRows, type SaleRow } from "./international-rows";
import {
  SaleDetailSheet,
  WalletPayoutDetailSheet,
} from "./international-details";
import {
  EmptyRow,
  WalletRow,
  WalletSection,
  payoutStatus,
  shortDate,
} from "./wallet-parts";

/**
 * The International tab: sales SalesCenta made for the merchant as the
 * seller (shoppers abroad who paid in their own currency), what it owes for
 * them, and the payouts it has sent. Admin's International tab, as rows.
 */
export function InternationalWallet({
  wallet,
  isLoading,
  error,
  onRetry,
  rangeLabel,
}: {
  wallet: WalletOverview | undefined;
  isLoading: boolean;
  error: unknown;
  onRetry: () => void;
  rangeLabel: string;
}) {
  const { fromMinor } = useFormatMoney();
  // Tapping a row opens its details.
  const [selectedSale, setSelectedSale] = useState<SaleRow | null>(null);
  const [selectedPayout, setSelectedPayout] = useState<WalletPayout | null>(
    null,
  );

  if (isLoading) {
    return (
      <View style={styles.pad}>
        <SkeletonList
          count={4}
          RowComponent={() => <SkeletonListRow lines={2} />}
        />
      </View>
    );
  }

  if (error || !wallet) {
    return (
      <ErrorState
        title="Couldn't load your international sales"
        onRetry={onRetry}
        error={error}
      />
    );
  }

  const { balances, currency } = wallet;
  const rows = toRows(wallet.entries);
  // In the range, like Local's "Paid out"; held and next payout are now.
  const paidInRangeMinor = wallet.payouts
    .filter((p) => p.status === "success")
    .reduce((sum, p) => sum + p.paidOutMinor, 0);

  return (
    <View style={styles.stack}>
      <SummaryStats
        lead={{
          label: "Next payout",
          value: fromMinor(
            balances.availableMinor + balances.inPayoutMinor,
            currency,
          ),
          note: "SalesCenta pays out on Mondays",
        }}
        stats={[
          {
            label: "Held",
            value: fromMinor(balances.heldMinor, currency),
            note: "14 days after fulfilment",
          },
          {
            label: "Paid to you",
            value: fromMinor(paidInRangeMinor, currency),
            note: rangeLabel,
          },
        ]}
      />

      <WalletSection
        title="Sales"
        right={rows.length ? `${rows.length}` : undefined}
      >
        {rows.length === 0 ? (
          <EmptyRow
            title="No international sales in this period"
            text="Shoppers abroad who pay in their own currency show here, with what SalesCenta owes you for each sale."
          />
        ) : (
          rows.map((r) => (
            <WalletRow
              key={r.id}
              title={r.title}
              amount={fromMinor(r.netMinor, r.currency)}
              status={SALE_STATUS[r.status]}
              onPress={() => setSelectedSale(r)}
              meta={
                r.commissionMinor
                  ? `${shortDate(r.createdAt)} · ${fromMinor(r.saleMinor, r.currency)} less ${fromMinor(r.commissionMinor, r.currency)} commission`
                  : shortDate(r.createdAt)
              }
            />
          ))
        )}
      </WalletSection>

      {wallet.payouts.length > 0 ? (
        <WalletSection title="Payouts from SalesCenta">
          {wallet.payouts.map((p) => (
            <WalletRow
              key={p.id}
              title={shortDate(p.paidAt ?? p.createdAt)}
              amount={fromMinor(p.paidOutMinor, p.currency)}
              status={payoutStatus(p.status)}
              onPress={() => setSelectedPayout(p)}
              meta={`${p.itemCount} sale${p.itemCount === 1 ? "" : "s"} · ${fromMinor(p.commissionMinor, p.currency)} commission`}
            />
          ))}
        </WalletSection>
      ) : null}

      {selectedSale ? (
        <SaleDetailSheet
          row={selectedSale}
          onClose={() => setSelectedSale(null)}
        />
      ) : null}
      {selectedPayout ? (
        <WalletPayoutDetailSheet
          payout={selectedPayout}
          rows={rows}
          onClose={() => setSelectedPayout(null)}
        />
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  stack: { gap: 16 },
  pad: { paddingHorizontal: 16 },
});
