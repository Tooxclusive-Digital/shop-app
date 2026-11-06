import { View, Text, Pressable, StyleSheet, Image } from "react-native";
import { Feather } from "@expo/vector-icons";
import { Colors } from "@/shared/constants/colors";
import type { Collection } from "../types/collection.type";

type Props = {
  collection: Collection;
  onPress: () => void;
};

export function CollectionRow({ collection, onPress }: Props) {
  return (
    <Pressable
      style={({ pressed }) => [styles.row, pressed && styles.pressed]}
      onPress={onPress}
    >
      {/* Image */}
      {collection.imageUrl ? (
        <Image
          source={{ uri: collection.imageUrl }}
          style={styles.image}
          resizeMode="cover"
        />
      ) : (
        <View style={styles.imagePlaceholder}>
          <Feather name="tag" size={16} color={Colors.subtle} />
        </View>
      )}

      {/* Info */}
      <View style={styles.info}>
        <View style={styles.topRow}>
          <Text style={styles.name} numberOfLines={1}>
            {collection.name}
          </Text>
        </View>

        {!!collection.description && (
          <Text style={styles.desc} numberOfLines={1}>
            {collection.description}
          </Text>
        )}

        <Text style={styles.meta}>
          {collection.productCount ?? 0} product
          {(collection.productCount ?? 0) !== 1 ? "s" : ""}
        </Text>
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 16,
    paddingVertical: 12,
    gap: 12,
  },
  pressed: { backgroundColor: Colors.muted },
  image: {
    width: 40,
    height: 40,
    borderRadius: 8,
    backgroundColor: Colors.muted,
    flexShrink: 0,
  },
  imagePlaceholder: {
    width: 40,
    height: 40,
    borderRadius: 8,
    backgroundColor: Colors.muted,
    alignItems: "center",
    justifyContent: "center",
    flexShrink: 0,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  info: { flex: 1, gap: 3 },
  topRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 8,
  },
  name: { flex: 1, fontSize: 14, fontWeight: "500", color: Colors.foreground },
  desc: { fontSize: 12, color: Colors.foregroundMuted },
  meta: { fontSize: 12, color: Colors.foregroundMuted },
  badge: { paddingHorizontal: 8, paddingVertical: 3, borderRadius: 6 },
  badgeText: { fontSize: 11, fontWeight: "600" },
});
