import { View, Text, Pressable, StyleSheet, TextInput } from "react-native";
import { useState } from "react";
import { Feather } from "@expo/vector-icons";
import { Colors } from "@/shared/constants/colors";
import { Button } from "@/shared/ui/button";
import { SheetModal } from "@/shared/ui/sheet-modal";
import { SegmentedTabs } from "@/shared/ui/segmented-tabs";
import { useUpdateQuotePricing } from "../hooks/use-quotes";
import { useFormatMoney } from "@/shared/hooks/use-format-money";
import { getApiErrorMessage } from "@/shared/api/get-api-error-message";

/**
 * Discount/Shipping/Adjustment used to be inline tap-to-edit rows (see
 * quote-pricing-panel.tsx's now-removed EditableAmountRow) — silently
 * swapping a Text for a bare TextInput on tap, with no visible affordance
 * that the number was even editable. Replaced with a sheet, matching the
 * app's existing edit-item-price-sheet.tsx / edit-quote-item-price-sheet.tsx
 * convention for "edit one amount" flows: a real modal with a labelled
 * input and an explicit Save action.
 */
type Field = "discount" | "shipping" | "adjustment";

type Props = {
  open: boolean;
  onClose: () => void;
  quoteId: string;
  field: Field;
  currentValue: number;
  currency?: string;
  /** Discount only: the unit it opens in. The sheet lets you switch
   * between a percentage and an amount. */
  discountMode?: "percent" | "flat";
  /** Discount only: the percentage now, for when it's in percent. */
  currentPercent?: number;
};

const FIELD_CONFIG: Record<
  Field,
  { title: string; placeholder: string }
> = {
  discount: { title: "Discount", placeholder: "0" },
  shipping: { title: "Shipping", placeholder: "0" },
  adjustment: { title: "Adjustment", placeholder: "0" },
};

export function EditQuoteAmountSheet({
  open,
  onClose,
  quoteId,
  field,
  currentValue,
  currency,
  discountMode = "flat",
  currentPercent = 0,
}: Props) {
  const { money } = useFormatMoney();
  const updatePricing = useUpdateQuotePricing();
  const [value, setValue] = useState("");
  const [error, setError] = useState<string | null>(null);

  const config = FIELD_CONFIG[field];
  // Percentage or amount is chosen here, where the discount is entered
  // (redesign, 2026-11-06); it was a toggle on the quote page itself.
  const [mode, setMode] = useState<"percent" | "flat">(discountMode);
  const isPercent = field === "discount" && mode === "percent";
  const unitLabel = isPercent ? "%" : currency ?? "NGN";
  const current = isPercent ? currentPercent : currentValue;

  const handleOpen = () => {
    setValue(String(current));
    setError(null);
  };

  const handleSave = async () => {
    const num = Number(value);
    if (!Number.isFinite(num) || num < 0) {
      setError("Enter a valid amount");
      return;
    }
    // Naira amounts are whole; a percentage keeps two decimals (2.5%).
    const next = isPercent ? Math.round(num * 100) / 100 : Math.trunc(num);
    setError(null);
    try {
      if (field === "discount") {
        await updatePricing.mutateAsync(
          isPercent
            ? { quoteId, discountPercent: next }
            : { quoteId, discountMinor: next },
        );
      } else if (field === "shipping") {
        await updatePricing.mutateAsync({ quoteId, shippingMinor: next });
      } else {
        await updatePricing.mutateAsync({ quoteId, adjustmentMinor: next });
      }
      onClose();
    } catch (e: any) {
      setError(getApiErrorMessage(e) ?? "Could not update — please try again.");
    }
  };

  return (
    <SheetModal
      visible={open}
      onClose={onClose}
      onShow={handleOpen}
      keyboardAvoiding
      padded={false}
      showHandle
    >
      <View style={styles.header}>
        <Text style={styles.title}>{config.title}</Text>
        <Pressable onPress={onClose} hitSlop={8}>
          <Feather name="x" size={22} color={Colors.placeholder} />
        </Pressable>
      </View>

      <View style={styles.body}>
        <View style={styles.currentBox}>
          <Text style={styles.currentLabel}>Current</Text>
          <Text style={styles.currentValue}>
            {isPercent ? `${current}%` : money(current, currency)}
          </Text>
        </View>

        {field === "discount" && (
          <SegmentedTabs
            variant="segmented"
            tabs={[
              { label: "Percentage", value: "percent" as const },
              { label: `Amount (${currency ?? "NGN"})`, value: "flat" as const },
            ]}
            value={mode}
            onChange={(next) => {
              setMode(next);
              setValue(String(next === "percent" ? currentPercent : currentValue));
              setError(null);
            }}
          />
        )}

        <Text style={styles.label}>New amount ({unitLabel})</Text>
        <TextInput
          style={styles.input}
          value={value}
          onChangeText={setValue}
          keyboardType="decimal-pad"
          placeholder={config.placeholder}
          placeholderTextColor={Colors.placeholder}
          autoFocus
          selectTextOnFocus
        />

        {error && (
          <View style={styles.errorBox}>
            <Text style={styles.errorText}>{error}</Text>
          </View>
        )}

        <Button onPress={handleSave} loading={updatePricing.isPending}>
          Save
        </Button>
      </View>
    </SheetModal>
  );
}

const styles = StyleSheet.create({
  header: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    padding: 16,
    borderBottomWidth: 1,
    borderBottomColor: Colors.borderFaint,
  },
  title: { fontSize: 17, fontWeight: "600", color: Colors.foreground },
  body: { padding: 20, gap: 12 },
  currentBox: {
    backgroundColor: Colors.muted,
    borderRadius: 12,
    padding: 12,
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  currentLabel: { fontSize: 13, color: Colors.placeholder },
  currentValue: { fontSize: 14, fontWeight: "600", color: Colors.foreground },
  label: { fontSize: 12, fontWeight: "600", color: Colors.placeholder },
  input: {
    borderWidth: 1,
    borderColor: Colors.border,
    borderRadius: 12,
    paddingHorizontal: 14,
    height: 48,
    fontSize: 16,
    color: Colors.foreground,
    backgroundColor: Colors.card,
  },
  errorBox: {
    backgroundColor: Colors.errorLight,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: "#fecaca",
    padding: 12,
  },
  errorText: { fontSize: 13, color: Colors.error },
});
