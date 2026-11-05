import {
  View,
  Text,
  Modal,
  Pressable,
  StyleSheet,
  TextInput,
  ActivityIndicator,
  Image,
  useWindowDimensions,
} from "react-native";
import { useState } from "react";
import { Feather, Ionicons } from "@expo/vector-icons";
import { useAddOrderItem } from "../hooks/use-orders";
import { useStoreScope } from "@/shared/providers/store-scope-provider";
import { Button } from "@/shared/ui/button";
import { useVariantSearch } from "@/features/products/hooks/use-variant-search";
import { Colors } from "@/shared/constants/colors";
import { useBarcodeLookup } from "@/features/products/hooks/use-barcode-lookup";
import { BarcodeScannerSheet } from "@/features/products/ui/barcode-scanner-sheet";
import { getApiErrorMessage } from "@/shared/api/get-api-error-message";
import { KeyboardAvoidingView } from "react-native-keyboard-controller";
import { KeyboardAwareScrollView } from "@/shared/ui/keyboard-aware-scroll-view";

/** What pick mode hands back instead of adding to an order. */
export type PickedVariant = {
  variantId: string;
  quantity: number;
  productName: string | null;
  title: string;
  unitPrice: number | null;
  sku?: string | null;
  imageUrl?: string | null;
  /** Stock where the search was scoped (locationId), when picked. */
  available?: number;
};

type Props = {
  open: boolean;
  onClose: () => void;
  orderId?: string;
  currency?: string;
  /** Pick mode: hand the chosen variant back instead of adding it to the
   * order — used for a return's exchange item. */
  onPick?: (picked: PickedVariant) => void;
  title?: string;
  submitLabel?: string;
  /** The order's fulfilment location: stock shown is what's there, not
   * the store's total across every location (admin #161). */
  locationId?: string | null;
  locationName?: string | null;
};

