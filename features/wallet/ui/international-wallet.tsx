import { View, StyleSheet } from "react-native";
import { useFormatMoney } from "@/shared/hooks/use-format-money";
import { Colors } from "@/shared/constants/colors";
import { ErrorState } from "@/shared/ui/error-state";
import { SkeletonList, SkeletonListRow } from "@/shared/ui/skeleton";
import type { WalletEntry, WalletOverview } from "../types/wallet.type";
import {
  EmptyRow,
  FigureRow,
  WalletRow,
  WalletSection,
  payoutStatus,
  shortDate,
} from "./wallet-parts";

type SaleStatus = "held" | "available" | "in_payout" | "paid";

// Same labels as admin's International tab.
const SALE_STATUS: Record<SaleStatus, { label: string; color: string }> = {
  held: { label: "Held", color: Colors.cancelledText },
  available: { label: "Next payout", color: Colors.pendingText },
  in_payout: { label: "In a payout", color: Colors.fulfilledText },
  paid: { label: "Paid", color: Colors.paidText },
};

const KIND_LABEL: Record<string, string> = {
  refund: "Refund",
  chargeback: "Chargeback",
  chargeback_reversal: "Chargeback won",
  adjustment: "Adjustment",
};

type SaleRow = {
  id: string;
  createdAt: string;
  title: string;
  saleMinor: number;
  commissionMinor: number;
  netMinor: number;
  status: SaleStatus;
  currency: string;
};

function rowStatus(e: WalletEntry): SaleStatus {
  if (e.status === "available") return e.payoutId ? "in_payout" : "available";
  return e.status;
}

// Pairs each sale with its commission (same order and payout state);
// anything else (a refund, an adjustment) is a line of its own. As admin.
function toRows(entries: WalletEntry[]): SaleRow[] {
  const commissions = entries.filter((e) => e.kind === "commission");
  const rows: SaleRow[] = [];
  for (const e of entries) {
    if (e.kind === "commission") continue;
    const commission =
      e.kind === "sale"
        ? commissions.find(
            (c) => c.orderId === e.orderId && c.payoutId === e.payoutId,
          )
        : undefined;
    const commissionMinor = commission ? -commission.amountMinor : 0;
    rows.push({
      id: e.id,
      createdAt: e.createdAt,
      title: e.orderNumber
        ? `Order #${e.orderNumber}`
        : e.kind === "sale"
          ? "Sale"
          : (KIND_LABEL[e.kind] ?? e.kind),
      saleMinor: e.amountMinor,
      commissionMinor,
      netMinor: e.amountMinor - commissionMinor,
      status: rowStatus(e),
      currency: e.currency,
    });
  }
  return rows;
}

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
  accountCard,
}: {
  wallet: WalletOverview | undefined;
  isLoading: boolean;
  error: unknown;
  onRetry: () => void;
  rangeLabel: string;
  accountCard: React.ReactNode;
}) {
  const { fromMinor } = useFormatMoney();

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
      <WalletSection title="Summary">
        <FigureRow
          label="Held"
          value={fromMinor(balances.heldMinor, currency)}
          note="Released 14 days after an order is fulfilled"
        />
        <FigureRow
          label="Next payout"
          value={fromMinor(
            balances.availableMinor + balances.inPayoutMinor,
            currency,
          )}
          note="SalesCenta pays out on Mondays"
        />
        <FigureRow
          label="Paid to you"
          value={fromMinor(paidInRangeMinor, currency)}
          note={rangeLabel}
        />
      </WalletSection>

      {accountCard}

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
              meta={`${p.itemCount} sale${p.itemCount === 1 ? "" : "s"} · ${fromMinor(p.commissionMinor, p.currency)} commission`}
            />
          ))}
        </WalletSection>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  stack: { gap: 16 },
  pad: { paddingHorizontal: 16 },
});
