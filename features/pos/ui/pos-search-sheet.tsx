import {
  View,
  Text,
  Modal,
  Pressable,
  StyleSheet,
  TextInput,
  ScrollView,
  ActivityIndicator,
  Image,
  useWindowDimensions,
  KeyboardAvoidingView,
  Platform,
} from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { Colors } from "@/shared/constants/colors";
import { usePOSVariantSearch } from "@/features/pos/hooks/use-pos-variant-search";
import { usePOSContext } from "@/shared/providers/pos-provider";

type Props = {
  open: boolean;
  onClose: () => void;
  storeId: string | null;
  onSelect: (variant: {
    id: string;
    productName: string | null;
    title: string | null;
    sku: string | null;
    imageUrl?: string | null;
    suggestedUnitPrice: number | null;
    available: number;
  }) => void;
  priceFn?: (price: number) => number;
};

export function POSSearchSheet({
  open,
  onClose,
  storeId,
  onSelect,
  priceFn,
}: Props) {
  const { locationId } = usePOSContext();
  const { width } = useWindowDimensions();
  const isTablet = width >= 768;
  const NUM_COLS = width >= 1024 ? 5 : width >= 768 ? 4 : 2;
  const GRID_PADDING = 16;
  const GRID_GAP = 10;
  const cardWidth =
    (width - GRID_PADDING * 2 - GRID_GAP * (NUM_COLS - 1)) / NUM_COLS;

  const { variants, isLoading, search, setSearch } = usePOSVariantSearch(
    open ? storeId : null,
    open ? locationId : null,
  );

  const handleSelect = (v: (typeof variants)[0]) => {
    onSelect({
      id: v.id,
      productName: v.productName,
      title: v.title,
      sku: v.sku,
      imageUrl: v.imageUrl,
      suggestedUnitPrice: v.suggestedUnitPrice,
      available: v.available,
    });
    setSearch("");
    onClose();
  };

  const displayPrice = (price: number) => (priceFn ? priceFn(price) : price);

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
            <Text style={styles.title}>Search Products</Text>
            <Pressable onPress={onClose} hitSlop={8}>
              <Ionicons name="close" size={22} color={Colors.placeholder} />
            </Pressable>
          </View>

          <View style={styles.searchWrap}>
            <View style={styles.searchBox}>
              <Ionicons
                name="search-outline"
                size={16}
                color={Colors.placeholder}
              />
              <TextInput
                style={styles.searchInput}
                placeholder="Search by name or SKU..."
                placeholderTextColor={Colors.placeholder}
                value={search}
                onChangeText={setSearch}
                autoFocus
                autoCapitalize="none"
              />
              {isLoading && (
                <ActivityIndicator size="small" color={Colors.primary} />
              )}
            </View>
          </View>

          <ScrollView
            style={styles.body}
            keyboardShouldPersistTaps="handled"
            showsVerticalScrollIndicator={false}
          >
            {!locationId ? (
              <View style={styles.noLocation}>
                <Ionicons
                  name="location-outline"
                  size={32}
                  color={Colors.border}
                />
                <Text style={styles.noLocationText}>No location selected</Text>
                <Text style={styles.noLocationSubtext}>
                  Select a fulfilment location in POS settings
                </Text>
              </View>
            ) : isTablet ? (
              // ── iPad: image grid ──
              <View style={styles.grid}>
                {variants.map((v) => (
                  <Pressable
                    key={v.id}
                    style={[styles.gridCard, { width: cardWidth }]}
                    onPress={() => handleSelect(v)}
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
                      <View
                        style={[
                          styles.stockBadge,
                          v.available === 0 && styles.stockBadgeOut,
                          v.available > 0 &&
                            v.available <= 3 &&
                            styles.stockBadgeLow,
                        ]}
                      >
                        <Text
                          style={[
                            styles.stockBadgeText,
                            v.available === 0 && styles.stockBadgeTextOut,
                            v.available > 0 &&
                              v.available <= 3 &&
                              styles.stockBadgeTextLow,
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
                      <Text style={styles.gridPrice}>
                        ₦
                        {displayPrice(
                          Number(v.suggestedUnitPrice ?? 0),
                        ).toLocaleString("en-NG")}
                      </Text>
                    </View>
                  </Pressable>
                ))}
              </View>
            ) : (
              // ── iPhone: list with thumbnail ──
              <View style={styles.variantList}>
                {variants.map((v) => (
                  <Pressable
                    key={v.id}
                    style={({ pressed }) => [
                      styles.variantRow,
                      pressed && styles.variantRowPressed,
                    ]}
                    onPress={() => handleSelect(v)}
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
                      <Text style={styles.variantName} numberOfLines={1}>
                        {v.productName ?? "Product"} · {v.title}
                      </Text>
                      {v.sku && (
                        <Text style={styles.variantSku}>SKU: {v.sku}</Text>
                      )}
                      <Text
                        style={[
                          styles.variantStock,
                          v.available === 0 && { color: Colors.error },
                          v.available > 0 &&
                            v.available <= 3 && { color: Colors.warning },
                        ]}
                      >
                        {v.available > 0
                          ? `${v.available} in stock`
                          : "Out of stock"}
                      </Text>
                    </View>
                    <Text style={styles.variantPrice}>
                      ₦
                      {displayPrice(
                        Number(v.suggestedUnitPrice ?? 0),
                      ).toLocaleString("en-NG")}
                    </Text>
                  </Pressable>
                ))}
              </View>
            )}

            <View style={{ height: 20 }} />
          </ScrollView>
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
    gap: 8,
    backgroundColor: Colors.muted,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: Colors.border,
    paddingHorizontal: 12,
    height: 44,
  },
  searchInput: { flex: 1, fontSize: 14, color: Colors.foreground },
  body: { padding: 16 },

  // No location state
  noLocation: {
    alignItems: "center",
    justifyContent: "center",
    paddingVertical: 48,
    gap: 8,
  },
  noLocationText: {
    fontSize: 15,
    fontWeight: "600",
    color: Colors.foreground,
  },
  noLocationSubtext: {
    fontSize: 13,
    color: Colors.placeholder,
    textAlign: "center",
  },

  // ── iPad grid ──
  grid: { flexDirection: "row", flexWrap: "wrap", gap: 10 },
  gridCard: {
    borderRadius: 12,
    borderWidth: 1.5,
    borderColor: Colors.border,
    backgroundColor: Colors.card,
    overflow: "hidden",
  },
  gridImageWrap: { position: "relative", backgroundColor: Colors.muted },
  gridImage: { width: "100%", height: "100%" },
  gridImagePlaceholder: {
    width: "100%",
    height: "100%",
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: Colors.muted,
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
  stockBadgeLow: { backgroundColor: "#FEF3C7" },
  stockBadgeText: { fontSize: 10, fontWeight: "700", color: Colors.paidText },
  stockBadgeTextOut: { color: Colors.error },
  stockBadgeTextLow: { color: "#D97706" },
  gridInfo: { padding: 10, gap: 2 },
  gridProductName: {
    fontSize: 13,
    fontWeight: "700",
    color: Colors.foreground,
  },
  gridVariantTitle: { fontSize: 12, color: Colors.placeholder },
  gridSku: { fontSize: 10, color: Colors.subtle },
  gridPrice: {
    fontSize: 13,
    fontWeight: "700",
    color: Colors.primary,
    marginTop: 2,
  },

  // ── iPhone list ──
  variantList: { gap: 8 },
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
  variantRowPressed: {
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
  variantStock: { fontSize: 11, color: Colors.success },
  variantPrice: { fontSize: 14, fontWeight: "700", color: Colors.foreground },
});
