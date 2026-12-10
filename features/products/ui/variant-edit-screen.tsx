import { DimensionUnitChips } from "./dimension-unit-chips";
import {
  asDimensionUnit,
  type DimensionUnit,
} from "../config/dimension-units";
import {
  View,
  Text,
  Pressable,
  StyleSheet,
  TextInput,
  ScrollView,
  Image,
  ActivityIndicator,
} from "react-native";
import { useState, useMemo } from "react";
import { SafeAreaView } from "react-native-safe-area-context";
import { router } from "expo-router";
import { useContentWidth } from "@/shared/ui/content-container";
import { WashHeader } from "@/shared/ui/wash-header";
import { BottomActionBar } from "@/shared/ui/bottom-action-bar";import { Feather } from "@expo/vector-icons";
import { Colors } from "@/shared/constants/colors";
import {
  useUpdateVariant,
  useGetProductGallery,
  useGetProductVariants,
} from "../hooks/use-product-variants";
import { useStoreScope } from "@/shared/providers/store-scope-provider";
import { useFormatMoney } from "@/shared/hooks/use-format-money";
import type { ProductVariant } from "../types/product.type";
import { getApiErrorMessage } from "@/shared/api/get-api-error-message";

type Props = {
  variant: ProductVariant;
  productId: string;
};

type FieldProps = {
  label: string;
  value: string;
  onChangeText: (v: string) => void;
  placeholder?: string;
  keyboardType?: any;
};

function VField({
  label,
  value,
  onChangeText,
  placeholder,
  keyboardType,
}: FieldProps) {
  return (
    <View style={vStyles.field}>
      <Text style={vStyles.label}>{label}</Text>
      <TextInput
        style={vStyles.input}
        value={value}
        onChangeText={onChangeText}
        placeholder={placeholder}
        placeholderTextColor={Colors.placeholder}
        keyboardType={keyboardType ?? "default"}
      />
    </View>
  );
}

const vStyles = StyleSheet.create({
  field: { gap: 4 },
  label: { fontSize: 11, fontWeight: "600", color: Colors.placeholder },
  input: {
    borderWidth: 1,
    borderColor: Colors.border,
    borderRadius: 8,
    paddingHorizontal: 10,
    height: 40,
    fontSize: 14,
    color: Colors.foreground,
    backgroundColor: Colors.background,
  },
});

/**
 * One variant's photo, prices, stock, SKU and size, on its own page (it
 * was a tall sheet). Loads the product's variants and edits the one in
 * the route; saving goes back to the variants list.
 */
export function VariantEditScreen({
  productId,
  variantId,
}: {
  productId: string;
  variantId: string;
}) {
  const { data: variants = [], isLoading } = useGetProductVariants(productId);
  const variant = variants.find((v) => v.id === variantId) ?? null;
  if (!variant) {
    return (
      <SafeAreaView style={styles.safe} edges={["top"]}>
        <WashHeader title="Variant" />
        {isLoading ? (
          <ActivityIndicator color={Colors.primary} style={styles.loading} />
        ) : (
          <Text style={styles.missing}>This variant was removed.</Text>
        )}
      </SafeAreaView>
    );
  }
  // Keyed so the fourteen fields seed from this variant, not a sync.
  return <VariantForm key={variant.id} variant={variant} productId={productId} />;
}

