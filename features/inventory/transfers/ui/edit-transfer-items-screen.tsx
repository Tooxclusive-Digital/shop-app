import { useEffect, useMemo, useState } from "react";
import {
  FlatList,
  Modal,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import { Feather } from "@expo/vector-icons";
import { useRouter } from "expo-router";

import { Button } from "@/shared/ui/button";
import { Colors } from "@/shared/constants/colors";
import { getApiErrorMessage } from "@/shared/api/get-api-error-message";
import { useStoreScope } from "@/shared/providers/store-scope-provider";
import { useVariantSearch } from "@/features/products/hooks/use-variant-search";
import { useUpdateTransferItems } from "../hooks/use-transfers";
import type { TransferListItem } from "../types/transfer.type";
import { KeyboardAwareScrollView } from "@/shared/ui/keyboard-aware-scroll-view";

/** A shortage the server rejected the save for, per variant. */
type StockError = {
  productVariantId: string;
  requested: number;
  available: number;
  shortage?: number;
  productName?: string | null;
  variantTitle?: string | null;
  sku?: string | null;
};

type Line = {
  productVariantId: string;
  quantity: string;
  productName: string | null;
  variantTitle: string | null;
  sku: string | null;
  /** Added in this session — worth marking, since it is the line most
   *  likely to be the one a stock error is about. */
  isNew: boolean;
};

function lineLabel(l: Pick<Line, "productName" | "variantTitle" | "sku">) {
  return (
    [l.productName, l.variantTitle].filter(Boolean).join(" · ") ||
    l.sku ||
    "Item"
  );
}

/**
 * Editing the items on a transfer.
 *
 * The endpoint replaces the whole list rather than taking a delta, so
 * everything on screen is submitted — including untouched lines. Removing
 * a row here removes it from the transfer.
 *
 * Only a pending transfer can be edited: once it is in transit or
 * completed the stock has already moved, and changing the list would
 * describe a movement that did not happen.
 */
export function EditTransferItemsScreen({
  transfer,
}: {
  transfer: TransferListItem;
}) {
  const router = useRouter();
  const { activeStoreId } = useStoreScope();
  const updateItems = useUpdateTransferItems(transfer.id);

  const [lines, setLines] = useState<Line[]>(() =>
    transfer.items.map((it) => ({
      productVariantId: it.productVariantId,
      quantity: String(it.quantity),
      productName: it.productName,
      variantTitle: it.variantTitle,
      sku: it.sku,
      isNew: false,
    })),
  );
  const [error, setError] = useState<string | null>(null);
  const [stockErrors, setStockErrors] = useState<StockError[]>([]);
  const [pickerOpen, setPickerOpen] = useState(false);

  const {
    options: variants,
    isLoading: variantsLoading,
    search,
    setSearch,
  } = useVariantSearch(activeStoreId, false);

  useEffect(() => {
    if (!pickerOpen) setSearch("");
  }, [pickerOpen, setSearch]);

  const errorIds = useMemo(
    () => new Set(stockErrors.map((e) => e.productVariantId)),
    [stockErrors],
  );

  const addVariant = (v: (typeof variants)[number]) => {
    setLines((prev) => {
      const idx = prev.findIndex((l) => l.productVariantId === v.id);
      // Picking something already on the transfer adds to it rather than
      // creating a second row for the same variant.
      if (idx >= 0) {
        return prev.map((l, i) =>
          i === idx
            ? { ...l, quantity: String((Number(l.quantity) || 0) + 1) }
            : l,
        );
      }
      return [
        ...prev,
        {
          productVariantId: v.id,
          quantity: "1",
          productName: v.productName,
          variantTitle: v.title,
          sku: v.sku,
          isNew: true,
        },
      ];
    });
    setPickerOpen(false);
  };

  const setQty = (idx: number, quantity: string) =>
    setLines((prev) =>
      prev.map((l, i) => (i === idx ? { ...l, quantity } : l)),
    );

  const removeLine = (idx: number) =>
    setLines((prev) => prev.filter((_, i) => i !== idx));

  const handleSave = async () => {
    const cleaned = lines
      .filter((l) => l.productVariantId && Number(l.quantity) > 0)
      .map((l) => ({
        productVariantId: l.productVariantId,
        quantity: Number(l.quantity),
      }));

    if (!cleaned.length) {
      setError("A transfer needs at least one item");
      return;
    }

    setError(null);
    setStockErrors([]);

    try {
      await updateItems.mutateAsync({ items: cleaned });
      router.back();
    } catch (err: unknown) {
      // A shortage comes back as a list, not a sentence — shown against
      // the offending rows rather than as one message about all of them.
      const data = (err as { response?: { data?: { errors?: StockError[] } } })
        ?.response?.data;
      if (data?.errors?.length) {
        setStockErrors(data.errors);
        setError("Some items are short on stock");
        return;
      }
      setError(getApiErrorMessage(err) ?? "Could not save those items");
    }
  };

  const filledCount = lines.filter((l) => Number(l.quantity) > 0).length;

  return (
    <View style={styles.root}>
      <KeyboardAwareScrollView
          // Clears the pinned footer below this scroll, not just the
          // keyboard — the default 24 would scroll a field to just above
          // the keyboard and leave it behind the footer bar.
          bottomOffset={108}
        contentContainerStyle={styles.content}
        keyboardShouldPersistTaps="handled"
      >
        <View style={styles.routeCard}>
          <Text style={styles.routeText}>
            {transfer.fromLocationName ?? "Origin"} →{" "}
            {transfer.toLocationName ?? "Destination"}
          </Text>
          {transfer.reference ? (
            <Text style={styles.routeRef}>Ref: {transfer.reference}</Text>
          ) : null}
        </View>

        {lines.length === 0 ? (
          <View style={styles.empty}>
            <Feather name="package" size={28} color={Colors.placeholder} />
            <Text style={styles.emptyText}>
              No items on this transfer yet
            </Text>
          </View>
        ) : (
          lines.map((l, idx) => {
            const stockError = stockErrors.find(
              (e) => e.productVariantId === l.productVariantId,
            );
            return (
              <View
                key={`${l.productVariantId}-${idx}`}
                style={[
                  styles.lineCard,
                  errorIds.has(l.productVariantId) && styles.lineCardError,
                ]}
              >
                <View style={styles.lineTop}>
                  <View style={styles.lineInfo}>
                    <Text style={styles.lineName} numberOfLines={2}>
                      {lineLabel(l)}
                    </Text>
                    {l.sku ? (
                      <Text style={styles.lineSku} numberOfLines={1}>
                        {l.sku}
                      </Text>
                    ) : null}
                  </View>

                  <Pressable
                    onPress={() => removeLine(idx)}
                    hitSlop={10}
                    style={styles.removeBtn}
                    accessibilityLabel={`Remove ${lineLabel(l)}`}
                  >
                    <Feather name="trash-2" size={16} color={Colors.error} />
                  </Pressable>
                </View>

                <View style={styles.qtyRow}>
                  <Text style={styles.qtyLabel}>Quantity</Text>
                  <View style={styles.stepper}>
                    <Pressable
                      style={styles.stepBtn}
                      onPress={() =>
                        setQty(
                          idx,
                          String(Math.max(0, (Number(l.quantity) || 0) - 1)),
                        )
                      }
                      hitSlop={6}
                    >
                      <Feather
                        name="minus"
                        size={14}
                        color={Colors.foreground}
                      />
                    </Pressable>
                    <TextInput
                      value={l.quantity}
                      onChangeText={(t) =>
                        setQty(idx, t.replace(/[^0-9]/g, ""))
                      }
                      keyboardType="number-pad"
                      style={styles.qtyInput}
                      selectTextOnFocus
                    />
                    <Pressable
                      style={styles.stepBtn}
                      onPress={() =>
                        setQty(idx, String((Number(l.quantity) || 0) + 1))
                      }
                      hitSlop={6}
                    >
                      <Feather
                        name="plus"
                        size={14}
                        color={Colors.foreground}
                      />
                    </Pressable>
                  </View>
                </View>

                {stockError ? (
                  <Text style={styles.lineError}>
                    Only {stockError.available} available — {stockError.requested}{" "}
                    requested
                  </Text>
                ) : null}
              </View>
            );
          })
        )}

        <Button variant="outline" onPress={() => setPickerOpen(true)}>
          <Feather name="plus" size={16} color={Colors.foreground} />
          <Text style={styles.addBtnText}>Add item</Text>
        </Button>

        {error ? <Text style={styles.error}>{error}</Text> : null}
      </KeyboardAwareScrollView>

      {/* Pinned, so the count and the action stay visible while the list
          is scrolled. */}
      <View style={styles.footer}>
        <Text style={styles.footerCount}>
          {filledCount} item{filledCount === 1 ? "" : "s"}
        </Text>
        <View style={styles.footerActions}>
          <Button
            variant="outline"
            fullWidth={false}
            onPress={() => router.back()}
            disabled={updateItems.isPending}
          >
            <Text style={styles.cancelText}>Cancel</Text>
          </Button>
          <Button
            fullWidth={false}
            onPress={handleSave}
            loading={updateItems.isPending}
          >
            <Text style={styles.saveText}>Save changes</Text>
          </Button>
        </View>
      </View>

      <Modal
        visible={pickerOpen}
        transparent
        animationType="slide"
        onRequestClose={() => setPickerOpen(false)}
      >
        <Pressable
          style={styles.backdrop}
          onPress={() => setPickerOpen(false)}
        />
        <View style={styles.pickerSheet}>
          <View style={styles.handle} />
          <View style={styles.pickerHeader}>
            <Pressable onPress={() => setPickerOpen(false)} hitSlop={8}>
              <Feather name="arrow-left" size={20} color={Colors.foreground} />
            </Pressable>
            <Text style={styles.pickerTitle}>Add item</Text>
            <View style={{ width: 28 }} />
          </View>

          <View style={styles.searchWrap}>
            <Feather name="search" size={16} color={Colors.placeholder} />
            <TextInput
              value={search}
              onChangeText={setSearch}
              placeholder="Search by name or SKU"
              placeholderTextColor={Colors.placeholder}
              style={styles.searchInput}
              autoCorrect={false}
            />
          </View>

          <FlatList
            data={variants}
            keyExtractor={(v) => v.id}
            keyboardShouldPersistTaps="handled"
            ListEmptyComponent={
              <Text style={styles.pickerEmpty}>
                {variantsLoading ? "Searching…" : "Nothing matched"}
              </Text>
            }
            renderItem={({ item: v }) => {
              const outOfStock = (v.available ?? 0) <= 0;
              return (
                <Pressable
                  style={styles.variantRow}
                  onPress={() => addVariant(v)}
                >
                  <View style={styles.variantInfo}>
                    <Text style={styles.variantName} numberOfLines={1}>
                      {v.productName ?? "Product"}
                    </Text>
                    <Text style={styles.variantMeta} numberOfLines={1}>
                      {[v.title, v.sku].filter(Boolean).join(" · ")}
                    </Text>
                  </View>
                  <Text
                    style={[
                      styles.variantStock,
                      outOfStock && styles.variantStockOut,
                    ]}
                  >
                    {outOfStock ? "Out of stock" : `${v.available} in stock`}
                  </Text>
                </Pressable>
              );
            }}
            ListFooterComponent={<View style={{ height: 40 }} />}
          />
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: Colors.background },
  content: { padding: 16, gap: 12, paddingBottom: 32 },

  routeCard: {
    backgroundColor: Colors.card,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: Colors.border,
    padding: 14,
  },
  routeText: { fontSize: 14, fontWeight: "600", color: Colors.foreground },
  routeRef: { fontSize: 12, color: Colors.foregroundMuted, marginTop: 4 },

  empty: { alignItems: "center", gap: 8, paddingVertical: 32 },
  emptyText: { fontSize: 13, color: Colors.foregroundMuted },

  lineCard: {
    backgroundColor: Colors.card,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: Colors.border,
    padding: 14,
    gap: 12,
  },
  lineCardError: { borderColor: Colors.error },
  lineTop: { flexDirection: "row", alignItems: "flex-start", gap: 12 },
  lineInfo: { flex: 1, minWidth: 0 },
  lineName: { fontSize: 14, fontWeight: "600", color: Colors.foreground },
  lineSku: { fontSize: 12, color: Colors.foregroundMuted, marginTop: 2 },
  removeBtn: { padding: 4 },

  qtyRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  qtyLabel: { fontSize: 13, color: Colors.foregroundMuted },
  stepper: { flexDirection: "row", alignItems: "center", gap: 4 },
  stepBtn: {
    width: 32,
    height: 32,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: Colors.border,
    alignItems: "center",
    justifyContent: "center",
  },
  qtyInput: {
    width: 56,
    height: 32,
    textAlign: "center",
    fontSize: 14,
    color: Colors.foreground,
    borderWidth: 1,
    borderColor: Colors.border,
    borderRadius: 8,
  },
  lineError: { fontSize: 12, color: Colors.error },

  addBtnText: { fontSize: 14, fontWeight: "600", color: Colors.foreground },
  error: { fontSize: 13, color: Colors.error, textAlign: "center" },

  footer: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 12,
    paddingHorizontal: 16,
    paddingTop: 12,
    paddingBottom: 28,
    borderTopWidth: 1,
    borderTopColor: Colors.border,
    backgroundColor: Colors.card,
  },
  footerCount: { fontSize: 13, color: Colors.foregroundMuted },
  footerActions: { flexDirection: "row", gap: 8 },
  cancelText: { fontSize: 14, fontWeight: "600", color: Colors.foreground },
  saveText: { fontSize: 14, fontWeight: "600", color: "#fff" },

  backdrop: { flex: 1, backgroundColor: "rgba(0,0,0,0.4)" },
  pickerSheet: {
    position: "absolute",
    left: 0,
    right: 0,
    bottom: 0,
    maxHeight: "85%",
    backgroundColor: Colors.background,
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    paddingTop: 8,
  },
  handle: {
    alignSelf: "center",
    width: 40,
    height: 4,
    borderRadius: 2,
    backgroundColor: Colors.border,
    marginBottom: 8,
  },
  pickerHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 16,
    paddingBottom: 12,
  },
  pickerTitle: { fontSize: 16, fontWeight: "600", color: Colors.foreground },
  searchWrap: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    marginHorizontal: 16,
    marginBottom: 8,
    paddingHorizontal: 12,
    height: 42,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: Colors.border,
    backgroundColor: Colors.card,
  },
  searchInput: { flex: 1, fontSize: 14, color: Colors.foreground },
  pickerEmpty: {
    textAlign: "center",
    paddingVertical: 32,
    fontSize: 13,
    color: Colors.foregroundMuted,
  },
  variantRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: Colors.borderFaint,
  },
  variantInfo: { flex: 1, minWidth: 0 },
  variantName: { fontSize: 14, fontWeight: "600", color: Colors.foreground },
  variantMeta: { fontSize: 12, color: Colors.foregroundMuted, marginTop: 2 },
  variantStock: { fontSize: 12, color: Colors.foregroundMuted },
  variantStockOut: { color: Colors.error },
});
