import { useEffect, useMemo, useState } from "react";
import {
  View,
  Text,
  Pressable,
  StyleSheet,
  ActivityIndicator,
  FlatList,
} from "react-native";
import { Feather } from "@expo/vector-icons";
import { useGetCollections } from "@/features/collections/hooks/use-collections";
import { collectionsInTreeOrder } from "@/features/collections/lib/collection-tree";
import { Colors } from "@/shared/constants/colors";
import { SheetModal } from "@/shared/ui/sheet-modal";
import { SearchField } from "@/shared/ui/search-field";

/**
 * The product's collections, kept short on the form however many the
 * store has (redesign, 2026-11-06): a row saying what's picked, the picks
 * as tags you can remove, and a searchable list in a sheet to choose
 * from, sub-collections under their parent. It listed every collection
 * as a tick box on the page, so thirty collections were thirty rows.
 *
 * Product categories are the same backend entity the app's Collections
 * screen manages (both hit /api/catalog/categories).
 */
export function CategoryPicker({
  selectedIds,
  onChange,
  autoSelectId,
  onAutoSelected,
}: {
  selectedIds: string[];
  onChange: (ids: string[]) => void;
  /** A just-created category's id: once it shows up in the fetched list
   * it's ticked, instead of leaving the merchant to find it. */
  autoSelectId?: string | null;
  onAutoSelected?: () => void;
}) {
  const { data: collections = [], isLoading } = useGetCollections();
  const [open, setOpen] = useState(false);

  useEffect(() => {
    if (
      autoSelectId &&
      collections.some((c) => c.id === autoSelectId) &&
      !selectedIds.includes(autoSelectId)
    ) {
      onChange([...selectedIds, autoSelectId]);
      onAutoSelected?.();
    }
  }, [autoSelectId, collections, selectedIds, onChange, onAutoSelected]);

  const picked = collections.filter((c) => selectedIds.includes(c.id));
  const summary =
    picked.length === 0
      ? "None"
      : picked.length <= 2
        ? picked.map((c) => c.name).join(", ")
        : `${picked
            .slice(0, 2)
            .map((c) => c.name)
            .join(", ")} +${picked.length - 2}`;

  if (isLoading) {
    return (
      <View style={styles.loading}>
        <ActivityIndicator size="small" color={Colors.primary} />
      </View>
    );
  }
  if (collections.length === 0) {
    return <Text style={styles.empty}>No collections yet.</Text>;
  }

  return (
    <View>
      <Pressable
        style={({ pressed }) => [styles.row, pressed && styles.pressed]}
        onPress={() => setOpen(true)}
        accessibilityRole="button"
        accessibilityLabel="Choose collections"
      >
        <Text style={styles.rowLabel}>In</Text>
        <Text
          style={[styles.rowValue, picked.length === 0 && styles.muted]}
          numberOfLines={1}
        >
          {summary}
        </Text>
        <Feather name="chevron-right" size={18} color={Colors.placeholder} />
      </Pressable>

      {picked.length > 0 && (
        <View style={styles.tags}>
          {picked.map((c) => (
            <View key={c.id} style={styles.tag}>
              <Text style={styles.tagText} numberOfLines={1}>
                {c.name}
              </Text>
              <Pressable
                onPress={() =>
                  onChange(selectedIds.filter((id) => id !== c.id))
                }
                hitSlop={8}
                accessibilityLabel={`Remove from ${c.name}`}
              >
                <Feather name="x" size={14} color={Colors.foregroundMuted} />
              </Pressable>
            </View>
          ))}
        </View>
      )}

      {open && (
        <CollectionsSheet
          selectedIds={selectedIds}
          onChange={onChange}
          onClose={() => setOpen(false)}
        />
      )}
    </View>
  );
}

