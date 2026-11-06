import { View, Text, StyleSheet } from "react-native";
import { useState } from "react";
import { useFormatMoney } from "@/shared/hooks/use-format-money";
import { Colors } from "@/shared/constants/colors";
import { KeyValueRow } from "@/shared/ui/key-value-row";
import type { Quote } from "../types/quote.type";
import { EditQuoteAmountSheet } from "./edit-quote-amount-sheet";

type Props = {
  quote: Quote;
  isLocked?: boolean;
};

type EditingField = "discount" | "shipping" | "adjustment" | null;

/**
 * How the quote's total is reached, as rows (redesign, 2026-11-06).
 * Discount, shipping and adjustment open their sheet when tapped, while
 * the quote can still change; the discount's percentage-or-amount choice
 * is in that sheet (it was a toggle here). The *Minor fields hold major
 * units, as everywhere else on the quote.
 */
export function QuotePricingPanel({ quote, isLocked }: Props) {
  const { money } = useFormatMoney();
  const [editingField, setEditingField] = useState<EditingField>(null);

  const currency = quote.currency ?? undefined;
  const discount = Number(quote.discountMinor ?? 0);
  const percent = Number(quote.discountPercent ?? 0);
  const edit = (field: Exclude<EditingField, null>) =>
    isLocked ? undefined : () => setEditingField(field);
  const none = <Text style={styles.none}>None</Text>;

  return (
    <View>
      <KeyValueRow
        label="Subtotal"
        value={money(Number(quote.subtotalMinor ?? 0), currency)}
      />
      <KeyValueRow
        label={percent > 0 ? `Discount (${percent}%)` : "Discount"}
        value={discount > 0 ? `−${money(discount, currency)}` : none}
        onPress={edit("discount")}
      />
      <KeyValueRow
        label="Shipping"
        value={
          Number(quote.shippingMinor ?? 0) > 0
            ? money(Number(quote.shippingMinor), currency)
            : none
        }
        onPress={edit("shipping")}
      />
      <KeyValueRow
        label="Adjustment"
        value={
          Number(quote.adjustmentMinor ?? 0) !== 0
            ? money(Number(quote.adjustmentMinor), currency)
            : none
        }
        onPress={edit("adjustment")}
      />
      <KeyValueRow
        label="Tax"
        value={money(Number(quote.taxMinor ?? 0), currency)}
      />
      <KeyValueRow
        label="Total"
        value={money(Number(quote.totalMinor ?? 0), currency)}
        strong
        last
      />

      {editingField && (
        <EditQuoteAmountSheet
          open={!!editingField}
          onClose={() => setEditingField(null)}
          quoteId={quote.id}
          field={editingField}
          currency={currency}
          discountMode={percent > 0 ? "percent" : "flat"}
          currentPercent={percent}
          currentValue={
            editingField === "discount"
              ? discount
              : editingField === "shipping"
                ? Number(quote.shippingMinor ?? 0)
                : Number(quote.adjustmentMinor ?? 0)
          }
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  none: { fontSize: 15, fontWeight: "500", color: Colors.placeholder },
});
