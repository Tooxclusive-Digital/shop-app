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
import { QuantityStepper } from "@/shared/ui/quantity-stepper";
import { useVariantSearch } from "@/features/products/hooks/use-variant-search";
import { Colors } from "@/shared/constants/colors";
import { useFormatMoney } from "@/shared/hooks/use-format-money";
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
  /** Pick mode: hand the chosen items back instead of adding them to the
   * order (New order, New quote, a quote, a return's exchange). A promise
   * keeps the sheet open until it settles; if it fails, the error shows
   * here. */
  onPick?: (picked: PickedVariant[]) => void | Promise<unknown>;
  /** One item only, e.g. a return's exchange: tapping another product
   * replaces the one chosen. */
  single?: boolean;
  title?: string;
  submitLabel?: string;
  /** The order's fulfilment location: stock shown is what's there, not
   * the store's total across every location (admin #161). */
  locationId?: string | null;
  locationName?: string | null;
};

type VariantOption = ReturnType<typeof useVariantSearch>["options"][number];

const variantLabel = (title?: string | null) =>
  title && title !== "Default Title" ? title : null;

const pickedName = (p: Pick<PickedVariant, "productName" | "title">) =>
  [p.productName ?? "Product", variantLabel(p.title)]
    .filter(Boolean)
    .join(" · ");

const toPicked = (v: VariantOption): PickedVariant => ({
  variantId: v.id,
  quantity: 1,
  productName: v.productName,
  title: v.title,
  unitPrice: v.suggestedUnitPrice != null ? Number(v.suggestedUnitPrice) : null,
  sku: v.sku,
  imageUrl: v.imageUrl,
  available: v.available,
});

/**
 * Pick several products at once, each with its own − qty + on the row,
 * as admin's VariantPickerSheet: tap a product to add it, − at 1 takes it
 * off again. Choices stay while you search for the next product. Adding
 * to an order goes one item at a time; if one fails, the ones already
 * added leave the list so trying again adds only the rest.
 */