function VariantForm({ variant, productId }: Props) {
  const contentWidth = useContentWidth();
  const open = true;
  const onClose = () => router.back();
  const { activeStoreId } = useStoreScope();
  const updateMutation = useUpdateVariant(productId);
  const { data: rawGalleryImages = [], isLoading: galleryLoading } =
    useGetProductGallery(open ? productId : null);

  // Whatever this variant is currently assigned to comes first, so
  // revisiting the sheet shows the picked photo up front instead of
  // wherever it happens to sit in the product's own gallery order. Keyed
  // off variant.image?.id (the saved assignment) rather than the live
  // selectedImageId, so the list doesn't reshuffle under the user's
  // finger while they're still tapping around before saving.
  const savedImageId = variant?.image?.id ?? null;
  const galleryImages = useMemo(() => {
    if (!savedImageId) return rawGalleryImages;
    const index = rawGalleryImages.findIndex((img) => img.id === savedImageId);
    if (index <= 0) return rawGalleryImages;
    const picked = rawGalleryImages[index];
    return [
      picked,
      ...rawGalleryImages.slice(0, index),
      ...rawGalleryImages.slice(index + 1),
    ];
  }, [rawGalleryImages, savedImageId]);

  // Seeded from the variant rather than synced in by an effect — the
  // caller keys this by variant id, so it remounts per record and there
  // is nothing to sync later. The API returns prices/dimensions as
  // numbers; TextInput state and the update DTO (@IsNumberString) both
  // need strings.
  const [sku, setSku] = useState(variant?.sku ?? "");
  const [barcode, setBarcode] = useState(variant?.barcode ?? "");
  const [regularPrice, setRegularPrice] = useState(
    variant?.regularPrice != null ? String(variant.regularPrice) : "0",
  );
  const [salePrice, setSalePrice] = useState(
    variant?.salePrice != null ? String(variant.salePrice) : "",
  );
  const [costPrice, setCostPrice] = useState(
    variant?.costPrice != null ? String(variant.costPrice) : "",
  );
  const { money } = useFormatMoney();

  /**
   * Margin against what the customer actually pays.
   *
   * A sale price takes precedence over the regular one — a discounted
   * item's real margin is the thing worth knowing before discounting it
   * further. Mirrors the admin's PricingFields so the two agree.
   */
  const margin = useMemo(() => {
    const toNum = (v: string) => {
      const t = v.trim();
      if (!t) return null;
      const n = Number(t);
      return Number.isFinite(n) ? n : null;
    };

    const c = toNum(costPrice);
    const sale = toNum(salePrice);
    const effective = sale ?? toNum(regularPrice);
    if (c === null || effective === null || effective <= 0) return null;

    const profit = effective - c;
    return {
      profit,
      percent: (profit / effective) * 100,
      onSale: sale !== null,
    };
  }, [costPrice, salePrice, regularPrice]);
  const [stockQuantity, setStockQuantity] = useState(
    String(variant?.inventory?.stockQuantity ?? ""),
  );
  const [lowStockThreshold, setLowStockThreshold] = useState(
    String(variant?.inventory?.lowStockThreshold ?? ""),
  );
  const [weight, setWeight] = useState(
    variant?.weight != null ? String(variant.weight) : "",
  );
  const [length, setLength] = useState(
    variant?.length != null ? String(variant.length) : "",
  );
  const [dimensionUnit, setDimensionUnit] = useState<DimensionUnit>(
    asDimensionUnit(variant?.dimensionUnit),
  );
  const [width, setWidth] = useState(
    variant?.width != null ? String(variant.width) : "",
  );
  const [height, setHeight] = useState(
    variant?.height != null ? String(variant.height) : "",
  );
  const [assigningImageId, setAssigningImageId] = useState<string | null>(
    null,
  );
  const [selectedImageId, setSelectedImageId] = useState<string | null>(
    variant?.image?.id ?? null,
  );
  const [error, setError] = useState<string | null>(null);

  // Point this variant at an existing gallery photo instead of uploading
  // a new one — matches the admin web picker model. Saves immediately on
  // tap, same as admin web, rather than waiting for "Save Changes".
  const pickFromGallery = async (imageId: string) => {
    if (!variant) return;
    setError(null);
    setAssigningImageId(imageId);

    // Optimistic — the border/check should reflect the tap immediately,
    // not wait for the mutation to resolve and the parent to refetch and
    // re-pass a fresh `variant` prop (previously this sheet derived
    // "selected" straight from that prop, which only ever updated when
    // the sheet was closed and reopened).
    const previousImageId = selectedImageId;
    setSelectedImageId(imageId);

    try {
      await updateMutation.mutateAsync({
        variantId: variant.id,
        payload: { existingImageId: imageId },
      });
    } catch (e: any) {
      setSelectedImageId(previousImageId);
      setError(getApiErrorMessage(e) ?? "Could not assign that photo");
    } finally {
      setAssigningImageId(null);
    }
  };

  const handleSave = async () => {
    if (!variant) return;
    setError(null);

    try {
      await updateMutation.mutateAsync({
        variantId: variant.id,
        payload: {
          storeId: activeStoreId,
          sku: sku.trim() || null,
          barcode: barcode.trim() || null,
          regularPrice: regularPrice || "0",
          salePrice: salePrice.trim() || null,
          removeSalePrice: !salePrice.trim(),
          // Null clears it. Cost is optional, and a variant whose cost is
          // unknown must stay unknown rather than becoming zero — the
          // profit reports exclude null and would count zero as free.
          costPrice: costPrice.trim() || null,
          stockQuantity: stockQuantity.trim() || null,
          safetyStock: lowStockThreshold.trim() || null,
          weight: weight.trim() || null,
          length: length.trim() || null,
          width: width.trim() || null,
          height: height.trim() || null,
          dimensionUnit,
        },
      });
      onClose();
    } catch (e: any) {
      setError(getApiErrorMessage(e) ?? "Could not save — please try again.");
    }
  };

  const variantLabel =
    [variant.option1, variant.option2, variant.option3]
      .filter(Boolean)
      .join(" · ") ||
    variant.title ||
    "Variant";

  return (
    <SafeAreaView style={styles.safe} edges={["top"]}>
      <View style={[styles.column, contentWidth]}>
        <WashHeader title={variantLabel} />
        <ScrollView
          style={styles.body}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
        >
          {/* Gallery picker — variants pick a photo from the product's
              gallery, they never upload their own. */}
          <Text style={styles.sectionTitle}>
            Choose from this product&apos;s photos
          </Text>
          {galleryImages.length > 0 ? (
            <ScrollView horizontal showsHorizontalScrollIndicator={false}>
              <View style={styles.galleryRow}>
                {galleryImages.map((img) => {
                  const isSelected = selectedImageId === img.id;
                  const isAssigning = assigningImageId === img.id;
                  return (
                    <Pressable
                      key={img.id}
                      onPress={() => pickFromGallery(img.id)}
                      disabled={updateMutation.isPending}
                      style={[
                        styles.galleryThumb,
                        isSelected && styles.galleryThumbSelected,
                      ]}
                    >
                      <Image source={{ uri: img.url }} style={styles.image} />
                      {isSelected && (
                        <View style={styles.selectedBadge}>
                          <Feather name="check" size={12} color="#fff" />
                        </View>
                      )}
                      {isAssigning && (
                        <View style={styles.imageOverlay}>
                          <ActivityIndicator size="small" color="#fff" />
                        </View>
                      )}
                    </Pressable>
                  );
                })}
              </View>
            </ScrollView>
          ) : galleryLoading ? (
            <Text style={styles.gallerySub}>Loading product photos…</Text>
          ) : (
            <Text style={styles.gallerySub}>
              No photos on this product yet — add one from the
              product&apos;s image section, then come back to assign it
              here.
            </Text>
          )}

          {/* Identity */}
          <Text style={styles.sectionTitle}>Identity</Text>
          <View style={styles.fieldRow}>
            <View style={styles.rowField}>
              <VField
                label="SKU"
                value={sku}
                onChangeText={setSku}
                placeholder="SKU"
              />
            </View>
            <View style={styles.rowField}>
              <VField
                label="Barcode"
                value={barcode}
                onChangeText={setBarcode}
                placeholder="Optional"
              />
            </View>
          </View>

          {/* Pricing */}
          <Text style={styles.sectionTitle}>Pricing</Text>
          <View style={styles.fieldRow}>
            <View style={styles.rowField}>
              <VField
                label="Regular Price"
                value={regularPrice}
                onChangeText={setRegularPrice}
                placeholder="0"
                keyboardType="decimal-pad"
              />
            </View>
            <View style={styles.rowField}>
              <VField
                label="Sale Price"
                value={salePrice}
                onChangeText={setSalePrice}
                placeholder="Optional"
                keyboardType="decimal-pad"
              />
            </View>
          </View>

          <View style={styles.fieldRow}>
            <View style={styles.rowField}>
              <VField
                label="Cost Price"
                value={costPrice}
                onChangeText={setCostPrice}
                placeholder="Optional"
                keyboardType="decimal-pad"
              />
            </View>
            <View style={styles.rowField} />
          </View>

          {/* What the cost price is for, shown as soon as both numbers
              exist rather than waiting for a report. */}
          {margin ? (
            <View
              style={[
                styles.marginBox,
                margin.profit < 0 && styles.marginBoxLoss,
              ]}
            >
              <Feather
                name={margin.profit >= 0 ? "trending-up" : "trending-down"}
                size={14}
                color={margin.profit >= 0 ? Colors.success : Colors.error}
              />
              <Text
                style={[
                  styles.marginText,
                  margin.profit < 0 && styles.marginTextLoss,
                ]}
              >
                {money(margin.profit)} profit · {margin.percent.toFixed(1)}%
                margin{margin.onSale ? " at the sale price" : ""}
              </Text>
            </View>
          ) : null}

          {/* Inventory */}
          <Text style={styles.sectionTitle}>Inventory</Text>
          <View style={styles.fieldRow}>
            <View style={styles.rowField}>
              <VField
                label="Stock Qty"
                value={stockQuantity}
                onChangeText={setStockQuantity}
                placeholder="0"
                keyboardType="numeric"
              />
            </View>
            <View style={styles.rowField}>
              <VField
                label="Low Stock"
                value={lowStockThreshold}
                onChangeText={setLowStockThreshold}
                placeholder="5"
                keyboardType="numeric"
              />
            </View>
          </View>

          {/* Dimensions */}
          <Text style={styles.sectionTitle}>Dimensions</Text>
          <DimensionUnitChips value={dimensionUnit} onChange={setDimensionUnit} />
          <View style={styles.fieldGrid}>
            <View style={styles.rowField}>
              <VField
                label="Weight (kg)"
                value={weight}
                onChangeText={setWeight}
                placeholder="0"
                keyboardType="decimal-pad"
              />
            </View>
            <View style={styles.rowField}>
              <VField
                label={`Length (${dimensionUnit})`}
                value={length}
                onChangeText={setLength}
                placeholder="0"
                keyboardType="decimal-pad"
              />
            </View>
            <View style={styles.rowField}>
              <VField
                label={`Width (${dimensionUnit})`}
                value={width}
                onChangeText={setWidth}
                placeholder="0"
                keyboardType="decimal-pad"
              />
            </View>
            <View style={styles.rowField}>
              <VField
                label={`Height (${dimensionUnit})`}
                value={height}
                onChangeText={setHeight}
                placeholder="0"
                keyboardType="decimal-pad"
              />
            </View>
          </View>

          {error && (
            <View style={styles.errorBox}>
              <Text style={styles.errorText}>{error}</Text>
            </View>
          )}

          <View style={{ height: 24 }} />
        </ScrollView>

        <BottomActionBar
          primary={{
            label: "Save changes",
            onPress: handleSave,
            loading: updateMutation.isPending,
          }}
        />
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: Colors.background },
  column: { flex: 1 },
  loading: { marginTop: 40 },
  missing: {
    marginTop: 16,
    paddingHorizontal: 16,
    fontSize: 15,
    color: Colors.foregroundMuted,
  },
  backdrop: { flex: 1, backgroundColor: Colors.black40 },
  sheet: {
    backgroundColor: Colors.card,
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    maxHeight: "92%",
    position: "absolute",
    bottom: 0,
    left: 0,
    right: 0,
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
  headerTitle: {
    fontSize: 16,
    fontWeight: "600",
    color: Colors.foreground,
    flex: 1,
  },
  body: { flex: 1, paddingHorizontal: 16, paddingTop: 4 },
  galleryRow: { flexDirection: "row", gap: 8, paddingBottom: 4 },
  galleryThumb: {
    width: 84,
    height: 84,
    borderRadius: 10,
    overflow: "hidden",
    borderWidth: 2,
    borderColor: "transparent",
    position: "relative",
  },
  galleryThumbSelected: { borderColor: Colors.primary },
  gallerySub: { fontSize: 12, color: Colors.placeholder, marginTop: 4 },
  image: { width: "100%", height: "100%" },
  selectedBadge: {
    position: "absolute",
    top: 4,
    right: 4,
    width: 18,
    height: 18,
    borderRadius: 9,
    backgroundColor: Colors.primary,
    alignItems: "center",
    justifyContent: "center",
  },
  imageOverlay: {
    ...StyleSheet.absoluteFill,
    backgroundColor: "rgba(0,0,0,0.4)",
    alignItems: "center",
    justifyContent: "center",
  },
  sectionTitle: {
    fontSize: 12,
    fontWeight: "600",
    color: Colors.placeholder,
    marginBottom: 10,
    marginTop: 16,
  },
  fieldRow: { flexDirection: "row", gap: 10 },
  fieldGrid: { flexDirection: "row", flexWrap: "wrap", gap: 10 },
  rowField: { flex: 1, minWidth: "45%" },
  errorBox: {
    marginTop: 12,
    backgroundColor: Colors.errorLight,
    borderRadius: 10,
    padding: 12,
    borderWidth: 1,
    borderColor: "#fecaca",
  },
  errorText: { fontSize: 13, color: Colors.error },
  marginBox: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    paddingHorizontal: 12,
    paddingVertical: 10,
    borderRadius: 10,
    backgroundColor: Colors.successLight,
    marginTop: 4,
  },
  marginBoxLoss: { backgroundColor: Colors.errorLight },
  marginText: { flex: 1, fontSize: 12, color: Colors.success },
  marginTextLoss: { color: Colors.error },
  saveBtn: { marginTop: 20 },
});
