import { View, Text, Pressable, StyleSheet, Image } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { Colors } from "@/shared/constants/colors";
import type { MediaFile } from "../types/media.type";

function isImage(mimeType: string) {
  return mimeType.startsWith("image/");
}

type Props = {
  item: MediaFile;
  onPress: (item: MediaFile) => void;
};

export function FileGridItem({ item, onPress }: Props) {
  const img = isImage(item.mimeType);
  const ext = item.mimeType.split("/")[1]?.toUpperCase() ?? "FILE";

  return (
    <Pressable
      style={({ pressed }) => [styles.cell, pressed && styles.cellPressed]}
      onPress={() => onPress(item)}
    >
      {img && item.url ? (
        <Image source={{ uri: item.url }} style={styles.thumb} />
      ) : (
        <View style={styles.filePlaceholder}>
          <Ionicons
            name="document-outline"
            size={28}
            color={Colors.placeholder}
          />
          <Text style={styles.extLabel} numberOfLines={1}>
            {ext}
          </Text>
        </View>
      )}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  cell: {
    flex: 1,
    aspectRatio: 1,
    margin: 2,
    borderRadius: 8,
    overflow: "hidden",
    backgroundColor: Colors.muted,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  cellPressed: { opacity: 0.75 },
  thumb: { width: "100%", height: "100%" },
  filePlaceholder: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    gap: 4,
    padding: 8,
  },
  extLabel: {
    fontSize: 10,
    fontWeight: "700",
    color: Colors.placeholder,
    textAlign: "center",
  },
});
