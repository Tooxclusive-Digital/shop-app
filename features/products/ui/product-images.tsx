import {
  View,
  Text,
  Image,
  Pressable,
  StyleSheet,
  ScrollView,
} from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { Colors } from "@/shared/constants/colors";
import type { LocalImage } from "../hooks/use-product-images";

type Props = {
  images: LocalImage[];
  savedImages?: { url: string }[];
  maxImages: number;
  defaultIndex: number;
  onPick: () => void;
  onRemove: (index: number) => void;
  onSetDefault: (index: number) => void;
};

export function ProductImages({
  images,
  savedImages = [],
  maxImages,
  defaultIndex,
  onPick,
  onRemove,
  onSetDefault,
}: Props) {
  // Show local picked images if any, otherwise show saved
  const displayImages: { uri: string; isLocal: boolean }[] =
    images.length > 0
      ? images.map((img) => ({ uri: img.uri, isLocal: true }))
      : savedImages.slice(0, maxImages).map((img) => ({ uri: img.url, isLocal: false }));

  return (
    <View style={styles.wrapper}>
      <View style={styles.labelRow}>
        <Text style={styles.label}>Images</Text>
        <Text style={styles.hint}>
          {images.length > 0
            ? `${images.length}/${maxImages} selected (new)`
            : `up to ${maxImages}`}
        </Text>
      </View>

      <ScrollView horizontal showsHorizontalScrollIndicator={false}>
        <View style={styles.grid}>
          {displayImages.map((img, idx) => (
            <View key={idx} style={styles.imageWrap}>
              <Image source={{ uri: img.uri }} style={styles.image} />

              {/* Default badge */}
              {idx === defaultIndex && (
                <View style={styles.defaultBadge}>
                  <Text style={styles.defaultText}>Default</Text>
                </View>
              )}

              {/* Remove button — only for local images */}
              {img.isLocal && (
                <Pressable
                  style={styles.removeBtn}
                  onPress={() => onRemove(idx)}
                  hitSlop={4}
                >
                  <Ionicons name="close-circle" size={20} color="#fff" />
                </Pressable>
              )}

              {/* Set default button */}
              {idx !== defaultIndex && img.isLocal && (
                <Pressable
                  style={styles.setDefaultBtn}
                  onPress={() => onSetDefault(idx)}
                >
                  <Text style={styles.setDefaultText}>Set default</Text>
                </Pressable>
              )}
            </View>
          ))}

          {/* Add more button */}
          {images.length < maxImages && (
            <Pressable
              style={({ pressed }) => [styles.addBtn, pressed && { opacity: 0.7 }]}
              onPress={onPick}
            >
              <Ionicons name="add" size={28} color={Colors.primary} />
              <Text style={styles.addText}>
                {displayImages.length === 0 ? "Add photos" : "Add more"}
              </Text>
            </Pressable>
          )}
        </View>
      </ScrollView>

      {images.length > 0 && (
        <Text style={styles.note}>
          New images will replace existing ones when you save.
        </Text>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  wrapper: { gap: 8 },
  labelRow: { flexDirection: "row", alignItems: "center", justifyContent: "space-between" },
  label: {
    fontSize: 12,
    fontWeight: "700",
    color: Colors.placeholder,
    textTransform: "uppercase",
    letterSpacing: 0.3,
  },
  hint: { fontSize: 11, color: Colors.subtle },
  grid: { flexDirection: "row", gap: 8, paddingVertical: 4 },
  imageWrap: {
    width: 100,
    height: 100,
    borderRadius: 10,
    overflow: "hidden",
    position: "relative",
    borderWidth: 1,
    borderColor: Colors.border,
  },
  image: { width: "100%", height: "100%" },
  defaultBadge: {
    position: "absolute",
    bottom: 4,
    left: 4,
    backgroundColor: Colors.primary,
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 4,
  },
  defaultText: { fontSize: 9, fontWeight: "700", color: "#fff" },
  removeBtn: {
    position: "absolute",
    top: 2,
    right: 2,
    backgroundColor: "rgba(0,0,0,0.5)",
    borderRadius: 10,
  },
  setDefaultBtn: {
    position: "absolute",
    bottom: 4,
    left: 4,
    backgroundColor: "rgba(0,0,0,0.5)",
    paddingHorizontal: 5,
    paddingVertical: 2,
    borderRadius: 4,
  },
  setDefaultText: { fontSize: 9, color: "#fff", fontWeight: "600" },
  addBtn: {
    width: 100,
    height: 100,
    borderRadius: 10,
    borderWidth: 2,
    borderColor: Colors.border,
    borderStyle: "dashed",
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: Colors.muted,
    gap: 4,
  },
  addText: { fontSize: 11, color: Colors.primary, fontWeight: "600" },
  note: { fontSize: 11, color: Colors.placeholder, fontStyle: "italic" },
});
