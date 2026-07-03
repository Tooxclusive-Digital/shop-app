import {
  View,
  Text,
  Modal,
  Pressable,
  StyleSheet,
  TextInput,
  ScrollView,
  KeyboardAvoidingView,
  Platform,
} from "react-native";
import { useState, useEffect } from "react";
import { Ionicons } from "@expo/vector-icons";
import { useAdjustInventory } from "../hooks/use-inventory";
import { Button } from "@/shared/ui/button";
import { Colors } from "@/shared/constants/colors";
import type { InventoryOverviewRow } from "../types/inventory.type";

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
  const [delta, setDelta] = useState("1");
  const [notes, setNotes] = useState("");
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (open) {
      setDelta("1");
      setNotes("");
      setError(null);
    }
  }, [open]);

  const handleSave = async () => {
    const d = Number(delta);
    if (isNaN(d) || d === 0) {
      setError("Enter a valid delta (positive or negative)");
      return;
    }
    setError(null);
    try {
      await adjust.mutateAsync({
        productVariantId: row.variantId,
        locationId,
        delta: d,
        notes: notes.trim() || undefined,
      });
      onClose();
    } catch (e: any) {
      setError(e.message ?? "Failed to adjust inventory");
    }
  };

  const newOnHand = row.onHand + (Number(delta) || 0);

  return (
    <Modal
      visible={open}
      transparent
      animationType="slide"
      onRequestClose={onClose}
    >
      <Pressable style={styles.backdrop} onPress={onClose} />
      <KeyboardAvoidingView
        behavior={Platform.OS === "ios" ? "padding" : "height"}
        style={styles.sheet}
      >
        <View style={styles.handle} />
        <View style={styles.header}>
          <View style={styles.headerLeft}>
            <Text style={styles.title}>Adjust Inventory</Text>
            <Text style={styles.subtitle} numberOfLines={1}>
              {row.productName}
              {row.variantTitle ? ` · ${row.variantTitle}` : ""}
              {row.sku ? ` · ${row.sku}` : ""}
            </Text>
          </View>
          <Pressable onPress={onClose} hitSlop={8}>
            <Ionicons name="close" size={22} color={Colors.placeholder} />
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
              <Text style={styles.stockLabel}>Committed</Text>
              <Text style={styles.stockValue}>{row.committed}</Text>
            </View>
          </View>

          {row.lowStock && (
            <View style={styles.lowStockWarning}>
              <Ionicons
                name="warning-outline"
                size={14}
                color={Colors.warning}
              />
              <Text style={styles.lowStockText}>Low stock</Text>
            </View>
          )}

          {/* Delta input */}
          <Text style={styles.label}>Delta</Text>
          <TextInput
            style={styles.input}
            value={delta}
            onChangeText={setDelta}
            keyboardType="numbers-and-punctuation"
            placeholder="e.g. 5 or -2"
            placeholderTextColor={Colors.placeholder}
          />
          <Text style={styles.hint}>
            Use positive to add stock, negative to reduce.
          </Text>

          {/* Preview */}
          {delta !== "" && !isNaN(Number(delta)) && Number(delta) !== 0 && (
            <View style={styles.previewRow}>
              <Text style={styles.previewLabel}>New on hand</Text>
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
          <Text style={styles.label}>Notes (optional)</Text>
          <TextInput
            style={styles.input}
            value={notes}
            onChangeText={setNotes}
            placeholder="Reason for adjustment..."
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
            Apply Adjustment
          </Button>

          <View style={{ height: 40 }} />
        </ScrollView>
      </KeyboardAvoidingView>
    </Modal>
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
  title: { fontSize: 17, fontWeight: "700", color: Colors.foreground },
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
  stockValue: { fontSize: 20, fontWeight: "700", color: Colors.foreground },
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
  label: {
    fontSize: 12,
    fontWeight: "700",
    color: Colors.placeholder,
    textTransform: "uppercase",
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
  previewValue: { fontSize: 18, fontWeight: "700" },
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
