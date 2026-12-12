import {
  View,
  Text,
  Pressable,
  StyleSheet,
  TextInput,
  ScrollView,
} from "react-native";
import { useState } from "react";
import { Feather } from "@expo/vector-icons";
import { useAdjustInventory } from "../hooks/use-inventory";
import { Button } from "@/shared/ui/button";
import { Colors } from "@/shared/constants/colors";
import type { InventoryOverviewRow } from "../types/inventory.type";
import { SheetModal } from "@/shared/ui/sheet-modal";
import { SegmentedTabs } from "@/shared/ui/segmented-tabs";
import { getApiErrorMessage } from "@/shared/api/get-api-error-message";
import { useOneLocation } from "@/shared/hooks/use-one-location";
import {
  reasonsFor,
  type AdjustmentReason,
} from "../lib/adjustment-reasons";

type Props = {
  open: boolean;
  onClose: () => void;
  row: InventoryOverviewRow;
  locationId: string;
};

export function AdjustInventorySheet({
  open,
  onClose,
  row,
  locationId,
}: Props) {
  const adjust = useAdjustInventory();
  // Merchants think "add 5" or "remove 3", not signed numbers — the
  // direction toggle applies the sign; the API still receives one delta.
  const [direction, setDirection] = useState<"add" | "remove">("add");
  const [amount, setAmount] = useState("1");
  const [reason, setReason] = useState<AdjustmentReason | null>(null);
  const [notes, setNotes] = useState("");
  const [error, setError] = useState<string | null>(null);
  const oneLocation = useOneLocation();

  // A fresh form each time the sheet opens, set while rendering rather
  // than in an effect so the first frame already shows it.
  const [wasOpen, setWasOpen] = useState(open);
  if (open !== wasOpen) {
    setWasOpen(open);
    if (open) {
      setDirection("add");
      setAmount("1");
      setReason(null);
      setNotes("");
      setError(null);
    }
  }

  const signedDelta =
    (direction === "remove" ? -1 : 1) * Math.abs(Number(amount) || 0);

  const handleSave = async () => {
    if (!Number.isFinite(signedDelta) || signedDelta === 0) {
      setError("Enter how many items to add or remove");
      return;
    }
    if (!reason) {
      setError("Choose a reason");
      return;
    }
    if (reason === "other" && !notes.trim()) {
      setError("Say what the change is for");
      return;
    }
    setError(null);
    try {
      await adjust.mutateAsync({
        productVariantId: row.variantId,
        locationId,
        delta: signedDelta,
        reason,
        notes: notes.trim() || undefined,
      });
      onClose();
    } catch (e) {
      setError(getApiErrorMessage(e) ?? "Could not update stock — try again.");
    }
  };

  const newOnHand = row.onHand + signedDelta;

  return (
    <SheetModal
      visible={open}
      onClose={onClose}
      keyboardAvoiding
      padded={false}
      showHandle={true}
      sheetStyle={{ maxHeight: "85%" }}
    >
<View style={styles.header}>
          <View style={styles.headerLeft}>
            <Text style={styles.title}>Adjust Stock</Text>
            <Text style={styles.subtitle} numberOfLines={1}>
              {row.productName}
              {row.variantTitle ? ` · ${row.variantTitle}` : ""}
              {row.sku ? ` · ${row.sku}` : ""}
            </Text>
          </View>
          <Pressable onPress={onClose} hitSlop={8}>
            <Feather name="x" size={22} color={Colors.placeholder} />
          </Pressable>
        </View>

        <ScrollView style={styles.body} keyboardShouldPersistTaps="handled">
          {/* Current stock summary */}
          <View style={styles.stockSummary}>
            <View style={styles.stockItem}>
              <Text style={styles.stockLabel}>On Hand</Text>
              <Text style={styles.stockValue}>{row.onHand}</Text>
            </View>
            <View style={styles.stockDivider} />
            <View style={styles.stockItem}>
              <Text style={styles.stockLabel}>In Stock</Text>
              <Text style={styles.stockValue}>{row.inStock}</Text>
            </View>
            <View style={styles.stockDivider} />
            <View style={styles.stockItem}>
              <Text style={styles.stockLabel}>Reserved</Text>
              <Text style={styles.stockValue}>{row.committed}</Text>
            </View>
          </View>

          {row.lowStock && (
            <View style={styles.lowStockWarning}>
              <Feather
                name="alert-triangle"
                size={14}
                color={Colors.warning}
              />
              <Text style={styles.lowStockText}>Low stock</Text>
            </View>
          )}
          {row.notStocked && (
            <Text style={styles.notStockedText}>
              {oneLocation
                ? "No stock yet. Adding stock starts it."
                : "Not stocked here yet. Adding stock starts it here."}
            </Text>
          )}

          {/* Add / Remove + amount */}
          <Text style={styles.label}>What happened?</Text>
          <SegmentedTabs
            tabs={[
              { label: "Add stock", value: "add" as const },
              { label: "Remove stock", value: "remove" as const },
            ]}
            value={direction}
            onChange={(d) => {
              setDirection(d);
              // Damage can't add stock, nor a delivery remove it.
              if (reason && !reasonsFor(d).some((r) => r.value === reason)) {
                setReason(null);
              }
            }}
            variant="segmented"
          />
          <Text style={[styles.label, { marginTop: 14 }]}>Why?</Text>
          <View style={styles.chips}>
            {reasonsFor(direction).map((r) => {
              const selected = r.value === reason;
              return (
                <Pressable
                  key={r.value}
                  onPress={() => setReason(r.value)}
                  accessibilityRole="radio"
                  accessibilityState={{ selected }}
                  style={[styles.chip, selected && styles.chipOn]}
                >
                  <Text
                    style={[styles.chipText, selected && styles.chipTextOn]}
                  >
                    {r.label}
                  </Text>
                </Pressable>
              );
            })}
          </View>
          <Text style={[styles.label, { marginTop: 14 }]}>How many?</Text>
          <TextInput
            style={styles.input}
            value={amount}
            onChangeText={setAmount}
            keyboardType="number-pad"
            placeholder="e.g. 5"
            placeholderTextColor={Colors.placeholder}
          />

          {/* Preview */}
          {signedDelta !== 0 && (
            <View style={styles.previewRow}>
              <Text style={styles.previewLabel}>New quantity on hand</Text>
              <Text
                style={[
                  styles.previewValue,
                  { color: newOnHand < 0 ? Colors.error : Colors.success },
                ]}
              >
                {newOnHand}
              </Text>
            </View>
          )}

          {/* Notes */}
          <Text style={styles.label}>
            {reason === "other" ? "Note" : "Note (optional)"}
          </Text>
          <TextInput
            style={styles.input}
            value={notes}
            onChangeText={setNotes}
            maxLength={255}
            placeholder={
              reason === "other"
                ? "What's the change for?"
                : "e.g. Water damage in the store room"
            }
            placeholderTextColor={Colors.placeholder}
            autoCapitalize="sentences"
          />

          {error && (
            <View style={styles.errorBox}>
              <Text style={styles.errorText}>{error}</Text>
            </View>
          )}

          <Button
            onPress={handleSave}
            loading={adjust.isPending}
            style={styles.submitBtn}
          >
            Update Stock
          </Button>

          <View style={{ height: 40 }} />
        </ScrollView>
      </SheetModal>
  );
}

