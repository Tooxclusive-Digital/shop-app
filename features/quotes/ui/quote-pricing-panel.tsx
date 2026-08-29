import { View, Text, Pressable, StyleSheet } from "react-native";
import { useState } from "react";
import { Feather } from "@expo/vector-icons";
import { useFormatMoney } from "@/shared/hooks/use-format-money";
import { Colors } from "@/shared/constants/colors";
import type { Quote } from "../types/quote.type";
import { EditQuoteAmountSheet } from "./edit-quote-amount-sheet";

// Read-only from server-committed quote fields — no client-side
// recalculation. Matches admin web's totals panel: a client-side
// re-derivation of the discount-ratio-on-tax formula previously drifted
// out of sync with the backend's recalcQuoteTotalsTx and was removed.
function AmountRow({
  label,
  sublabel,
  displayValue,
  onPress,
  disabled,
}: {
  label: string;
  sublabel?: string;
  displayValue: string;
  onPress: () => void;
  disabled?: boolean;
}) {
  return (
    <View style={styles.row}>
      <View style={styles.rowLeft}>
        <Text style={styles.rowLabel}>{label}</Text>
        {sublabel && <Text style={styles.rowSublabel}>{sublabel}</Text>}
      </View>
      <Pressable
        style={styles.rowValuePressable}
        onPress={onPress}
        disabled={disabled}
      >
        <Text style={styles.rowValue}>{displayValue}</Text>
        {!disabled && (
          <Feather name="edit-2" size={12} color={Colors.placeholder} />
        )}
      </Pressable>
    </View>
  );
}

type Props = {
  quote: Quote;
  isLocked?: boolean;
};

type EditingField = "discount" | "shipping" | "adjustment" | null;

export function QuotePricingPanel({ quote, isLocked }: Props) {
  const { money } = useFormatMoney();

  const [discountMode, setDiscountMode] = useState<"percent" | "flat">(
    Number(quote.discountPercent ?? 0) > 0 ? "percent" : "flat",
  );
  const [editingField, setEditingField] = useState<EditingField>(null);

  const currency = quote.currency ?? undefined;
  const discountAppliedMinor = Number(quote.discountMinor ?? 0);
  const disabled = isLocked;

  return (
    <View style={styles.panel}>
      <View style={styles.totalRow}>
        <Text style={styles.totalLabel}>Sub Total</Text>
        <Text style={styles.totalValue}>
          {money(Number(quote.subtotalMinor ?? 0), currency)}
        </Text>
      </View>

      <View style={styles.discountHeader}>
        <Text style={styles.rowLabel}>Discount</Text>
        {!isLocked && (
          <View style={styles.modeToggle}>
            <Pressable
              style={[
                styles.modeBtn,
                discountMode === "percent" && styles.modeBtnActive,
              ]}
              onPress={() => setDiscountMode("percent")}
            >
              <Text
                style={[
                  styles.modeBtnText,
                  discountMode === "percent" && styles.modeBtnTextActive,
                ]}
              >
                %
              </Text>
            </Pressable>
            <Pressable
              style={[
                styles.modeBtn,
                discountMode === "flat" && styles.modeBtnActive,
              ]}
              onPress={() => setDiscountMode("flat")}
            >
              <Text
                style={[
                  styles.modeBtnText,
                  discountMode === "flat" && styles.modeBtnTextActive,
                ]}
              >
                {currency ?? "NGN"}
              </Text>
            </Pressable>
          </View>
        )}
      </View>

      <AmountRow
        label={
          discountMode === "percent"
            ? "Discount (%)"
            : `Discount (${currency ?? "NGN"})`
        }
        sublabel={`Applied on ${money(Number(quote.subtotalMinor ?? 0), currency)}`}
        displayValue={
          discountAppliedMinor > 0
            ? `-${money(discountAppliedMinor, currency)}`
            : money(0, currency)
        }
        disabled={disabled}
        onPress={() => setEditingField("discount")}
      />

      <AmountRow
        label="Shipping"
        displayValue={money(Number(quote.shippingMinor ?? 0), currency)}
        disabled={disabled}
        onPress={() => setEditingField("shipping")}
      />

      <AmountRow
        label="Adjustment"
        displayValue={money(Number(quote.adjustmentMinor ?? 0), currency)}
        disabled={disabled}
        onPress={() => setEditingField("adjustment")}
      />

      <View style={[styles.totalRow, styles.divider]}>
        <Text style={styles.rowLabel}>Tax</Text>
        <Text style={styles.rowValue}>
          {money(Number(quote.taxMinor ?? 0), currency)}
        </Text>
      </View>

      <View style={[styles.totalRow, styles.divider]}>
        <Text style={styles.grandTotalLabel}>Total ({currency ?? "NGN"})</Text>
        <Text style={styles.grandTotalValue}>
          {money(Number(quote.totalMinor ?? 0), currency)}
        </Text>
      </View>

      {editingField && (
        <EditQuoteAmountSheet
          open={!!editingField}
          onClose={() => setEditingField(null)}
          quoteId={quote.id}
          field={editingField}
          currency={currency}
          discountMode={discountMode}
          currentValue={
            editingField === "discount"
              ? discountMode === "percent"
                ? Number(quote.discountPercent ?? 0)
                : discountAppliedMinor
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
  panel: { gap: 10 },
  discountHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginTop: 6,
  },
  modeToggle: {
    flexDirection: "row",
    borderRadius: 8,
    borderWidth: 1,
    borderColor: Colors.border,
    overflow: "hidden",
  },
  modeBtn: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    backgroundColor: Colors.background,
  },
  modeBtnActive: { backgroundColor: Colors.primaryLight },
  modeBtnText: { fontSize: 12, fontWeight: "600", color: Colors.placeholder },
  modeBtnTextActive: { color: Colors.primary },
  row: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 12,
  },
  rowLeft: { flex: 1 },
  rowLabel: { fontSize: 13, color: Colors.placeholder },
  rowSublabel: { fontSize: 11, color: Colors.subtle, marginTop: 2 },
  rowValuePressable: { flexDirection: "row", alignItems: "center", gap: 6 },
  rowValue: { fontSize: 14, fontWeight: "600", color: Colors.foreground },
  totalRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  totalLabel: { fontSize: 13, color: Colors.placeholder },
  totalValue: { fontSize: 14, fontWeight: "600", color: Colors.foreground },
  divider: {
    borderTopWidth: 1,
    borderTopColor: Colors.borderFaint,
    paddingTop: 10,
  },
  grandTotalLabel: { fontSize: 14, fontWeight: "600", color: Colors.foreground },
  grandTotalValue: { fontSize: 16, fontWeight: "600", color: Colors.foreground },
});
