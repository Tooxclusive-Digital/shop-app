import { format } from "date-fns";
import { useFormatMoney } from "@/shared/hooks/use-format-money";
import type { WalletPayout } from "../types/wallet.type";
import { SALE_STATUS, type SaleRow } from "./international-rows";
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

/** When the money for a sale reaches the merchant, in words. */
function releaseText(row: SaleRow) {
  switch (row.status) {
    case "held":
      return "14 days after the order is fulfilled";
    case "available":
      return "In the next Monday payout";
    case "in_payout":
      return "In a payout on its way to your bank";
    case "paid":
      return "Paid to your bank";
  }
}

/** A sale (or a refund/adjustment line) in SalesCenta's wallet. */
export function SaleDetailSheet({
  row,
  onClose,
}: {
  row: SaleRow | null;
  onClose: () => void;
}) {
  const { fromMinor } = useFormatMoney();
  if (!row) return null;
  const isSale = row.kind === "sale";

  return (
    <DetailSheet
      open
      onClose={onClose}
      title={row.title}
      amount={fromMinor(row.netMinor, row.currency)}
      status={SALE_STATUS[row.status]}
    >
      {isSale ? (
        <Breakdown
          lines={[
            { label: "Sale", value: fromMinor(row.saleMinor, row.currency) },
            {
              label: "Commission (1%)",
              value: `−${fromMinor(row.commissionMinor, row.currency)}`,
            },
            {
              label: "You get",
              value: fromMinor(row.netMinor, row.currency),
              strong: true,
            },
          ]}
        />
      ) : null}
      <MetaGrid
        items={[
          { label: "Date", value: dateTime(row.createdAt) },
          { label: "Paid out", value: releaseText(row) },
          ...(row.availableAt
            ? [{ label: "Released", value: shortDate(row.availableAt) }]
            : []),
          ...(row.note ? [{ label: "Note", value: row.note }] : []),
        ]}
      />
      <ViewOrderButton orderId={row.orderId} onClose={onClose} />
    </DetailSheet>
  );
}

/** A payout SalesCenta sent (or is sending), and the sales it covered. */
export function WalletPayoutDetailSheet({
  payout,
  rows,
  onClose,
}: {
  payout: WalletPayout | null;
  /** The International tab's rows; the ones in this payout are listed. */
  rows: SaleRow[];
  onClose: () => void;
}) {
  const { fromMinor } = useFormatMoney();
  if (!payout) return null;
  const currency = payout.currency;
  const inPayout = rows.filter((r) => r.payoutId === payout.id);

  return (
    <DetailSheet
      open
      onClose={onClose}
      title={`Payout · ${shortDate(payout.paidAt ?? payout.createdAt)}`}
      amount={fromMinor(payout.paidOutMinor, currency)}
      status={payoutStatus(payout.status)}
    >
      <Breakdown
        lines={[
          { label: "Sales", value: fromMinor(payout.salesMinor, currency) },
          {
            label: "Commission",
            value: `−${fromMinor(payout.commissionMinor, currency)}`,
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
            value: fromMinor(payout.paidOutMinor, currency),
            strong: true,
          },
        ]}
      />
      <MetaGrid
        items={[
          { label: "Created", value: shortDate(payout.createdAt) },
          {
            label: payout.status === "failed" ? "Failed" : "Paid",
            value:
              payout.status === "failed"
                ? (payout.failureReason ?? "—")
                : payout.paidAt
                  ? shortDate(payout.paidAt)
                  : "Not yet",
          },
          {
            label: "Sales",
            value: `${payout.itemCount}`,
          },
        ]}
      />
      <DetailList title="Sales in this payout">
        {inPayout.length === 0 ? (
          <SheetNote text="Its sales are outside the date range shown. Pick a longer range to see them." />
        ) : (
          inPayout.map((r) => (
            <DetailListRow
              key={r.id}
              title={r.title}
              meta={shortDate(r.createdAt)}
              amount={fromMinor(r.netMinor, r.currency)}
              onPress={
                r.orderId ? () => openOrder(r.orderId!, onClose) : undefined
              }
            />
          ))
        )}
      </DetailList>
      {payout.status === "pending_approval" ? (
        <SheetNote text="Scheduled: SalesCenta sends it once it's approved." />
      ) : null}
    </DetailSheet>
  );
}