function CollectionsSheet({
  selectedIds,
  onChange,
  onClose,
}: {
  selectedIds: string[];
  onChange: (ids: string[]) => void;
  onClose: () => void;
}) {
  const { data: collections = [] } = useGetCollections();
  const [search, setSearch] = useState("");

  // As the tree, sub-collections indented under their parent; a search
  // shows the matches flat.
  const rows = useMemo(() => {
    const q = search.trim().toLowerCase();
    const tree = collectionsInTreeOrder(collections);
    return q
      ? tree
          .filter(({ collection }) => collection.name.toLowerCase().includes(q))
          .map(({ collection }) => ({ collection, depth: 0 }))
      : tree;
  }, [collections, search]);

  const toggle = (id: string) =>
    onChange(
      selectedIds.includes(id)
        ? selectedIds.filter((x) => x !== id)
        : [...selectedIds, id],
    );

  return (
    <SheetModal
      visible
      onClose={onClose}
      padded={false}
      keyboardAvoiding
      sheetStyle={{ maxHeight: "85%" }}
    >
      <View style={styles.sheetHeader}>
        <Text style={styles.sheetTitle}>Collections</Text>
        <Pressable onPress={onClose} hitSlop={8} accessibilityRole="button">
          <Text style={styles.done}>Done</Text>
        </Pressable>
      </View>
      <SearchField
        value={search}
        onChangeText={setSearch}
        placeholder="Search collections"
        style={styles.search}
      />
      <FlatList
        style={styles.list}
        contentContainerStyle={styles.listContent}
        data={rows}
        keyExtractor={(r) => r.collection.id}
        keyboardShouldPersistTaps="handled"
        renderItem={({ item: { collection, depth } }) => {
          const checked = selectedIds.includes(collection.id);
          return (
            <Pressable
              style={({ pressed }) => [
                styles.option,
                { paddingLeft: depth * 18 },
                pressed && styles.pressed,
              ]}
              onPress={() => toggle(collection.id)}
              accessibilityRole="checkbox"
              accessibilityState={{ checked }}
            >
              <Text style={styles.optionText} numberOfLines={1}>
                {collection.name}
              </Text>
              <View style={[styles.box, checked && styles.boxOn]}>
                {checked && <Feather name="check" size={14} color="#fff" />}
              </View>
            </Pressable>
          );
        }}
        ListEmptyComponent={
          <Text style={styles.empty}>No collection matches “{search.trim()}”.</Text>
        }
      />
    </SheetModal>
  );
}

const styles = StyleSheet.create({
  loading: { paddingVertical: 12, alignItems: "center" },
  empty: { fontSize: 14, color: Colors.foregroundMuted, paddingVertical: 10 },
  row: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    minHeight: 46,
  },
  pressed: { opacity: 0.6 },
  rowLabel: { fontSize: 15, color: Colors.foregroundMuted },
  rowValue: {
    flex: 1,
    textAlign: "right",
    fontSize: 15,
    fontWeight: "500",
    color: Colors.foreground,
  },
  muted: { color: Colors.placeholder },
  tags: { flexDirection: "row", flexWrap: "wrap", gap: 8, paddingTop: 4 },
  tag: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    maxWidth: "100%",
    height: 30,
    paddingLeft: 10,
    paddingRight: 8,
    borderRadius: 15,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  tagText: { flexShrink: 1, fontSize: 14, color: Colors.foreground },
  sheetHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 16,
    paddingTop: 8,
    paddingBottom: 10,
  },
  sheetTitle: { fontSize: 17, fontWeight: "600", color: Colors.foreground },
  done: { fontSize: 15, fontWeight: "600", color: Colors.primary },
  search: { marginHorizontal: 16, marginBottom: 6 },
  list: { flexShrink: 1 },
  listContent: { paddingHorizontal: 16, paddingBottom: 32 },
  option: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    minHeight: 48,
    borderBottomWidth: 1,
    borderBottomColor: Colors.borderLight,
  },
  optionText: { flex: 1, minWidth: 0, fontSize: 15, color: Colors.foreground },
  box: {
    width: 22,
    height: 22,
    borderRadius: 6,
    borderWidth: 1.5,
    borderColor: Colors.border,
    alignItems: "center",
    justifyContent: "center",
  },
  boxOn: { backgroundColor: Colors.primary, borderColor: Colors.primary },
});