export function AddOrderItemSheet({
  open,
  onClose,
  orderId,
  currency,
  onPick,
  title = "Add Item",
  submitLabel = "Add to Order",
  locationId,
  locationName,
}: Props) {
  const { activeStoreId } = useStoreScope();
  const { width } = useWindowDimensions();
  const isTablet = width >= 768;
  const addItem = useAddOrderItem();

  const [selectedVariantId, setSelectedVariantId] = useState<string | null>(
    null,
  );
  const [quantity, setQuantity] = useState("1");
  const [error, setError] = useState<string | null>(null);
  const [scannerOpen, setScannerOpen] = useState(false);
  const barcodeLookup = useBarcodeLookup();

  const handleScanned = async (value: string) => {
    setScannerOpen(false);
    try {
      const variant = await barcodeLookup.mutateAsync(value);

      if (!variant.isActive) {
        // show error
        return;
      }

      // Auto-select the variant and set quantity to 1
      setSelectedVariantId(variant.id);
      setQuantity("1");

      // If variant isn't in the current search results, set search to show it
      const alreadyInList = variants.find((v) => v.id === variant.id);
      if (!alreadyInList) {
        setSearch(variant.sku ?? variant.barcode ?? "");
      }
    } catch {
      // show not found error
    }
  };

  const {
    options: variants,
    isLoading: searchLoading,
    search,
    setSearch,
  } = useVariantSearch(activeStoreId, false, locationId);

  const handleAdd = async () => {
    if (!selectedVariantId) {
      setError("Select a variant");
      return;
    }
    const qty = Number(quantity);
    if (!qty || qty <= 0) {
      setError("Enter a valid quantity");
      return;
    }
    setError(null);
    if (onPick) {
      const picked = variants.find((v) => v.id === selectedVariantId);
      onPick({
        variantId: selectedVariantId,
        quantity: qty,
        productName: picked?.productName ?? null,
        title: picked?.title ?? "",
        unitPrice:
          picked?.suggestedUnitPrice != null
            ? Number(picked.suggestedUnitPrice)
            : null,
        sku: picked?.sku ?? null,
        imageUrl: picked?.imageUrl ?? null,
        available: picked?.available,
      });
      setSelectedVariantId(null);
      setSearch("");
      setQuantity("1");
      onClose();
      return;
    }
    if (!orderId) return;
    try {
      await addItem.mutateAsync({
        orderId,
        variantId: selectedVariantId,
        quantity: qty,
      });
      setSelectedVariantId(null);
      setSearch("");
      setQuantity("1");
      onClose();
    } catch (e: any) {
      setError(getApiErrorMessage(e) ?? "Could not add item — please try again.");
    }
  };

  const selectedVariant = variants.find((v) => v.id === selectedVariantId);

  // Grid card width — 5 cols on tablet with gaps
  const GRID_PADDING = 16;
  const GRID_GAP = 10;
  const NUM_COLS = isTablet ? 5 : 2;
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
        behavior="padding"
        style={styles.flex}
      >
        <Pressable style={styles.backdrop} onPress={onClose} />
        <View style={[styles.sheet, isTablet && styles.sheetTablet]}>
          <View style={styles.handle} />
          {/* Header */}
          <View style={styles.header}>
            <View style={styles.headerText}>
              <Text style={styles.title}>{title}</Text>
              {!!locationName && (
                <Text style={styles.subtitle}>Stock at {locationName}</Text>
              )}
            </View>
            <Pressable onPress={onClose} hitSlop={8}>
              <Feather name="x" size={22} color={Colors.placeholder} />
            </Pressable>
          </View>
          {/* Search */}
          <View style={styles.searchWrap}>
            <View style={styles.searchBox}>
              <Feather
                name="search"
                size={16}
                color={Colors.placeholder}
              />
              <TextInput
                style={styles.searchInput}
                placeholder="Search variants..."
                placeholderTextColor={Colors.placeholder}
                value={search}
                onChangeText={(t) => {
                  setSearch(t);
                  setSelectedVariantId(null);
                }}
                autoCapitalize="none"
              />
              {searchLoading && (
                <ActivityIndicator size="small" color={Colors.primary} />
              )}
              {barcodeLookup.isPending && (
                <ActivityIndicator size="small" color={Colors.primary} />
              )}
            </View>

            {/* Scan button */}
            <Pressable
              style={({ pressed }) => [
                styles.scanBtn,
                pressed && { opacity: 0.7 },
              ]}
              onPress={() => setScannerOpen(true)}
            >
              <Ionicons
                name="scan"
                size={22}
                color={Colors.primary}
              />
            </Pressable>
          </View>
          {/* Scrollable content */}
          <KeyboardAwareScrollView
            style={styles.body}
            keyboardShouldPersistTaps="handled"
            showsVerticalScrollIndicator={false}
          >
            {isTablet ? (
              // ── iPad: image grid ──
              <View style={styles.grid}>
                {variants.map((v) => {
                  const isSelected = selectedVariantId === v.id;
                  return (
                    <Pressable
                      key={v.id}
                      style={[
                        styles.gridCard,
                        { width: cardWidth },
                        isSelected && styles.gridCardActive,
                      ]}
                      onPress={() => setSelectedVariantId(v.id)}
                    >
                      {/* Image */}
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
                            <Feather
                              name="box"
                              size={32}
                              color={Colors.border}
                            />
                          </View>
                        )}
                        {/* Selected overlay */}
                        {isSelected && (
                          <View style={styles.gridSelectedOverlay}>
                            <Feather
                              name="check-circle"
                              size={28}
                              color="#fff"
                            />
                          </View>
                        )}
                        {/* Stock badge */}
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

                      {/* Info */}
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
              // ── iPhone: list ──
              <View style={styles.variantList}>
                {variants.map((v) => (
                  <Pressable
                    key={v.id}
                    style={[
                      styles.variantRow,
                      selectedVariantId === v.id && styles.variantRowActive,
                    ]}
                    onPress={() => setSelectedVariantId(v.id)}
                  >
                    {/* Thumbnail */}
                    <View style={styles.listThumb}>
                      {v.imageUrl ? (
                        <Image
                          source={{ uri: v.imageUrl }}
                          style={styles.listThumbImage}
                          resizeMode="cover"
                        />
                      ) : (
                        <Feather
                          name="box"
                          size={20}
                          color={Colors.border}
                        />
                      )}
                    </View>

                    <View style={styles.variantInfo}>
                      <Text style={styles.variantName}>
                        {v.productName ?? "Product"} · {v.title}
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

                    {selectedVariantId === v.id && (
                      <Feather
                        name="check-circle"
                        size={20}
                        color={Colors.primary}
                      />
                    )}
                  </Pressable>
                ))}
              </View>
            )}

            {/* Quantity input — same for both layouts */}
            {selectedVariantId && (
              <View style={styles.qtyBox}>
                <Text style={styles.label}>Quantity</Text>
                <TextInput
                  style={styles.qtyInput}
                  value={quantity}
                  onChangeText={setQuantity}
                  keyboardType="number-pad"
                  placeholder="1"
                  placeholderTextColor={Colors.placeholder}
                />
              </View>
            )}

            <View style={{ height: 8 }} />
          </KeyboardAwareScrollView>
          {/* Fixed footer */}
          <View style={styles.footer}>
            {error && (
              <View style={styles.errorBox}>
                <Text style={styles.errorText}>{error}</Text>
              </View>
            )}

            {selectedVariant && (
              <View style={styles.selectedSummary}>
                {selectedVariant.imageUrl && (
                  <Image
                    source={{ uri: selectedVariant.imageUrl }}
                    style={styles.selectedThumb}
                  />
                )}
                <Text style={styles.selectedName} numberOfLines={1}>
                  {selectedVariant.productName} · {selectedVariant.title}
                </Text>
                <Text style={styles.selectedQty}>Qty: {quantity || "1"}</Text>
              </View>
            )}

            <Button
              onPress={handleAdd}
              loading={addItem.isPending}
              disabled={!selectedVariantId}
            >
              {submitLabel}
            </Button>
          </View>
        </View>
      </KeyboardAvoidingView>

      <BarcodeScannerSheet
        open={scannerOpen}
        onClose={() => setScannerOpen(false)}
        onScanned={handleScanned}
        title="Scan to Add Item"
      />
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
    maxHeight: "88%",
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
  title: { fontSize: 17, fontWeight: "600", color: Colors.foreground },
  headerText: { flex: 1, gap: 2 },
  subtitle: { fontSize: 12, color: Colors.placeholder },
  searchWrap: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: Colors.borderFaint,
    gap: 10,
  },
  searchBox: {
    flex: 1, // ← add this
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: Colors.muted,
    borderRadius: 12,
    paddingHorizontal: 12,
    height: 44,
    gap: 8,
  },
  scanBtn: {
    width: 44,
    height: 44,
    borderRadius: 12,
    backgroundColor: Colors.primaryLight,
    borderWidth: 1,
    borderColor: Colors.primary,
    alignItems: "center",
    justifyContent: "center",
    flexShrink: 0,
  },
  searchInput: { flex: 1, fontSize: 14, color: Colors.foreground },
  body: { padding: 16 },

  // ── iPad grid ──
  grid: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 10,
  },
  gridCard: {
    borderRadius: 12,
    borderWidth: 1.5,
    borderColor: Colors.border,
    backgroundColor: Colors.card,
    overflow: "hidden",
  },
  gridCardActive: {
    borderColor: Colors.primary,
    borderWidth: 2,
  },
  gridImageWrap: {
    position: "relative",
    backgroundColor: Colors.muted,
  },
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
  stockBadgeText: { fontSize: 10, fontWeight: "600", color: Colors.paidText },
  stockBadgeTextOut: { color: Colors.error },
  gridInfo: { padding: 10, gap: 2 },
  gridProductName: {
    fontSize: 14,
    fontWeight: "600",
    color: Colors.foreground,
  },
  gridVariantTitle: { fontSize: 12, color: Colors.placeholder },
  gridSku: { fontSize: 10, color: Colors.subtle },

  // ── iPhone list ──
  variantList: { gap: 8 },
  variantRow: {
    padding: 12,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: Colors.border,
    backgroundColor: Colors.muted,
    flexDirection: "row",
    alignItems: "center",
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
  variantName: { fontSize: 14, fontWeight: "600", color: Colors.foreground },
  variantSku: { fontSize: 11, color: Colors.placeholder },
  variantStock: { fontSize: 11, color: Colors.success },

  // ── Shared ──
  qtyBox: { marginTop: 16, gap: 6 },
  label: {
    fontSize: 12,
    fontWeight: "600",
    color: Colors.placeholder,
    textTransform: "uppercase",
  },
  qtyInput: {
    borderWidth: 1,
    borderColor: Colors.border,
    borderRadius: 12,
    paddingHorizontal: 14,
    height: 46,
    fontSize: 16,
    color: Colors.foreground,
    backgroundColor: Colors.muted,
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
    gap: 10,
  },
  selectedThumb: {
    width: 36,
    height: 36,
    borderRadius: 8,
    backgroundColor: Colors.muted,
  },
  selectedName: {
    fontSize: 14,
    fontWeight: "600",
    color: Colors.foreground,
    flex: 1,
  },
  selectedQty: { fontSize: 13, fontWeight: "600", color: Colors.primary },
  errorBox: {
    backgroundColor: Colors.errorLight,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: "#fecaca",
    padding: 12,
  },
  errorText: { fontSize: 13, color: Colors.error },
});
