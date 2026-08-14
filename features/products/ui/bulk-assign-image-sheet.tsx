import {
  View,
  Text,
  Pressable,
  StyleSheet,
  ScrollView,
  Image,
} from "react-native";
import { useState } from "react";
import { SheetModal } from "@/shared/ui/sheet-modal";
import { Feather } from "@expo/vector-icons";
import { Colors } from "@/shared/constants/colors";
import { Button } from "@/shared/ui/button";
import {
  useGetProductGallery,
  useBulkAssignImage,
} from "../hooks/use-product-variants";
import type { ProductVariant } from "../types/product.type";
import { getApiErrorMessage } from "@/shared/api/get-api-error-message";

type Props = {
  open: boolean;
  onClose: () => void;
  productId: string;
  variants: ProductVariant[];
  colorOptionIndex: number;
  colorValues: string[];
  initialColorValue: string | null;
};

function getColorValue(v: ProductVariant, colorOptionIndex: number) {
  if (colorOptionIndex === 0) return v.option1 ?? "";
  if (colorOptionIndex === 1) return v.option2 ?? "";
  if (colorOptionIndex === 2) return v.option3 ?? "";
  return "";
}

/** Whichever image the variants of this colour already point at — the
 * most common one wins if they somehow disagree — so the sheet opens
 * showing what's currently assigned instead of a blind, unselected pick. */
function currentImageIdForColor(
  variants: ProductVariant[],
  colorOptionIndex: number,
  colorValue: string,
) {
  if (colorOptionIndex === -1 || !colorValue) return null;

  const counts = new Map<string, number>();
  for (const v of variants) {
    if (getColorValue(v, colorOptionIndex).trim() !== colorValue) continue;
    const imageId = v.image?.id;
    if (!imageId) continue;
    counts.set(imageId, (counts.get(imageId) ?? 0) + 1);
  }

  let best: string | null = null;
  let bestCount = 0;
  for (const [imageId, count] of counts) {
    if (count > bestCount) {
      best = imageId;
      bestCount = count;
    }
  }
  return best;
}

/** "Assign this photo to every variant where Colour = X" — picks one
 * photo from the product's gallery and applies it to every variant
 * sharing the chosen colour, in one action instead of once per size.
 * Mirrors admin web's bulk-assign-image-dialog. */
export function BulkAssignImageSheet({
  open,
  onClose,
  productId,
  variants,
  colorOptionIndex,
  colorValues,
  initialColorValue,
}: Props) {
  const { data: galleryImages = [], isLoading: galleryLoading } =
    useGetProductGallery(open ? productId : null);
  const bulkAssign = useBulkAssignImage(productId);

  const initialColor = initialColorValue ?? colorValues[0] ?? "";

  const [colorValue, setColorValue] = useState<string>(initialColor);
  const [selectedImageId, setSelectedImageId] = useState<string | null>(() =>
    currentImageIdForColor(variants, colorOptionIndex, initialColor),
  );
  const [error, setError] = useState<string | null>(null);

  const handleSelectColor = (color: string) => {
    setColorValue(color);
    setSelectedImageId(
      currentImageIdForColor(variants, colorOptionIndex, color),
    );
  };

  const handleAssign = async () => {
    if (!colorValue || !selectedImageId) return;
    setError(null);
    try {
      const result = await bulkAssign.mutateAsync({
        imageId: selectedImageId,
        optionValue: colorValue,
      });
      onClose();
      // Fire-and-forget: caller re-fetches on invalidate, no need to await
      // a toast here since the sheet is already closing.
      void result;
    } catch (e: any) {
      setError(getApiErrorMessage(e) ?? "Could not assign photo");
    }
  };

  return (
    <SheetModal
      visible={open}
      onClose={onClose}
      padded={false}
      sheetStyle={{ maxHeight: "85%" }}
    >
      <View style={styles.header}>
        <Text style={styles.headerTitle}>Assign photo to a colour</Text>
        <Pressable onPress={onClose} hitSlop={8}>
          <Feather name="x" size={22} color={Colors.placeholder} />
        </Pressable>
      </View>

      <ScrollView
        style={styles.body}
        showsVerticalScrollIndicator={false}
      >
        <Text style={styles.sectionTitle}>Colour</Text>
        <ScrollView horizontal showsHorizontalScrollIndicator={false}>
          <View style={styles.colorRow}>
            {colorValues.map((c) => {
              const active = c === colorValue;
              return (
                <Pressable
                  key={c}
                  onPress={() => handleSelectColor(c)}
                  style={[styles.colorChip, active && styles.colorChipActive]}
                >
                  <Text
                    style={[
                      styles.colorChipText,
                      active && styles.colorChipTextActive,
                    ]}
                  >
                    {c}
                  </Text>
                </Pressable>
              );
            })}
          </View>
        </ScrollView>

        <Text style={styles.sectionTitle}>Photo</Text>
        {galleryImages.length === 0 ? (
          <Text style={styles.gallerySub}>
            No photos on this product yet — upload one first.
          </Text>
        ) : galleryLoading ? (
          <Text style={styles.gallerySub}>Loading product photos…</Text>
        ) : (
          <View style={styles.galleryGrid}>
            {galleryImages.map((img) => {
              const isSelected = selectedImageId === img.id;
              return (
                <Pressable
                  key={img.id}
                  onPress={() => setSelectedImageId(img.id)}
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
                </Pressable>
              );
            })}
          </View>
        )}

        {error && (
          <View style={styles.errorBox}>
            <Text style={styles.errorText}>{error}</Text>
          </View>
        )}

        <Button
          onPress={handleAssign}
          loading={bulkAssign.isPending}
          disabled={!colorValue || !selectedImageId}
          style={styles.assignBtn}
        >
          Assign
        </Button>

        <View style={{ height: 32 }} />
      </ScrollView>
    </SheetModal>
  );
}

const styles = StyleSheet.create({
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
    fontWeight: "500",
    color: Colors.foreground,
    flex: 1,
  },
  body: { padding: 16 },
  sectionTitle: {
    fontSize: 12,
    fontWeight: "500",
    color: Colors.placeholder,
    textTransform: "uppercase",
    letterSpacing: 0.4,
    marginBottom: 10,
  },
  colorRow: { flexDirection: "row", gap: 8, paddingBottom: 4 },
  colorChip: {
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 20,
    backgroundColor: Colors.muted,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  colorChipActive: {
    backgroundColor: Colors.primaryLight,
    borderColor: Colors.primary,
  },
  colorChipText: { fontSize: 13, fontWeight: "500", color: Colors.placeholder },
  colorChipTextActive: { color: Colors.primary },
  gallerySub: { fontSize: 12, color: Colors.placeholder },
  galleryGrid: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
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
  errorBox: {
    marginTop: 16,
    backgroundColor: Colors.errorLight,
    borderRadius: 10,
    padding: 12,
    borderWidth: 1,
    borderColor: "#fecaca",
  },
  errorText: { fontSize: 13, color: Colors.error },
  assignBtn: { marginTop: 20 },
});
