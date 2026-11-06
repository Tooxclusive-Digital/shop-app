import { usePersonLocations } from "@/shared/hooks/use-person-locations";
import {
  View,
  Text,
  Modal,
  Pressable,
  StyleSheet,
  TextInput,
  ScrollView,
  FlatList,
  ActivityIndicator,
} from "react-native";
import { useState, useEffect, useMemo } from "react";
import { Feather } from "@expo/vector-icons";
import { useCreateTransfer } from "../hooks/use-transfers";
import { useGetStoreLocations } from "../../core/hooks/use-inventory";
import { useStoreScope } from "@/shared/providers/store-scope-provider";
import { useVariantSearch } from "@/features/products/hooks/use-variant-search";
import { Button } from "@/shared/ui/button";
import { Colors } from "@/shared/constants/colors";
import type { StoreLocationRow } from "../../core/types/inventory.type";
import { SheetModal } from "@/shared/ui/sheet-modal";
import { getApiErrorMessage } from "@/shared/api/get-api-error-message";
import { RequiredMark } from "@/shared/ui/required-mark";

type Props = {
  open: boolean;
  onClose: () => void;
  /** Seeds the origin. The merchant can change it — stock moves out of
   *  retail locations too, not only warehouses. */
  fromLocationId: string;
  fromLocationName?: string;
};

type Line = {
  variantId: string;
  variantLabel: string;
  quantity: string;
};

