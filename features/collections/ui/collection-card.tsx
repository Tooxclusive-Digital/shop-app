import { View, Text, Pressable, StyleSheet, Image } from "react-native";
import { Feather } from "@expo/vector-icons";
import { Colors } from "@/shared/constants/colors";
import type { Collection } from "../types/collection.type";

type Props = {
  collection: Collection;
  onPress: () => void;
};

export function CollectionCard({ collection, onPress }: Props) {
  return (
    <Pressable
      style={({ pressed }) => [styles.card, pressed && styles.pressed]}
      onPress={onPress}
    >
      {collection.imageUrl ? (
        <Image
          source={{ uri: collection.imageUrl }}
          style={styles.image}
          resizeMode="cover"
        />
      ) : (
        <View style={styles.imagePlaceholder}>
          <Feather name="tag" size={22} color={Colors.subtle} />
        </View>
      )}
      <Text style={styles.name} numberOfLines={1}>
        {collection.name}
      </Text>
      <Text style={styles.meta}>
        {collection.productCount ?? 0} item
        {(collection.productCount ?? 0) !== 1 ? "s" : ""}
      </Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  card: {
    flex: 1,
    gap: 6,
  },
  pressed: { opacity: 0.7 },
  image: {
    width: "100%",
    aspectRatio: 1,
    borderRadius: 12,
    backgroundColor: Colors.muted,
  },
  imagePlaceholder: {
    width: "100%",
    aspectRatio: 1,
    borderRadius: 12,
    backgroundColor: Colors.muted,
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 1,
    borderColor: Colors.border,
  },
  name: {
    fontSize: 12,
    fontWeight: "600",
    color: Colors.foreground,
  },
  meta: {
    fontSize: 10,
    color: Colors.placeholder,
  },
});
