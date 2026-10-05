import { View, ActivityIndicator, StyleSheet } from "react-native";
import { format } from "date-fns";
import { Colors } from "@/shared/constants/colors";
import { useFormatMoney } from "@/shared/hooks/use-format-money";
import { usePayoutDetail } from "../hooks/use-wallet";
import type { Payout, PayoutTransaction } from "../types/wallet.type";
import {
  Breakdown,
  DetailList,
  DetailListRow,
  DetailSheet,
  MetaGrid,
  SheetNote,
  ViewOrderButton,
  openOrder,
} from "./wallet-detail-sheet";
import { payoutStatus, shortDate } from "./wallet-parts";

const dateTime = (iso: string | null) =>
  iso ? format(new Date(iso), "d MMM yyyy, HH:mm") : "—";

const capitalise = (text: string) =>
  text.charAt(0).toUpperCase() + text.slice(1).replace(/_/g, " ");

/** A Paystack payout: what made up the amount, and the payments in it. */
export function PayoutDetailSheet({
  payout,
  onClose,
}: {
  payout: Payout | null;
  onClose: () => void;
}) {
  const { fromMinor } = useFormatMoney();
  const day = payout?.settlementDate?.slice(0, 10) ?? null;
  const { data, isLoading, isError } = usePayoutDetail(payout?.id, day);

  if (!payout) return null;
  const currency = payout.currency;
  const transactions = data?.available ? data.transactions : [];

  return (
    <DetailSheet
      open
      onClose={onClose}
      title={`Payout · ${shortDate(payout.settlementDate)}`}
      amount={fromMinor(payout.paidOutMinor ?? 0, currency)}
      status={payoutStatus(payout.status)}
    >
      <Breakdown
        lines={[
          {
            label: "Sales",
            value: fromMinor(payout.salesMinor ?? 0, currency),
          },
          {
            label: "Fees",
            value: `−${fromMinor(payout.feesMinor ?? 0, currency)}`,
          },
          ...(payout.deductionsMinor
            ? [
                {
                  label: "Deductions",
                  value: `−${fromMinor(payout.deductionsMinor, currency)}`,
                },
              ]
            : []),
          {
            label: "Paid to your bank",
            value: fromMinor(payout.paidOutMinor ?? 0, currency),
            strong: true,
          },
        ]}
      />

      <DetailList
        title={
          transactions.length
            ? `Payments in this payout (${transactions.length})`
            : "Payments in this payout"
        }
      >
        {isLoading ? (
          <View style={styles.loading}>
            <ActivityIndicator color={Colors.primary} />
          </View>
        ) : isError ? (
          <SheetNote text="Couldn't load the payments in this payout. Close this and open it again to retry." />
        ) : transactions.length === 0 ? (
          <SheetNote text="No payments found for this payout." />
        ) : (
          transactions.map((t) => (
            <DetailListRow
              key={t.reference}
              title={t.orderNumber ? `Order #${t.orderNumber}` : t.reference}
              meta={[
                shortDate(t.paidAt),
                t.channel ? capitalise(t.channel) : null,
              ]
                .filter(Boolean)
                .join(" · ")}
              amount={fromMinor(t.merchantMinor ?? 0, currency)}
              onPress={
                t.orderId ? () => openOrder(t.orderId!, onClose) : undefined
              }
            />
          ))
        )}
      </DetailList>
    </DetailSheet>
  );
}

/** A payment Paystack hasn't paid out yet: what you'll receive and why. */
export function AwaitingPaymentSheet({
  payment,
  currency,
  onClose,
}: {
  payment: PayoutTransaction | null;
  currency: string;
  onClose: () => void;
}) {
  const { fromMinor } = useFormatMoney();
  if (!payment) return null;

  const fees = [
    {
      label: "Paystack fee",
      value: `−${fromMinor(payment.paystackFeeMinor ?? 0, currency)}`,
    },
    ...(payment.platformFeeMinor
      ? [
          {
            label: "SalesCenta fee",
            value: `−${fromMinor(payment.platformFeeMinor, currency)}`,
          },
        ]
      : []),
  ];

  return (
    <DetailSheet
      open
      onClose={onClose}
      title={payment.orderNumber ? `Order #${payment.orderNumber}` : "Payment"}
      amount={fromMinor(payment.merchantMinor ?? 0, currency)}
      status={{ label: "Awaiting payout", color: Colors.pendingText }}
    >
      <Breakdown
        lines={[
          {
            label: "Customer paid",
            value: fromMinor(payment.amountMinor ?? 0, currency),
          },
          ...fees,
          {
            label: "You'll receive",
            value: fromMinor(payment.merchantMinor ?? 0, currency),
            strong: true,
          },
        ]}
      />
      <MetaGrid
        items={[
          { label: "Paid", value: dateTime(payment.paidAt) },
          {
            label: "Channel",
            value: payment.channel ? capitalise(payment.channel) : "—",
          },
          { label: "Reference", value: payment.reference },
        ]}
      />
      <ViewOrderButton orderId={payment.orderId} onClose={onClose} />
    </DetailSheet>
  );
}

const styles = StyleSheet.create({
  loading: { paddingVertical: 20, alignItems: "center" },
});
