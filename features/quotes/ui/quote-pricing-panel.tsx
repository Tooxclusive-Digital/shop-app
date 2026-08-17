import { View, Text, Pressable, StyleSheet, TextInput } from "react-native";
import { useState } from "react";
import { useUpdateQuotePricing } from "../hooks/use-quotes";
import { useFormatMoney } from "@/shared/hooks/use-format-money";
import { Colors } from "@/shared/constants/colors";
import type { Quote } from "../types/quote.type";

// Read-only from server-committed quote fields — no client-side
// recalculation. Matches admin web's totals panel: a client-side
// re-derivation of the discount-ratio-on-tax formula previously drifted
// out of sync with the backend's recalcQuoteTotalsTx and was removed.
function EditableAmountRow({
  label,
  sublabel,
  value,
  displayValue,
  onCommit,
  disabled,
  currency,
}: {
  label: string;
  sublabel?: string;
  value: number;
  displayValue: string;
  onCommit: (next: number) => void;
  disabled?: boolean;
  currency?: string;
}) {
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState(String(value));

  const commit = () => {
    setEditing(false);
    const parsed = Number(draft);
    if (!Number.isFinite(parsed) || parsed < 0) {
      setDraft(String(value));
      return;
    }
    if (parsed !== value) onCommit(Math.trunc(parsed));
  };

  return (
    <View style={styles.row}>
      <View style={styles.rowLeft}>
        <Text style={styles.rowLabel}>{label}</Text>
        {sublabel && <Text style={styles.rowSublabel}>{sublabel}</Text>}
      </View>
      {editing ? (
        <TextInput
          style={styles.rowInput}
          value={draft}
          onChangeText={setDraft}
          onBlur={commit}
          onSubmitEditing={commit}
          keyboardType="number-pad"
          autoFocus
          selectTextOnFocus
          editable={!disabled}
        />
      ) : (
        <Pressable
          onPress={() => {
            if (disabled) return;
            setDraft(String(value));
            setEditing(true);
          }}
          disabled={disabled}
        >
          <Text style={styles.rowValue}>{displayValue}</Text>
        </Pressable>
      )}
    </View>
  );
}

type Props = {
  quote: Quote;
  isLocked?: boolean;
};

export function QuotePricingPanel({ quote, isLocked }: Props) {
  const { money } = useFormatMoney();
  const updatePricing = useUpdateQuotePricing();

  const [discountMode, setDiscountMode] = useState<"percent" | "flat">(
    Number(quote.discountPercent ?? 0) > 0 ? "percent" : "flat",
  );

  const currency = quote.currency ?? undefined;
  const discountAppliedMinor = Number(quote.discountMinor ?? 0);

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

      <EditableAmountRow
        label={
          discountMode === "percent"
            ? "Discount (%)"
            : `Discount (${currency ?? "NGN"})`
        }
        sublabel={`Applied on ${money(Number(quote.subtotalMinor ?? 0), currency)}`}
        value={
          discountMode === "percent"
            ? Number(quote.discountPercent ?? 0)
            : discountAppliedMinor
        }
        displayValue={
          discountAppliedMinor > 0
            ? `-${money(discountAppliedMinor, currency)}`
            : money(0, currency)
        }
        disabled={isLocked || updatePricing.isPending}
        currency={currency}
        onCommit={(next) =>
          updatePricing.mutate(
            discountMode === "percent"
              ? { quoteId: quote.id, discountPercent: next }
              : { quoteId: quote.id, discountMinor: next },
          )
        }
      />

      <EditableAmountRow
        label="Shipping"
        value={Number(quote.shippingMinor ?? 0)}
        displayValue={money(Number(quote.shippingMinor ?? 0), currency)}
        disabled={isLocked || updatePricing.isPending}
        currency={currency}
        onCommit={(shippingMinor) =>
          updatePricing.mutate({ quoteId: quote.id, shippingMinor })
        }
      />

      <EditableAmountRow
        label="Adjustment"
        value={Number(quote.adjustmentMinor ?? 0)}
        displayValue={money(Number(quote.adjustmentMinor ?? 0), currency)}
        disabled={isLocked || updatePricing.isPending}
        currency={currency}
        onCommit={(adjustmentMinor) =>
          updatePricing.mutate({ quoteId: quote.id, adjustmentMinor })
        }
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
  rowValue: { fontSize: 14, fontWeight: "600", color: Colors.foreground },
  rowInput: {
    borderWidth: 1,
    borderColor: Colors.primary,
    borderRadius: 8,
    paddingHorizontal: 10,
    height: 34,
    minWidth: 90,
    textAlign: "right",
    fontSize: 14,
    fontWeight: "600",
    color: Colors.foreground,
    backgroundColor: Colors.primaryLight,
  },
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
