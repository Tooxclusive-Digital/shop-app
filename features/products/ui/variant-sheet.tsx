import {
  View,
  Text,
  Pressable,
  StyleSheet,
  TextInput,
  ScrollView,
  Image,
  ActivityIndicator,
  Alert,
} from "react-native";
import { useState, useEffect } from "react";
import { MediaPickerSheet } from "@/features/media/ui/media-picker-sheet";
import { SheetModal } from "@/shared/ui/sheet-modal";
import * as FileSystem from "expo-file-system/legacy";
import { Feather } from "@expo/vector-icons";
import { Colors } from "@/shared/constants/colors";
import { Button } from "@/shared/ui/button";
import { useUpdateVariant } from "../hooks/use-product-variants";
import useAxiosAuth from "@/shared/hooks/use-axios-auth";
import { useStoreScope } from "@/shared/providers/store-scope-provider";
import type { ProductVariant } from "../types/product.type";
import { getApiErrorMessage } from "@/shared/api/get-api-error-message";

type Props = {
  open: boolean;
  onClose: () => void;
  variant: ProductVariant | null;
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
  label: {
    fontSize: 11,
    fontWeight: "700",
    color: Colors.placeholder,
    textTransform: "uppercase",
    letterSpacing: 0.3,
  },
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

export function VariantSheet({ open, onClose, variant, productId }: Props) {
  const axios = useAxiosAuth();
  const { activeStoreId } = useStoreScope();
  const updateMutation = useUpdateVariant(productId);

  const [sku, setSku] = useState("");
  const [barcode, setBarcode] = useState("");
  const [regularPrice, setRegularPrice] = useState("0");
  const [salePrice, setSalePrice] = useState("");
  const [stockQuantity, setStockQuantity] = useState("");
  const [lowStockThreshold, setLowStockThreshold] = useState("");
  const [weight, setWeight] = useState("");
  const [length, setLength] = useState("");
  const [width, setWidth] = useState("");
  const [height, setHeight] = useState("");
  const [localImageUri, setLocalImageUri] = useState<string | null>(null);
  const [libraryOpen, setLibraryOpen] = useState(false);
  // Library pick, already copied into a product-owned key server-side.
  const [libraryImage, setLibraryImage] = useState<{
    key: string;
    url: string;
    fileName: string;
    mimeType: string;
  } | null>(null);

  const pickFromLibrary = async (
    items: {
      id: string;
      url: string;
      fileName: string;
      mimeType: string;
      source?: "media" | "product-image";
    }[],
  ) => {
    const item = items[0];
    if (!item) return;
    try {
      const res = await axios.post("/api/media/copy-to-product", {
        id: item.id,
        source: item.source ?? "media",
      });
      const copied = res.data?.data ?? res.data;
      setLibraryImage({
        key: copied.key,
        url: copied.url,
        fileName: copied.fileName ?? item.fileName,
        mimeType: copied.mimeType ?? item.mimeType,
      });
      setLocalImageUri(null);
    } catch {
      setError("Could not use that library image — please try again.");
    }
  };
  const [uploadingImage, setUploadingImage] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (open && variant) {
      setSku(variant.sku ?? "");
      setBarcode(variant.barcode ?? "");
      // The API returns prices/dimensions as numbers; TextInput state and
      // the update DTO (@IsNumberString) both need strings.
      setRegularPrice(
        variant.regularPrice != null ? String(variant.regularPrice) : "0",
      );
      setSalePrice(variant.salePrice != null ? String(variant.salePrice) : "");
      setStockQuantity(String(variant.inventory?.stockQuantity ?? ""));
      setLowStockThreshold(String(variant.inventory?.lowStockThreshold ?? ""));
      setWeight(variant.weight != null ? String(variant.weight) : "");
      setLength(variant.length != null ? String(variant.length) : "");
      setWidth(variant.width != null ? String(variant.width) : "");
      setHeight(variant.height != null ? String(variant.height) : "");
      setLocalImageUri(null);
      setError(null);
    }
  }, [open, variant]);

  const handlePickImage = () => setLibraryOpen(true);

  const handleSave = async () => {
    if (!variant) return;
    setError(null);

    let imagePayload: any = {};

    if (libraryImage) {
      imagePayload = {
        imageKey: libraryImage.key,
        imageUrl: libraryImage.url,
        imageFileName: libraryImage.fileName,
        imageMimeType: libraryImage.mimeType,
      };
    } else if (localImageUri) {
      setUploadingImage(true);
      try {
        const fileName =
          localImageUri.split("/").pop() ?? `variant-${Date.now()}.jpg`;
        const mimeType = "image/jpeg";

        const presignRes = await axios.post("/api/media/presign", {
          storeId: activeStoreId,
          folder: "variants",
          files: [{ fileName, mimeType }],
        });

        const uploads =
          presignRes.data?.uploads ?? presignRes.data?.data?.uploads ?? [];
        const u = uploads[0];
        if (!u) throw new Error("No presign URL");

        const result = await FileSystem.uploadAsync(
          u.uploadUrl,
          localImageUri,
          {
            httpMethod: "PUT",
            headers: { "Content-Type": mimeType },
          },
        );

        if (result.status < 200 || result.status >= 300) {
          throw new Error(`Upload failed: ${result.status}`);
        }

        await axios.post("/api/media/finalize", {
          key: u.key,
          url: u.url,
          fileName,
          mimeType,
          storeId: activeStoreId,
          folder: "variants",
        });

        imagePayload = {
          imageKey: u.key,
          imageUrl: u.url,
          imageFileName: fileName,
          imageMimeType: mimeType,
          imageAltText: variant.title ?? null,
        };
      } catch (e: any) {
        setError(getApiErrorMessage(e) ?? "Image upload failed");
        setUploadingImage(false);
        return;
      }
      setUploadingImage(false);
    }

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
          stockQuantity: stockQuantity.trim() || null,
          safetyStock: lowStockThreshold.trim() || null,
          weight: weight.trim() || null,
          length: length.trim() || null,
          width: width.trim() || null,
          height: height.trim() || null,
          ...imagePayload,
        },
      });
      onClose();
    } catch (e: any) {
      setError(getApiErrorMessage(e) ?? "Could not save — please try again.");
    }
  };

  if (!variant) return null;

  const variantLabel =
    [variant.option1, variant.option2, variant.option3]
      .filter(Boolean)
      .join(" · ") ||
    variant.title ||
    "Variant";

  const imageUri =
    libraryImage?.url ?? localImageUri ?? variant.image?.url ?? null;

  return (
    <SheetModal
      visible={open}
      onClose={onClose}
      keyboardAvoiding
      padded={false}
      sheetStyle={{ maxHeight: "92%" }}
    >
        <View style={styles.header}>
          <Text style={styles.headerTitle} numberOfLines={1}>
            {variantLabel}
          </Text>
          <Pressable onPress={onClose} hitSlop={8}>
            <Feather name="x" size={22} color={Colors.placeholder} />
          </Pressable>
        </View>

        <ScrollView
          style={styles.body}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
        >
          {/* Image */}
          <Pressable
            style={styles.imageRow}
            onPress={handlePickImage}
            disabled={uploadingImage}
          >
            <View style={styles.imageThumbnail}>
              {imageUri ? (
                <Image source={{ uri: imageUri }} style={styles.image} />
              ) : (
                <Feather name="image"
                  size={28}
                  color={Colors.placeholder}
                />
              )}
              {uploadingImage && (
                <View style={styles.imageOverlay}>
                  <ActivityIndicator size="small" color="#fff" />
                </View>
              )}
            </View>
            <View>
              <Text style={styles.imageLabel}>Variant Image</Text>
              <Text style={styles.imageSub}>Tap to change</Text>
            </View>
          </Pressable>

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
          <View style={styles.fieldGrid}>
            <View style={styles.rowField}>
              <VField
                label="Weight"
                value={weight}
                onChangeText={setWeight}
                placeholder="0"
                keyboardType="decimal-pad"
              />
            </View>
            <View style={styles.rowField}>
              <VField
                label="Length"
                value={length}
                onChangeText={setLength}
                placeholder="0"
                keyboardType="decimal-pad"
              />
            </View>
            <View style={styles.rowField}>
              <VField
                label="Width"
                value={width}
                onChangeText={setWidth}
                placeholder="0"
                keyboardType="decimal-pad"
              />
            </View>
            <View style={styles.rowField}>
              <VField
                label="Height"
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

          <Button
            onPress={handleSave}
            loading={updateMutation.isPending || uploadingImage}
            style={styles.saveBtn}
          >
            Save Changes
          </Button>

          <View style={{ height: 32 }} />
        </ScrollView>

      <MediaPickerSheet
        open={libraryOpen}
        onClose={() => setLibraryOpen(false)}
        onSelect={pickFromLibrary}
        title="Variant image"
      />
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
    fontWeight: "700",
    color: Colors.foreground,
    flex: 1,
  },
  body: { padding: 16 },
  imageRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    marginBottom: 20,
    padding: 12,
    backgroundColor: Colors.muted,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  imageThumbnail: {
    width: 56,
    height: 56,
    borderRadius: 10,
    backgroundColor: Colors.background,
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 1,
    borderColor: Colors.border,
    overflow: "hidden",
    position: "relative",
  },
  image: { width: "100%", height: "100%" },
  imageOverlay: {
    ...StyleSheet.absoluteFill,
    backgroundColor: "rgba(0,0,0,0.4)",
    alignItems: "center",
    justifyContent: "center",
  },
  imageLabel: { fontSize: 14, fontWeight: "600", color: Colors.foreground },
  imageSub: { fontSize: 12, color: Colors.placeholder },
  sectionTitle: {
    fontSize: 12,
    fontWeight: "700",
    color: Colors.placeholder,
    textTransform: "uppercase",
    letterSpacing: 0.4,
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
  saveBtn: { marginTop: 20 },
});
