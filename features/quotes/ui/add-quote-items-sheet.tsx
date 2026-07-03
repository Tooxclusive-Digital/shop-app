import {
  View,
  Text,
  Modal,
  Pressable,
  StyleSheet,
  ScrollView,
  TextInput,
  ActivityIndicator,
  Image,
  useWindowDimensions,
  KeyboardAvoidingView,
  Platform,
} from "react-native";
import { useState, useEffect } from "react";
import { Ionicons } from "@expo/vector-icons";
import { useAddQuoteItems } from "../hooks/use-quotes";
import { useVariantSearch } from "@/features/products/hooks/use-variant-search";
import { useStoreScope } from "@/shared/providers/store-scope-provider";
import { Button } from "@/shared/ui/button";
import { Colors } from "@/shared/constants/colors";

type Line = { variantId: string; quantity: string };

type Props = {
  open: boolean;
  onClose: () => void;
  quoteId: string;
};

export function AddQuoteItemsSheet({ open, onClose, quoteId }: Props) {
  const { activeStoreId } = useStoreScope();
  const { width } = useWindowDimensions();
  const isTablet = width >= 768;
  const addItems = useAddQuoteItems();

  const [lines, setLines] = useState<Line[]>([
    { variantId: "", quantity: "1" },
  ]);
  const [error, setError] = useState<string | null>(null);

  const {
    options: variants,
    isLoading: searchLoading,
    search,
    setSearch,
  } = useVariantSearch(open ? activeStoreId : null, false);

  useEffect(() => {
    if (!open) {
      setLines([{ variantId: "", quantity: "1" }]);
      setError(null);
    }
  }, [open]);

  const handleSubmit = async () => {
    const cleaned = lines
      .filter((l) => l.variantId && Number(l.quantity) > 0)
      .map((l) => ({ variantId: l.variantId, quantity: Number(l.quantity) }));

    if (!cleaned.length) {
      setError("Select at least one item");
      return;
    }

    setError(null);
    try {
      await addItems.mutateAsync({ quoteId, items: cleaned });
      onClose();
    } catch (e: any) {
      setError(e.message ?? "Failed to add items");
    }
  };

  const selectedLines = lines.filter((l) => l.variantId);
  const selectedCount = selectedLines.length;

  // Grid sizing — same logic as AddOrderItemSheet
  const GRID_PADDING = 16;
  const GRID_GAP = 10;
  const NUM_COLS = width >= 1024 ? 5 : width >= 768 ? 4 : 2;
  const cardWidth =
    (width - GRID_PADDING * 2 - GRID_GAP * (NUM_COLS - 1)) / NUM_COLS;

  return (
    <Modal
      visible={open}
      transparent
      animationType="slide"
      onRequestClose={onClose}
    >
      <KeyboardAvoidingView
        behavior={Platform.OS === "ios" ? "padding" : "height"}
        style={styles.flex}
      >
        <Pressable style={styles.backdrop} onPress={onClose} />
        <View style={[styles.sheet, isTablet && styles.sheetTablet]}>
          <View style={styles.handle} />
          <View style={styles.header}>
            <Text style={styles.title}>Add Items to Quote</Text>
            <Pressable onPress={onClose} hitSlop={8}>
              <Ionicons name="close" size={22} color={Colors.placeholder} />
            </Pressable>
          </View>

          {/* Search — fixed above scroll */}
          <View style={styles.searchWrap}>
            <View style={styles.searchBox}>
              <Ionicons
                name="search-outline"
                size={16}
                color={Colors.placeholder}
              />
              <TextInput
                style={styles.searchInput}
                placeholder="Search variants..."
                placeholderTextColor={Colors.placeholder}
                value={search}
                onChangeText={setSearch}
                autoCapitalize="none"
              />
              {searchLoading && (
                <ActivityIndicator size="small" color={Colors.primary} />
              )}
            </View>
          </View>

          {/* Scrollable content */}
          <ScrollView
            style={styles.body}
            keyboardShouldPersistTaps="handled"
            showsVerticalScrollIndicator={false}
          >
            {isTablet ? (
              // ── iPad: image grid ──
              <View style={styles.grid}>
                {variants.map((v) => {
                  const isSelected = lines.some((l) => l.variantId === v.id);
                  return (
                    <Pressable
                      key={v.id}
                      style={[
                        styles.gridCard,
                        { width: cardWidth },
                        isSelected && styles.gridCardActive,
                      ]}
                      onPress={() => {
                        if (isSelected) {
                          setLines((prev) =>
                            prev.filter((l) => l.variantId !== v.id),
                          );
                        } else {
                          setLines((prev) => [
                            ...prev.filter((l) => l.variantId),
                            { variantId: v.id, quantity: "1" },
                          ]);
                        }
                      }}
                    >
                      <View
                        style={[
                          styles.gridImageWrap,
                          { width: cardWidth, height: cardWidth },
                        ]}
                      >
                        {v.imageUrl ? (
                          <Image
                            source={{ uri: v.imageUrl }}
                            style={styles.gridImage}
                            resizeMode="cover"
                          />
                        ) : (
                          <View style={styles.gridImagePlaceholder}>
                            <Ionicons
                              name="cube-outline"
                              size={32}
                              color={Colors.border}
                            />
                          </View>
                        )}
                        {isSelected && (
                          <View style={styles.gridSelectedOverlay}>
                            <Ionicons
                              name="checkmark-circle"
                              size={28}
                              color="#fff"
                            />
                          </View>
                        )}
                        <View
                          style={[
                            styles.stockBadge,
                            v.available === 0 && styles.stockBadgeOut,
                          ]}
                        >
                          <Text
                            style={[
                              styles.stockBadgeText,
                              v.available === 0 && styles.stockBadgeTextOut,
                            ]}
                          >
                            {v.available > 0 ? `${v.available} left` : "Out"}
                          </Text>
                        </View>
                      </View>
                      <View style={styles.gridInfo}>
                        <Text style={styles.gridProductName} numberOfLines={1}>
                          {v.productName ?? "Product"}
                        </Text>
                        <Text style={styles.gridVariantTitle} numberOfLines={1}>
                          {v.title}
                        </Text>
                        {v.sku && (
                          <Text style={styles.gridSku} numberOfLines={1}>
                            {v.sku}
                          </Text>
                        )}
                      </View>
                    </Pressable>
                  );
                })}
              </View>
            ) : (
              // ── iPhone: list with thumbnail ──
              <View style={styles.variantsList}>
                {variants.map((v) => {
                  const isSelected = lines.some((l) => l.variantId === v.id);
                  return (
                    <Pressable
                      key={v.id}
                      style={[
                        styles.variantRow,
                        isSelected && styles.variantRowActive,
                      ]}
                      onPress={() => {
                        if (isSelected) {
                          setLines((prev) =>
                            prev.filter((l) => l.variantId !== v.id),
                          );
                        } else {
                          setLines((prev) => [
                            ...prev.filter((l) => l.variantId),
                            { variantId: v.id, quantity: "1" },
                          ]);
                        }
                      }}
                    >
                      <View style={styles.listThumb}>
                        {v.imageUrl ? (
                          <Image
                            source={{ uri: v.imageUrl }}
                            style={styles.listThumbImage}
                            resizeMode="cover"
                          />
                        ) : (
                          <Ionicons
                            name="cube-outline"
                            size={20}
                            color={Colors.border}
                          />
                        )}
                      </View>
                      <View style={styles.variantInfo}>
                        <Text style={styles.variantName}>
                          {v.productName} · {v.title}
                        </Text>
                        {v.sku && (
                          <Text style={styles.variantSku}>SKU: {v.sku}</Text>
                        )}
                        <Text
                          style={[
                            styles.variantStock,
                            v.available === 0 && { color: Colors.error },
                          ]}
                        >
                          {v.available > 0
                            ? `${v.available} in stock`
                            : "Out of stock"}
                        </Text>
                      </View>
                      {isSelected && (
                        <Ionicons
                          name="checkmark-circle"
                          size={20}
                          color={Colors.primary}
                        />
                      )}
                    </Pressable>
                  );
                })}
              </View>
            )}

            {/* Qty for selected items — same for both layouts */}
            {selectedCount > 0 && (
              <>
                <Text style={styles.label}>Quantities</Text>
                {selectedLines.map((line) => {
                  const variant = variants.find((v) => v.id === line.variantId);
                  return (
                    <View key={line.variantId} style={styles.qtyRow}>
                      <Text style={styles.qtyName} numberOfLines={1}>
                        {variant?.productName} · {variant?.title}
                      </Text>
                      <TextInput
                        style={styles.qtyInput}
                        value={line.quantity}
                        onChangeText={(v) =>
                          setLines((prev) =>
                            prev.map((l) =>
                              l.variantId === line.variantId
                                ? { ...l, quantity: v }
                                : l,
                            ),
                          )
                        }
                        keyboardType="number-pad"
                      />
                    </View>
                  );
                })}
              </>
            )}

            <View style={{ height: 8 }} />
          </ScrollView>

          {/* Fixed footer */}
          <View style={styles.footer}>
            {error && (
              <View style={styles.errorBox}>
                <Text style={styles.errorText}>{error}</Text>
              </View>
            )}

            {selectedCount > 0 && (
              <View style={styles.selectedSummary}>
                <Text style={styles.selectedLabel}>
                  {selectedCount} item{selectedCount > 1 ? "s" : ""} selected
                </Text>
                <Text style={styles.selectedQty}>
                  {selectedLines.map((l) => l.quantity).join(", ")} qty
                </Text>
              </View>
            )}

            <Button
              onPress={handleSubmit}
              loading={addItems.isPending}
              disabled={selectedCount === 0}
            >
              {selectedCount > 0
                ? `Add ${selectedCount} Item${selectedCount > 1 ? "s" : ""}`
                : "Add Items"}
            </Button>
          </View>
        </View>
      </KeyboardAvoidingView>
    </Modal>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  backdrop: { flex: 1, backgroundColor: Colors.black40 },
  sheet: {
    backgroundColor: Colors.card,
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    maxHeight: "90%",
  },
  sheetTablet: { maxHeight: "92%" },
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
  title: { fontSize: 17, fontWeight: "700", color: Colors.foreground },
  searchWrap: {
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: Colors.borderFaint,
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
  body: { padding: 16 },

  // ── iPad grid ──
  grid: { flexDirection: "row", flexWrap: "wrap", gap: 10 },
  gridCard: {
    borderRadius: 12,
    borderWidth: 1.5,
    borderColor: Colors.border,
    backgroundColor: Colors.card,
    overflow: "hidden",
  },
  gridCardActive: { borderColor: Colors.primary, borderWidth: 2 },
  gridImageWrap: { position: "relative", backgroundColor: Colors.muted },
  gridImage: { width: "100%", height: "100%" },
  gridImagePlaceholder: {
    width: "100%",
    height: "100%",
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: Colors.muted,
  },
  gridSelectedOverlay: {
    ...StyleSheet.absoluteFill,
    backgroundColor: "rgba(0,98,111,0.4)",
    alignItems: "center",
    justifyContent: "center",
  },
  stockBadge: {
    position: "absolute",
    bottom: 6,
    left: 6,
    backgroundColor: Colors.paidBg,
    paddingHorizontal: 7,
    paddingVertical: 3,
    borderRadius: 6,
  },
  stockBadgeOut: { backgroundColor: Colors.errorLight },
  stockBadgeText: { fontSize: 10, fontWeight: "700", color: Colors.paidText },
  stockBadgeTextOut: { color: Colors.error },
  gridInfo: { padding: 10, gap: 2 },
  gridProductName: {
    fontSize: 13,
    fontWeight: "700",
    color: Colors.foreground,
  },
  gridVariantTitle: { fontSize: 12, color: Colors.placeholder },
  gridSku: { fontSize: 10, color: Colors.subtle },

  // ── iPhone list ──
  variantsList: { gap: 6 },
  variantRow: {
    flexDirection: "row",
    alignItems: "center",
    padding: 12,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: Colors.border,
    backgroundColor: Colors.muted,
    gap: 10,
  },
  variantRowActive: {
    backgroundColor: Colors.primaryLight,
    borderColor: Colors.primary,
  },
  listThumb: {
    width: 44,
    height: 44,
    borderRadius: 8,
    backgroundColor: Colors.background,
    borderWidth: 1,
    borderColor: Colors.border,
    alignItems: "center",
    justifyContent: "center",
    overflow: "hidden",
    flexShrink: 0,
  },
  listThumbImage: { width: "100%", height: "100%" },
  variantInfo: { flex: 1 },
  variantName: { fontSize: 13, fontWeight: "600", color: Colors.foreground },
  variantSku: { fontSize: 11, color: Colors.placeholder },
  variantStock: { fontSize: 11, color: Colors.placeholder },

  // ── Shared ──
  label: {
    fontSize: 12,
    fontWeight: "700",
    color: Colors.placeholder,
    textTransform: "uppercase",
    marginBottom: 8,
    marginTop: 16,
  },
  qtyRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 12,
    paddingVertical: 8,
    borderBottomWidth: 1,
    borderBottomColor: Colors.borderFaint,
  },
  qtyName: { flex: 1, fontSize: 13, color: Colors.foreground },
  qtyInput: {
    width: 60,
    height: 36,
    borderWidth: 1,
    borderColor: Colors.border,
    borderRadius: 8,
    textAlign: "center",
    fontSize: 14,
    color: Colors.foreground,
    backgroundColor: Colors.card,
  },
  footer: {
    padding: 16,
    paddingBottom: 32,
    borderTopWidth: 1,
    borderTopColor: Colors.borderFaint,
    gap: 10,
    backgroundColor: Colors.card,
  },
  selectedSummary: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 4,
  },
  selectedLabel: { fontSize: 13, fontWeight: "600", color: Colors.foreground },
  selectedQty: { fontSize: 13, fontWeight: "600", color: Colors.primary },
  errorBox: {
    backgroundColor: Colors.errorLight,
    borderRadius: 10,
    padding: 12,
    borderWidth: 1,
    borderColor: "#fecaca",
  },
  errorText: { fontSize: 13, color: Colors.error },
});