const styles = StyleSheet.create({
  backdrop: { flex: 1, backgroundColor: Colors.black40 },
  sheet: {
    backgroundColor: Colors.card,
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    maxHeight: "85%",
  },
  handle: {
    width: 40,
    height: 4,
    backgroundColor: Colors.border,
    borderRadius: 2,
    alignSelf: "center",
    marginTop: 12,
  },
  header: {
    flexDirection: "row",
    alignItems: "flex-start",
    justifyContent: "space-between",
    padding: 16,
    borderBottomWidth: 1,
    borderBottomColor: Colors.borderFaint,
  },
  headerLeft: { flex: 1, marginRight: 12 },
  title: { fontSize: 17, fontWeight: "600", color: Colors.foreground },
  subtitle: { fontSize: 12, color: Colors.placeholder, marginTop: 2 },
  body: { padding: 16 },
  stockSummary: {
    flexDirection: "row",
    backgroundColor: Colors.muted,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: Colors.border,
    padding: 16,
    marginBottom: 12,
  },
  stockItem: { flex: 1, alignItems: "center", gap: 4 },
  stockLabel: { fontSize: 11, color: Colors.placeholder, fontWeight: "600" },
  stockValue: { fontSize: 20, fontWeight: "600", color: Colors.foreground },
  stockDivider: {
    width: 1,
    backgroundColor: Colors.border,
    marginHorizontal: 8,
  },
  lowStockWarning: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    backgroundColor: Colors.warningLight,
    borderRadius: 8,
    paddingHorizontal: 12,
    paddingVertical: 8,
    marginBottom: 12,
  },
  lowStockText: { fontSize: 12, fontWeight: "600", color: Colors.warning },
  notStockedText: {
    fontSize: 13,
    color: Colors.foregroundMuted,
    marginBottom: 12,
  },
  label: {
    fontSize: 12,
    fontWeight: "600",
    color: Colors.placeholder,
    marginBottom: 6,
    marginTop: 16,
  },
  input: {
    borderWidth: 1,
    borderColor: Colors.border,
    borderRadius: 12,
    paddingHorizontal: 14,
    height: 48,
    fontSize: 16,
    color: Colors.foreground,
    backgroundColor: Colors.muted,
  },
  hint: { fontSize: 11, color: Colors.subtle, marginTop: 4 },
  chips: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
  chip: {
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  chipOn: { borderColor: Colors.primary },
  chipText: { fontSize: 14, color: Colors.foreground },
  chipTextOn: { color: Colors.primary, fontWeight: "600" },
  previewRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginTop: 10,
    padding: 12,
    backgroundColor: Colors.muted,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  previewLabel: { fontSize: 13, color: Colors.placeholder },
  previewValue: { fontSize: 18, fontWeight: "600" },
  errorBox: {
    marginTop: 12,
    backgroundColor: Colors.errorLight,
    borderRadius: 10,
    padding: 12,
    borderWidth: 1,
    borderColor: "#fecaca",
  },
  errorText: { fontSize: 13, color: Colors.error },
  submitBtn: { marginTop: 20 },
});