export function AddOrderItemSheet({
  open,
  onClose,
  orderId,
  currency,
  onPick,
  single = false,
  title = "Add items",
  submitLabel = "Add to order",
  locationId,
  locationName,
}: Props) {
  const { activeStoreId } = useStoreScope();
  const { money } = useFormatMoney();
  const { width } = useWindowDimensions();
  const isTablet = width >= 768;
  const addItem = useAddOrderItem();

  // Insertion order is the order the items are added in.
  const [selected, setSelected] = useState<Record<string, PickedVariant>>({});
  const [adding, setAdding] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [scannerOpen, setScannerOpen] = useState(false);
  const barcodeLookup = useBarcodeLookup();

  const {
    options: variants,
    isLoading: searchLoading,
    search,
    setSearch,
  } = useVariantSearch(activeStoreId, false, locationId);

  // Start clean each time the sheet opens.
  const [wasOpen, setWasOpen] = useState(open);
  if (open !== wasOpen) {
    setWasOpen(open);
    if (open) {
      setSelected({});
      setSearch("");
      setError(null);
    }
  }

  const picks = Object.values(selected);
  const totalUnits = picks.reduce((s, p) => s + p.quantity, 0);
  const hasAllPrices = picks.length > 0 && picks.every((p) => p.unitPrice != null);
  const totalPrice = picks.reduce(
    (s, p) => s + (p.unitPrice ?? 0) * p.quantity,
    0,
  );

  const select = (p: PickedVariant) => {
    setError(null);
    setSelected((prev) => {
      if (single) return { [p.variantId]: p };
      const current = prev[p.variantId];
      // Choosing it again (a second scan) is one more of it.
      return {
        ...prev,
        [p.variantId]: current
          ? { ...current, quantity: current.quantity + 1 }
          : p,
      };
    });
  };

  const toggle = (v: VariantOption) => {
    if (selected[v.id]) {
      setQty(v.id, 0);
      return;
    }
    select(toPicked(v));
  };

  const setQty = (variantId: string, qty: number) => {
    setError(null);
    setSelected((prev) => {
      const next = { ...prev };
      if (qty <= 0) delete next[variantId];
      else next[variantId] = { ...prev[variantId], quantity: qty };
      return next;
    });
  };

  const handleScanned = async (value: string) => {
    setScannerOpen(false);
    try {
      const found = await barcodeLookup.mutateAsync(value);
      if (!found.isActive) {
        setError(`${found.productName ?? "That product"} is inactive.`);
        return;
      }
      const inList = variants.find((v) => v.id === found.id);
      if (inList) {
        select(toPicked(inList));
        return;
      }
      const price = found.salePrice ?? found.regularPrice;
      select({
        variantId: found.id,
        quantity: 1,
        productName: found.productName,
        title: found.title ?? "",
        unitPrice: price != null ? Number(price) : null,
        sku: found.sku,
        imageUrl: null,
        // The lookup's stock is the store's, not the location's.
        available: locationId ? undefined : (found.available ?? undefined),
      });
      setSearch(found.sku ?? found.barcode ?? "");
    } catch {
      setError("No product found for that barcode.");
    }
  };

  const handleAdd = async () => {
    if (picks.length === 0) {
      setError("Select at least one product");
      return;
    }
    setError(null);
    setAdding(true);
    if (onPick) {
      try {
        await onPick(picks);
        onClose();
      } catch (e: any) {
        setError(
          getApiErrorMessage(e) ?? "Could not add them — please try again.",
        );
      } finally {
        setAdding(false);
      }
      return;
    }
    if (!orderId) {
      setAdding(false);
      return;
    }
    const added: string[] = [];
    let failed: PickedVariant | null = null;
    try {
      for (const p of picks) {
        failed = p;
        await addItem.mutateAsync({
          orderId,
          variantId: p.variantId,
          quantity: p.quantity,
        });
        added.push(p.variantId);
      }
      onClose();
    } catch (e: any) {
      setSelected((prev) => {
        const next = { ...prev };
        for (const id of added) delete next[id];
        return next;
      });
      const reason =
        getApiErrorMessage(e) ?? "Could not add it — please try again.";
      setError(
        [
          added.length > 0 ? `${added.length} added.` : null,
          failed ? `${pickedName(failed)}: ${reason}` : reason,
        ]
          .filter(Boolean)
          .join(" "),
      );
    } finally {
      setAdding(false);
    }
  };

  // Grid card width — 5 cols on tablet with gaps
  const GRID_PADDING = 16;
  const GRID_GAP = 10;
  const NUM_COLS = isTablet ? 5 : 2;
  const cardWidth =
    (width - GRID_PADDING * 2 - GRID_GAP * (NUM_COLS - 1)) / NUM_COLS;

  const stockText = (v: VariantOption) =>
    v.available > 0 ? `${v.available} in stock` : "Out of stock";

  return (
    <Modal
      visible={open}
      transparent
      animationType="slide"
      onRequestClose={onClose}
    >
      <KeyboardAvoidingView behavior="padding" style={styles.flex}>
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
              <Feather name="search" size={16} color={Colors.placeholder} />
              <TextInput
                style={styles.searchInput}
                placeholder="Search by name or SKU"
                placeholderTextColor={Colors.placeholder}
                value={search}
                onChangeText={setSearch}
                autoCapitalize="none"
              />
              {(searchLoading || barcodeLookup.isPending) && (
                <ActivityIndicator size="small" color={Colors.primary} />
              )}
            </View>

            <Pressable
              style={({ pressed }) => [
                styles.scanBtn,
                pressed && { opacity: 0.7 },
              ]}
              onPress={() => setScannerOpen(true)}
              accessibilityLabel="Scan a barcode"
            >
              <Ionicons name="scan" size={22} color={Colors.primary} />
            </Pressable>
          </View>
          {/* Scrollable content */}
          <KeyboardAwareScrollView
            style={styles.body}
            keyboardShouldPersistTaps="handled"
            showsVerticalScrollIndicator={false}
          >
            {!searchLoading && variants.length === 0 ? (
              <View style={styles.empty}>
                <Feather name="package" size={28} color={Colors.border} />
                <Text style={styles.emptyText}>
                  {search ? "No products found" : "Search to find products"}
                </Text>
              </View>
            ) : isTablet ? (
              // ── iPad: image grid ──
              <View style={styles.grid}>
                {variants.map((v) => {
                  const picked = selected[v.id];
                  const name = pickedName({
                    productName: v.productName,
                    title: v.title,
                  });
                  return (
                    <View
                      key={v.id}
                      style={[
                        styles.gridCard,
                        { width: cardWidth },
                        !!picked && styles.gridCardActive,
                      ]}
                    >
                      <Pressable
                        onPress={() => toggle(v)}
                        accessibilityLabel={
                          picked ? `Remove ${name}` : `Add ${name}`
                        }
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
                              <Feather
                                name="box"
                                size={32}
                                color={Colors.border}
                              />
                            </View>
                          )}
                          {!!picked && (
                            <View style={styles.gridCheck}>
                              <Feather name="check" size={14} color="#fff" />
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
                          <Text
                            style={styles.gridProductName}
                            numberOfLines={1}
                          >
                            {v.productName ?? "Product"}
                          </Text>
                          <Text
                            style={styles.gridVariantTitle}
                            numberOfLines={1}
                          >
                            {[variantLabel(v.title), v.sku]
                              .filter(Boolean)
                              .join(" · ") || " "}
                          </Text>
                          {v.suggestedUnitPrice != null && (
                            <Text style={styles.price}>
                              {money(v.suggestedUnitPrice, currency)}
                            </Text>
                          )}
                        </View>
                      </Pressable>
                      {!!picked && (
                        <View style={styles.gridStepper}>
                          <QuantityStepper
                            value={picked.quantity}
                            onChange={(n) => setQty(v.id, n)}
                            min={0}
                            itemName={name}
                          />
                        </View>
                      )}
                    </View>
                  );
                })}
              </View>
            ) : (
              // ── iPhone: list ──
              <View style={styles.variantList}>
                {variants.map((v) => {
                  const picked = selected[v.id];
                  const name = pickedName({
                    productName: v.productName,
                    title: v.title,
                  });
                  return (
                    <View
                      key={v.id}
                      style={[
                        styles.variantRow,
                        !!picked && styles.variantRowActive,
                      ]}
                    >
                      <Pressable
                        style={styles.variantTap}
                        onPress={() => toggle(v)}
                        accessibilityLabel={
                          picked ? `Remove ${name}` : `Add ${name}`
                        }
                      >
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
                          <Text style={styles.variantName} numberOfLines={1}>
                            {v.productName ?? "Product"}
                          </Text>
                          {!!(variantLabel(v.title) || v.sku) && (
                            <Text style={styles.variantSub} numberOfLines={1}>
                              {[variantLabel(v.title), v.sku]
                                .filter(Boolean)
                                .join(" · ")}
                            </Text>
                          )}
                          <Text style={styles.variantMeta} numberOfLines={1}>
                            {v.suggestedUnitPrice != null && (
                              <Text style={styles.price}>
                                {money(v.suggestedUnitPrice, currency)}
                                {"  "}
                              </Text>
                            )}
                            <Text
                              style={
                                v.available === 0
                                  ? styles.stockOut
                                  : styles.stockIn
                              }
                            >
                              {stockText(v)}
                            </Text>
                          </Text>
                        </View>
                      </Pressable>

                      {picked ? (
                        <QuantityStepper
                          value={picked.quantity}
                          onChange={(n) => setQty(v.id, n)}
                          min={0}
                          itemName={name}
                        />
                      ) : (
                        <Pressable
                          onPress={() => toggle(v)}
                          hitSlop={10}
                          accessibilityLabel={`Add ${name}`}
                          style={styles.circle}
                        />
                      )}
                    </View>
                  );
                })}
              </View>
            )}

            <View style={{ height: 8 }} />
          </KeyboardAwareScrollView>
          {/* Fixed footer */}
          <View style={styles.footer}>
            {error ? (
              <View style={styles.errorBox}>
                <Text style={styles.errorText}>{error}</Text>
              </View>
            ) : (
              picks.length > 0 &&
              !single && (
                <Text style={styles.summary}>
                  {picks.length} product{picks.length !== 1 ? "s" : ""} ·{" "}
                  {totalUnits} unit{totalUnits !== 1 ? "s" : ""}
                  {hasAllPrices && (
                    <Text style={styles.summaryTotal}>
                      {" "}
                      · {money(totalPrice, currency)}
                    </Text>
                  )}
                </Text>
              )
            )}

            <Button
              onPress={handleAdd}
              loading={adding}
              disabled={picks.length === 0 || adding}
            >
              {!single && picks.length > 0
                ? `${submitLabel} (${picks.length})`
                : submitLabel}
            </Button>
          </View>
        </View>
      </KeyboardAvoidingView>

      <BarcodeScannerSheet
        open={scannerOpen}
        onClose={() => setScannerOpen(false)}
        onScanned={handleScanned}
        title="Scan to add"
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
    flex: 1,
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
  empty: { alignItems: "center", gap: 8, paddingVertical: 48 },
  emptyText: { fontSize: 14, color: Colors.placeholder },
  price: { fontSize: 12, fontWeight: "600", color: Colors.foreground },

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
  gridCheck: {
    position: "absolute",
    top: 6,
    right: 6,
    width: 24,
    height: 24,
    borderRadius: 12,
    backgroundColor: Colors.primary,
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
  gridStepper: { paddingHorizontal: 10, paddingBottom: 10 },

  // ── iPhone list ──
  variantList: { gap: 8 },
  variantRow: {
    paddingVertical: 10,
    paddingLeft: 10,
    paddingRight: 12,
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
  variantTap: {
    flex: 1,
    minWidth: 0,
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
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
  variantInfo: { flex: 1, minWidth: 0, gap: 1 },
  variantName: { fontSize: 14, fontWeight: "600", color: Colors.foreground },
  variantSub: { fontSize: 12, color: Colors.placeholder },
  variantMeta: { fontSize: 12 },
  stockIn: { color: Colors.placeholder },
  stockOut: { color: Colors.error },
  circle: {
    width: 22,
    height: 22,
    borderRadius: 11,
    borderWidth: 2,
    borderColor: Colors.border,
    backgroundColor: Colors.card,
  },

  // ── Footer ──
  footer: {
    padding: 16,
    paddingBottom: 32,
    borderTopWidth: 1,
    borderTopColor: Colors.borderFaint,
    gap: 10,
    backgroundColor: Colors.card,
  },
  summary: { fontSize: 13, color: Colors.foregroundMuted },
  summaryTotal: { fontWeight: "600", color: Colors.foreground },
  errorBox: {
    backgroundColor: Colors.errorLight,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: "#fecaca",
    padding: 12,
  },
  errorText: { fontSize: 13, color: Colors.error },
});
