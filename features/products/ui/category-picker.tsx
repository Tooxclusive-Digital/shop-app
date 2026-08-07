import { View, Text, Pressable, StyleSheet, ActivityIndicator } from "react-native";
import { Feather } from "@expo/vector-icons";
import { useGetCollections } from "@/features/collections/hooks/use-collections";
import { Colors } from "@/shared/constants/colors";

// Product categories are the same backend entity the app's Collections
// screen manages (both hit /api/catalog/categories) — this just reuses
// that data source rather than fetching a separate "categories" list. No
// create-new-category affordance here, unlike admin web's picker: category
// management already has a home in the Collections screen.
export function CategoryPicker({
  selectedIds,
  onChange,
}: {
  selectedIds: string[];
  onChange: (ids: string[]) => void;
}) {
  const { data: collections, isLoading } = useGetCollections();

  const toggle = (id: string) => {
    if (selectedIds.includes(id)) {
      onChange(selectedIds.filter((x) => x !== id));
    } else {
      onChange([...selectedIds, id]);
    }
  };

  if (isLoading) {
    return (
      <View style={styles.loading}>
        <ActivityIndicator size="small" color={Colors.primary} />
      </View>
    );
  }

  if (!collections?.length) {
    return <Text style={styles.empty}>No categories yet.</Text>;
  }

  return (
    <View style={styles.list}>
      {collections.map((c) => {
        const checked = selectedIds.includes(c.id);
        return (
          <Pressable
            key={c.id}
            style={styles.row}
            onPress={() => toggle(c.id)}
          >
            <View style={[styles.checkbox, checked && styles.checkboxChecked]}>
              {checked && <Feather name="check" size={12} color="#fff" />}
            </View>
            <Text style={styles.label} numberOfLines={1}>
              {c.name}
            </Text>
          </Pressable>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  loading: { paddingVertical: 12, alignItems: "center" },
  empty: { fontSize: 13, color: Colors.placeholder, paddingVertical: 8 },
  list: { gap: 2 },
  row: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    paddingVertical: 8,
  },
  checkbox: {
    width: 20,
    height: 20,
    borderRadius: 5,
    borderWidth: 1.5,
    borderColor: Colors.border,
    alignItems: "center",
    justifyContent: "center",
  },
  checkboxChecked: {
    backgroundColor: Colors.primary,
    borderColor: Colors.primary,
  },
  label: { flex: 1, fontSize: 14, color: Colors.foreground },
});
