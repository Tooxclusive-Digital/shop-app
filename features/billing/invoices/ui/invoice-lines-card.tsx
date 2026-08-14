import {
  View,
  Text,
  StyleSheet,
  Pressable,
  Modal,
  FlatList,
} from "react-native";
import { useState } from "react";
import { Feather } from "@expo/vector-icons";
import { useFormatMoney } from "@/shared/hooks/use-format-money";
import { minorToMajor } from "../utils/invoice.utils";
import { useUpdateInvoiceLine } from "../hooks/use-invoices";
import { Colors } from "@/shared/constants/colors";
import type { InvoiceLine, Invoice } from "../types/invoice.type";
import type { Tax } from "../hooks/use-taxes";

type Props = {
  lines: InvoiceLine[];
  inv: Invoice;
  taxes?: Tax[];
  isDraft?: boolean;
  invoiceId?: string;
};

// Helper to format rate cleanly
function formatRate(rateBps: number): string {
  const pct = rateBps / 100;
  // Remove trailing zeros: 7.50 → 7.5, 10.00 → 10
  return parseFloat(pct.toFixed(2)).toString();
}

function TaxSelector({
  line,
  taxes,
  invoiceId,
}: {
  line: InvoiceLine;
  taxes: Tax[];
  invoiceId: string;
}) {
  const [open, setOpen] = useState(false);
  const updateLine = useUpdateInvoiceLine();

  const currentTax = taxes.find((t) => t.id === line.taxId);
  const label = currentTax
    ? `${currentTax.name} (${formatRate(currentTax.rateBps)}%)`
    : "No tax";

  const handleSelect = async (taxId: string | null) => {
    setOpen(false);
    try {
      await updateLine.mutateAsync({
        invoiceId,
        lineId: line.id,
        input: { taxId },
      });
    } catch (e: any) {
      // silent — query will refetch
    }
  };

  return (
    <>
      <Pressable style={styles.taxSelector} onPress={() => setOpen(true)}>
        <Text style={styles.taxSelectorText}>{label}</Text>
        <Feather name="chevron-down" size={12} color={Colors.placeholder} />
      </Pressable>

      <Modal
        visible={open}
        transparent
        animationType="slide"
        onRequestClose={() => setOpen(false)}
      >
        <Pressable style={styles.backdrop} onPress={() => setOpen(false)} />
        <View style={styles.pickerSheet}>
          <View style={styles.pickerHandle} />
          <View style={styles.pickerHeader}>
            <Text style={styles.pickerTitle}>Select Tax</Text>
            <Pressable onPress={() => setOpen(false)} hitSlop={8}>
              <Feather name="x" size={20} color={Colors.placeholder} />
            </Pressable>
          </View>

          {/* No tax option */}
          <Pressable
            style={[styles.taxOption, !line.taxId && styles.taxOptionActive]}
            onPress={() => handleSelect(null)}
          >
            <Text
              style={[
                styles.taxOptionText,
                !line.taxId && styles.taxOptionTextActive,
              ]}
            >
              No tax
            </Text>
            {!line.taxId && (
              <Feather name="check" size={18} color={Colors.primary} />
            )}
          </Pressable>

          <FlatList
            data={taxes}
            keyExtractor={(t) => t.id}
            renderItem={({ item: tax }) => (
              <Pressable
                style={[
                  styles.taxOption,
                  line.taxId === tax.id && styles.taxOptionActive,
                ]}
                onPress={() => handleSelect(tax.id)}
              >
                <View>
                  <Text
                    style={[
                      styles.taxOptionText,
                      line.taxId === tax.id && styles.taxOptionTextActive,
                    ]}
                  >
                    {tax.name}
                  </Text>
                  <Text style={styles.taxOptionRate}>
                    {formatRate(tax.rateBps)}%
                  </Text>
                </View>
                {line.taxId === tax.id && (
                  <Feather name="check" size={18} color={Colors.primary} />
                )}
              </Pressable>
            )}
            ListFooterComponent={<View style={{ height: 40 }} />}
          />
        </View>
      </Modal>
    </>
  );
}