function LocationPicker({
  locations,
  value,
  onChange,
  open,
  onOpen,
  onClose,
  title = "Select Destination",
}: {
  locations: StoreLocationRow[];
  value: string;
  onChange: (v: string) => void;
  open: boolean;
  onOpen: () => void;
  onClose: () => void;
  title?: string;
}) {
  const selected = locations.find((l) => l.locationId === value);

  return (
    <>
      <Pressable style={styles.selectBtn} onPress={onOpen}>
        <Text
          style={[styles.selectBtnText, !value && styles.selectBtnPlaceholder]}
        >
          {selected?.name ?? "Select location"}
        </Text>
        <Feather name="chevron-right" size={16} color={Colors.placeholder} />
      </Pressable>

      <Modal
        visible={open}
        transparent
        animationType="slide"
        onRequestClose={onClose}
      >
        <Pressable style={styles.backdrop} onPress={onClose} />
        <View style={styles.pickerSheet}>
          <View style={styles.handle} />
          <View style={styles.header}>
            <Pressable onPress={onClose} hitSlop={8} style={styles.backBtn}>
              <Feather name="arrow-left" size={20} color={Colors.foreground} />
            </Pressable>
            <Text style={styles.title}>{title}</Text>
            <View style={{ width: 28 }} />
          </View>
          <FlatList
            data={locations}
            keyExtractor={(l) => l.locationId}
            renderItem={({ item: l }) => (
              <Pressable
                style={[
                  styles.locationRow,
                  value === l.locationId && styles.locationRowActive,
                ]}
                onPress={() => {
                  onChange(l.locationId);
                  onClose();
                }}
              >
                <View>
                  <Text
                    style={[
                      styles.locationRowName,
                      value === l.locationId && styles.locationRowNameActive,
                    ]}
                  >
                    {l.name}
                  </Text>
                  <Text style={styles.locationRowType}>
                    {l.type === "warehouse" ? "Warehouse" : "Store"}
                    {l.isPrimary ? " · Primary" : ""}
                  </Text>
                </View>
                {value === l.locationId && (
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

export function CreateTransferSheet({
  open,
  onClose,
  fromLocationId,
  fromLocationName,
}: Props) {
  const { activeStoreId } = useStoreScope();
  const createTransfer = useCreateTransfer();
  const { data: locations = [] } = useGetStoreLocations(activeStoreId);

  const [fromId, setFromId] = useState(fromLocationId);
  const [toLocationId, setToLocationId] = useState("");
  const [reference, setReference] = useState("");
  const [notes, setNotes] = useState("");
  const [lines, setLines] = useState<Line[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [locationPickerOpen, setLocationPickerOpen] = useState(false);
  const [fromPickerOpen, setFromPickerOpen] = useState(false);
  const [variantSearch, setVariantSearch] = useState("");

  const {
    options: variants,
    isLoading: variantsLoading,
    search: variantSearchValue,
    setSearch: setVariantSearchValue,
  } = useVariantSearch(activeStoreId, false);

  // "From" is only where this person works; "To" can be anywhere.
  const activeLocations = useMemo(
    () => locations.filter((l) => l.isActive),
    [locations],
  );
  const { mine: fromLocationOptions } = usePersonLocations(
    activeLocations,
    (l) => l.locationId,
  );

  const toLocationOptions = useMemo(
    () => locations.filter((l) => l.isActive && l.locationId !== fromId),
    [locations, fromId],
  );


  useEffect(() => {
    if (open) {
      setFromId(fromLocationId);
      setToLocationId("");
      setReference("");
      setNotes("");
      setLines([]);
      setError(null);
      setVariantSearchValue("");
    }
  }, [open]);

  const addVariant = (variantId: string, label: string) => {
    const existing = lines.findIndex((l) => l.variantId === variantId);
    if (existing >= 0) {
      setLines((prev) =>
        prev.map((l, i) =>
          i === existing
            ? { ...l, quantity: String(Number(l.quantity) + 1) }
            : l,
        ),
      );
    } else {
      setLines((prev) => [
        ...prev,
        { variantId, variantLabel: label, quantity: "1" },
      ]);
    }
    setVariantSearchValue("");
  };

  const updateQty = (idx: number, qty: string) => {
    setLines((prev) =>
      prev.map((l, i) => (i === idx ? { ...l, quantity: qty } : l)),
    );
  };

  const removeLine = (idx: number) => {
    setLines((prev) => prev.filter((_, i) => i !== idx));
  };

  const handleSave = async () => {
    if (!toLocationId) {
      setError("Select a destination location");
      return;
    }
    if (lines.length === 0) {
      setError("Add at least one item");
      return;
    }
    const cleaned = lines
      .filter((l) => l.variantId && Number(l.quantity) > 0)
      .map((l) => ({
        productVariantId: l.variantId,
        quantity: Number(l.quantity),
      }));
    if (cleaned.length === 0) {
      setError("Check item quantities");
      return;
    }
    setError(null);
    try {
      await createTransfer.mutateAsync({
        fromLocationId: fromId,
        toLocationId,
        reference: reference.trim() || undefined,
        notes: notes.trim() || undefined,
        items: cleaned,
      });
      onClose();
    } catch (e: any) {
      setError(getApiErrorMessage(e) ?? "Could not create transfer — please try again.");
    }
  };

  return (
    <SheetModal
      visible={open}
      onClose={onClose}
      keyboardAvoiding
      padded={false}
      showHandle={true}
      sheetStyle={{ maxHeight: "92%" }}
    >
<View style={styles.header}>
          <Text style={styles.title}>Create Transfer</Text>
          <Pressable onPress={onClose} hitSlop={8}>
            <Feather name="x" size={22} color={Colors.placeholder} />
          </Pressable>
        </View>

        <ScrollView style={styles.body} keyboardShouldPersistTaps="handled">
          {/* From — selectable, not fixed. Stock moves out of retail
              locations as well as warehouses, and this used to be a
              read-only box showing whichever location sorted first. */}
          <Text style={styles.label}>From Location<RequiredMark /></Text>
          <LocationPicker
            locations={fromLocationOptions}
            value={fromId}
            onChange={(next) => {
              setFromId(next);
              // A destination cannot also be the origin.
              if (next === toLocationId) setToLocationId("");
            }}
            open={fromPickerOpen}
            onOpen={() => setFromPickerOpen(true)}
            onClose={() => setFromPickerOpen(false)}
            title="Select Origin"
          />

          {/* To */}
          <Text style={styles.label}>To Location<RequiredMark /></Text>
          <LocationPicker
            locations={toLocationOptions}
            value={toLocationId}
            onChange={setToLocationId}
            open={locationPickerOpen}
            onOpen={() => setLocationPickerOpen(true)}
            onClose={() => setLocationPickerOpen(false)}
          />

          {/* Reference + Notes */}
          <Text style={styles.label}>Reference (optional)</Text>
          <TextInput
            style={styles.input}
            value={reference}
            onChangeText={setReference}
            placeholder="e.g. TRF-2025-0001"
            placeholderTextColor={Colors.placeholder}
          />

          <Text style={styles.label}>Notes (optional)</Text>
          <TextInput
            style={styles.input}
            value={notes}
            onChangeText={setNotes}
            placeholder="Anything to note..."
            placeholderTextColor={Colors.placeholder}
          />

          {/* Variant search */}
          <Text style={styles.label}>Add Items</Text>
          <View style={styles.searchBox}>
            <Feather
              name="search"
              size={16}
              color={Colors.placeholder}
            />
            <TextInput
              style={styles.searchInput}
              value={variantSearchValue}
              onChangeText={setVariantSearchValue}
              placeholder="Search variants..."
              placeholderTextColor={Colors.placeholder}
              autoCapitalize="none"
            />
            {variantsLoading && (
              <ActivityIndicator size="small" color={Colors.primary} />
            )}
          </View>

          {variantSearchValue.length > 0 && variants.length > 0 && (
            <View style={styles.variantResults}>
              {variants.slice(0, 8).map((v) => (
                <Pressable
                  key={v.id}
                  style={({ pressed }) => [
                    styles.variantResult,
                    pressed && styles.variantResultPressed,
                  ]}
                  onPress={() =>
                    addVariant(
                      v.id,
                      `${v.productName ?? "Product"} · ${v.title}`,
                    )
                  }
                >
                  <View style={styles.variantResultInfo}>
                    <Text style={styles.variantResultName} numberOfLines={1}>
                      {v.productName ?? "Product"} · {v.title}
                    </Text>
                    {v.sku && (
                      <Text style={styles.variantResultSku}>SKU: {v.sku}</Text>
                    )}
                  </View>
                  <Feather
                    name="plus-circle"
                    size={20}
                    color={Colors.primary}
                  />
                </Pressable>
              ))}
            </View>
          )}

          {/* Lines */}
          {lines.length > 0 && (
            <View style={styles.lines}>
              <Text style={styles.linesTitle}>Items ({lines.length})</Text>
              {lines.map((line, idx) => (
                <View key={line.variantId} style={styles.lineRow}>
                  <View style={styles.lineInfo}>
                    <Text style={styles.lineLabel} numberOfLines={1}>
                      {line.variantLabel}
                    </Text>
                  </View>
                  <View style={styles.lineQty}>
                    <TextInput
                      style={styles.qtyInput}
                      value={line.quantity}
                      onChangeText={(v) => updateQty(idx, v)}
                      keyboardType="number-pad"
                    />
                  </View>
                  <Pressable onPress={() => removeLine(idx)} hitSlop={8}>
                    <Feather
                      name="trash-2"
                      size={18}
                      color={Colors.error}
                    />
                  </Pressable>
                </View>
              ))}
            </View>
          )}

          {error && (
            <View style={styles.errorBox}>
              <Text style={styles.errorText}>{error}</Text>
            </View>
          )}

          <Button
            onPress={handleSave}
            loading={createTransfer.isPending}
            style={styles.submitBtn}
          >
            Create Transfer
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
    maxHeight: "92%",
  },
  pickerSheet: {
    backgroundColor: Colors.card,
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    maxHeight: "60%",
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
    alignItems: "center",
    justifyContent: "space-between",
    padding: 16,
    borderBottomWidth: 1,
    borderBottomColor: Colors.borderFaint,
  },
  headerLeft: { flex: 1, marginRight: 12 },
  backBtn: { padding: 4 },
  title: { fontSize: 17, fontWeight: "600", color: Colors.foreground },
  body: { padding: 16 },
  label: {
    fontSize: 12,
    fontWeight: "600",
    color: Colors.placeholder,
    textTransform: "uppercase",
    marginBottom: 6,
    marginTop: 16,
  },
  fromBox: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    padding: 14,
    backgroundColor: Colors.primaryLight,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  fromText: { fontSize: 14, fontWeight: "600", color: Colors.foreground },
  selectBtn: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    borderWidth: 1,
    borderColor: Colors.border,
    borderRadius: 12,
    paddingHorizontal: 14,
    height: 48,
    backgroundColor: Colors.muted,
  },
  selectBtnText: { fontSize: 14, color: Colors.foreground },
  selectBtnPlaceholder: { color: Colors.placeholder },
  input: {
    borderWidth: 1,
    borderColor: Colors.border,
    borderRadius: 12,
    paddingHorizontal: 14,
    height: 48,
    fontSize: 14,
    color: Colors.foreground,
    backgroundColor: Colors.muted,
  },
  searchBox: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: Colors.muted,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: Colors.border,
    paddingHorizontal: 12,
    height: 44,
    gap: 8,
  },
  searchInput: { flex: 1, fontSize: 14, color: Colors.foreground },
  variantResults: {
    borderWidth: 1,
    borderColor: Colors.border,
    borderRadius: 12,
    marginTop: 4,
    overflow: "hidden",
  },
  variantResult: {
    flexDirection: "row",
    alignItems: "center",
    padding: 12,
    gap: 10,
    borderBottomWidth: 1,
    borderBottomColor: Colors.borderFaint,
  },
  variantResultPressed: { backgroundColor: Colors.muted },
  variantResultInfo: { flex: 1 },
  variantResultName: {
    fontSize: 14,
    fontWeight: "600",
    color: Colors.foreground,
  },
  variantResultSku: { fontSize: 11, color: Colors.placeholder },
  lines: {
    marginTop: 16,
    borderWidth: 1,
    borderColor: Colors.border,
    borderRadius: 12,
    overflow: "hidden",
  },
  linesTitle: {
    fontSize: 12,
    fontWeight: "600",
    color: Colors.placeholder,
    textTransform: "uppercase",
    padding: 12,
    borderBottomWidth: 1,
    borderBottomColor: Colors.borderFaint,
    backgroundColor: Colors.background,
  },
  lineRow: {
    flexDirection: "row",
    alignItems: "center",
    padding: 12,
    gap: 10,
    borderBottomWidth: 1,
    borderBottomColor: Colors.borderFaint,
  },
  lineInfo: { flex: 1 },
  lineLabel: { fontSize: 14, fontWeight: "500", color: Colors.foreground },
  lineQty: {
    borderWidth: 1,
    borderColor: Colors.border,
    borderRadius: 8,
    overflow: "hidden",
  },
  qtyInput: {
    width: 52,
    height: 36,
    textAlign: "center",
    fontSize: 14,
    fontWeight: "600",
    color: Colors.foreground,
    backgroundColor: Colors.muted,
    paddingHorizontal: 8,
  },
  locationRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 20,
    paddingVertical: 14,
    borderBottomWidth: 1,
    borderBottomColor: Colors.borderFaint,
  },
  locationRowActive: { backgroundColor: Colors.primaryLight },
  locationRowName: {
    fontSize: 14,
    fontWeight: "600",
    color: Colors.foreground,
  },
  locationRowNameActive: { color: Colors.primary },
  locationRowType: { fontSize: 12, color: Colors.placeholder, marginTop: 2 },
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