export function InvoiceLinesCard({
  lines,
  inv,
  taxes = [],
  isDraft = false,
  invoiceId,
}: Props) {
  const { money } = useFormatMoney();
  const sorted = [...lines].sort((a, b) => a.position - b.position);
  const hasDiscount = Number((inv as any).discountMinor ?? 0) > 0;
  const hasTax = Number(inv.taxMinor ?? 0) > 0;
  const hasPaid = Number(inv.paidMinor ?? 0) > 0;

  return (
    <View style={styles.card}>
      <Text style={styles.cardTitle}>Line Items</Text>

      {sorted.map((line, i) => {
        const isShipping = line.meta?.kind === "shipping";
        const qty = Number(line.quantity ?? 1);
        const unitPrice = money(minorToMajor(line.unitPriceMinor), inv.currency);
        const lineTotal = money(minorToMajor(line.lineTotalMinor), inv.currency);

        // Read-only tax label for non-draft
        const readOnlyTaxLabel = isShipping
          ? null
          : line.taxName
            ? `${line.taxName} (${formatRate(line.taxRateBps)}%)`
            : null;

        return (
          <View
            key={line.id}
            style={[
              styles.lineRow,
              i < sorted.length - 1 && styles.lineRowBorder,
              isShipping && styles.shippingRow,
            ]}
          >
            <View style={styles.lineLeft}>
              <Text style={styles.lineDesc}>{line.description}</Text>
              <Text style={styles.lineMeta}>
                {qty} × {unitPrice}
              </Text>

              {/* Tax — editable on draft, read-only otherwise */}
              {!isShipping &&
                (isDraft && invoiceId ? (
                  <TaxSelector
                    line={line}
                    taxes={taxes}
                    invoiceId={invoiceId}
                  />
                ) : readOnlyTaxLabel ? (
                  <View style={styles.taxChip}>
                    <Text style={styles.taxChipText}>{readOnlyTaxLabel}</Text>
                  </View>
                ) : null)}

              {isShipping && (
                <View style={styles.shippingChip}>
                  <Text style={styles.shippingChipText}>Shipping</Text>
                </View>
              )}
            </View>

            <Text style={styles.lineTotal}>{lineTotal}</Text>
          </View>
        );
      })}

      {/* Totals */}
      <View style={styles.totals}>
        <View style={styles.totalRow}>
          <Text style={styles.totalLabel}>Subtotal</Text>
          <Text style={styles.totalValue}>
            {money(minorToMajor(inv.subtotalMinor), inv.currency)}
          </Text>
        </View>

        {hasDiscount && (
          <View style={styles.totalRow}>
            <Text style={[styles.totalLabel, { color: Colors.error }]}>
              Discount
            </Text>
            <Text style={[styles.totalValue, { color: Colors.error }]}>
              -{money(minorToMajor((inv as any).discountMinor), inv.currency)}
            </Text>
          </View>
        )}

        {hasTax && (
          <View style={styles.totalRow}>
            <Text style={styles.totalLabel}>VAT / Tax</Text>
            <Text style={styles.totalValue}>
              {money(minorToMajor(inv.taxMinor), inv.currency)}
            </Text>
          </View>
        )}

        <View style={[styles.totalRow, styles.grandTotalRow]}>
          <Text style={styles.grandTotalLabel}>Total</Text>
          <Text style={styles.grandTotalValue}>
            {money(minorToMajor(inv.totalMinor), inv.currency)}
          </Text>
        </View>

        {hasPaid && (
          <>
            <View style={[styles.totalRow, styles.paidRow]}>
              <Text style={styles.totalLabel}>Paid</Text>
              <Text style={[styles.totalValue, { color: Colors.success }]}>
                -{money(minorToMajor(inv.paidMinor), inv.currency)}
              </Text>
            </View>
            <View style={styles.balanceRow}>
              <Text style={styles.balanceLabel}>Balance Due</Text>
              <Text
                style={[
                  styles.balanceValue,
                  {
                    color: inv.balanceMinor > 0 ? Colors.error : Colors.success,
                  },
                ]}
              >
                {money(minorToMajor(inv.balanceMinor), inv.currency)}
              </Text>
            </View>
          </>
        )}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: Colors.card,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: Colors.border,
    padding: 16,
  },
  cardTitle: {
    fontSize: 15,
    fontWeight: "600",
    color: Colors.foreground,
    marginBottom: 12,
  },
  lineRow: {
    flexDirection: "row",
    alignItems: "flex-start",
    justifyContent: "space-between",
    paddingVertical: 10,
    gap: 12,
  },
  lineRowBorder: {
    borderBottomWidth: 1,
    borderBottomColor: Colors.borderFaint,
  },
  shippingRow: {
    backgroundColor: Colors.muted,
    marginHorizontal: -16,
    paddingHorizontal: 16,
  },
  lineLeft: { flex: 1, gap: 4 },
  lineDesc: { fontSize: 13, fontWeight: "600", color: Colors.foreground },
  lineMeta: { fontSize: 11, color: Colors.placeholder },
  taxSelector: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    alignSelf: "flex-start",
    paddingHorizontal: 8,
    paddingVertical: 4,
    backgroundColor: Colors.primaryLight,
    borderRadius: 6,
    borderWidth: 1,
    borderColor: Colors.border,
    marginTop: 2,
  },
  taxSelectorText: { fontSize: 11, fontWeight: "600", color: Colors.primary },
  taxChip: {
    alignSelf: "flex-start",
    paddingHorizontal: 7,
    paddingVertical: 2,
    backgroundColor: Colors.warningLight,
    borderRadius: 6,
    marginTop: 2,
  },
  taxChipText: { fontSize: 10, fontWeight: "600", color: Colors.warning },
  shippingChip: {
    alignSelf: "flex-start",
    paddingHorizontal: 7,
    paddingVertical: 2,
    backgroundColor: Colors.infoLight,
    borderRadius: 6,
    marginTop: 2,
  },
  shippingChipText: { fontSize: 10, fontWeight: "600", color: Colors.info },
  lineTotal: {
    fontSize: 13,
    fontWeight: "600",
    color: Colors.foreground,
    flexShrink: 0,
  },
  totals: {
    borderTopWidth: 1,
    borderTopColor: Colors.border,
    marginTop: 8,
    paddingTop: 12,
    gap: 8,
  },
  totalRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  totalLabel: { fontSize: 13, color: Colors.placeholder },
  totalValue: { fontSize: 13, fontWeight: "500", color: Colors.foreground },
  grandTotalRow: {
    marginTop: 4,
    paddingTop: 8,
    borderTopWidth: 1,
    borderTopColor: Colors.borderFaint,
  },
  grandTotalLabel: {
    fontSize: 15,
    fontWeight: "600",
    color: Colors.foreground,
  },
  grandTotalValue: {
    fontSize: 17,
    fontWeight: "600",
    color: Colors.foreground,
  },
  paidRow: {
    marginTop: 4,
    paddingTop: 8,
    borderTopWidth: 1,
    borderTopColor: Colors.borderFaint,
  },
  balanceRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingTop: 4,
  },
  balanceLabel: { fontSize: 14, fontWeight: "600", color: Colors.foreground },
  balanceValue: { fontSize: 16, fontWeight: "600" },
  backdrop: { flex: 1, backgroundColor: Colors.black40 },
  pickerSheet: {
    backgroundColor: Colors.card,
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    maxHeight: "60%",
  },
  pickerHandle: {
    width: 40,
    height: 4,
    backgroundColor: Colors.border,
    borderRadius: 2,
    alignSelf: "center",
    marginTop: 12,
  },
  pickerHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    padding: 16,
    borderBottomWidth: 1,
    borderBottomColor: Colors.borderFaint,
  },
  pickerTitle: { fontSize: 17, fontWeight: "600", color: Colors.foreground },
  taxOption: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 20,
    paddingVertical: 14,
    borderBottomWidth: 1,
    borderBottomColor: Colors.borderFaint,
  },
  taxOptionActive: { backgroundColor: Colors.primaryLight },
  taxOptionText: { fontSize: 14, fontWeight: "600", color: Colors.foreground },
  taxOptionTextActive: { color: Colors.primary },
  taxOptionRate: { fontSize: 12, color: Colors.placeholder, marginTop: 2 },
});
