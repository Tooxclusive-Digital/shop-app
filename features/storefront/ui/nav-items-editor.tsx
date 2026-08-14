import { useState } from "react";
import { View, Text, Pressable, StyleSheet } from "react-native";
import { Feather } from "@expo/vector-icons";
import { Colors } from "@/shared/constants/colors";
import { SheetModal } from "@/shared/ui/sheet-modal";
import { useGetCollections } from "@/features/collections/hooks/use-collections";
import {
  collectionHref,
  isBuiltInNavItem,
  isNavItemVisible,
  type NavItemLike,
} from "../helpers/nav-items";

export function NavItemsEditor({
  items,
  headerMenu,
  onChange,
}: {
  items: NavItemLike[];
  /** About/Contact/Blog toggles from the menu switches above. */
  headerMenu?: { about?: boolean; contact?: boolean; blog?: boolean };
  /** Receives the full nav.items array, built-ins included, in order. */
  onChange: (next: NavItemLike[]) => void;
}) {
  const { data: collections = [] } = useGetCollections();
  const [pickerOpen, setPickerOpen] = useState(false);

  // Items switched off above aren't in the menu, so they aren't listed
  // here either. They stay in the underlying array though — hiding is a
  // toggle, not a delete — so every mutation maps display indices back
  // to the real ones.
  const visibleIndices = items
    .map((item, index) => (isNavItemVisible(item, headerMenu) ? index : -1))
    .filter((index) => index !== -1);
  const visibleItems = visibleIndices.map((index) => items[index]);

  const usedHrefs = new Set(items.map((i) => i.href));
  const available = collections.filter(
    (c) => !usedHrefs.has(collectionHref(c, collections)),
  );

  const addCollection = (category: (typeof collections)[number]) => {
    onChange([
      ...items,
      { label: category.name, href: collectionHref(category, collections) },
    ]);
    setPickerOpen(false);
  };

  const removeAt = (displayIndex: number) => {
    const realIndex = visibleIndices[displayIndex];
    onChange(items.filter((_, i) => i !== realIndex));
  };

  const moveBy = (displayIndex: number, delta: number) => {
    const targetDisplay = displayIndex + delta;
    if (targetDisplay < 0 || targetDisplay >= visibleIndices.length) return;

    // Swap with the adjacent *visible* item — stepping one position in
    // the underlying array could land on a toggled-off item, which would
    // look like nothing happened.
    const from = visibleIndices[displayIndex];
    const to = visibleIndices[targetDisplay];

    const next = [...items];
    [next[from], next[to]] = [next[to], next[from]];
    onChange(next);
  };

  return (
    <>
      <Text style={styles.help}>
        Add collections to your menu. Home, Shop, About, Contact and Blog
        are managed above.
      </Text>

      {visibleItems.map((item, index) => {
        const builtIn = isBuiltInNavItem(item);

        return (
          <View key={`${item.href}-${index}`} style={styles.row}>
            <View style={styles.rowText}>
              <Text style={styles.rowLabel} numberOfLines={1}>
                {item.label}
              </Text>
              <Text style={styles.rowHref} numberOfLines={1}>
                {item.href}
              </Text>
            </View>

            <Pressable
              hitSlop={6}
              disabled={index === 0}
              onPress={() => moveBy(index, -1)}
            >
              <Feather
                name="arrow-up"
                size={17}
                color={index === 0 ? Colors.subtle : Colors.foregroundMuted}
              />
            </Pressable>

            <Pressable
              hitSlop={6}
              disabled={index === visibleItems.length - 1}
              onPress={() => moveBy(index, 1)}
            >
              <Feather
                name="arrow-down"
                size={17}
                color={
                  index === visibleItems.length - 1
                    ? Colors.subtle
                    : Colors.foregroundMuted
                }
              />
            </Pressable>

            {builtIn ? (
              <Feather name="lock" size={15} color={Colors.placeholder} />
            ) : (
              <Pressable hitSlop={6} onPress={() => removeAt(index)}>
                <Feather name="trash-2" size={17} color={Colors.error} />
              </Pressable>
            )}
          </View>
        );
      })}

      <Pressable
        style={styles.addBtn}
        disabled={available.length === 0}
        onPress={() => setPickerOpen(true)}
      >
        <Feather
          name="plus"
          size={16}
          color={available.length === 0 ? Colors.placeholder : Colors.primary}
        />
        <Text
          style={[
            styles.addText,
            available.length === 0 && { color: Colors.placeholder },
          ]}
        >
          {available.length === 0 ? "No collections left to add" : "Add collection"}
        </Text>
      </Pressable>

      <SheetModal visible={pickerOpen} onClose={() => setPickerOpen(false)}>
        <View style={styles.picker}>
          <Text style={styles.pickerTitle}>Add a collection</Text>
          {available.map((c) => (
            <Pressable
              key={c.id}
              style={styles.pickerRow}
              onPress={() => addCollection(c)}
            >
              <Text style={styles.pickerLabel}>{c.name}</Text>
              <Feather name="plus" size={16} color={Colors.primary} />
            </Pressable>
          ))}
        </View>
      </SheetModal>
    </>
  );
}

const styles = StyleSheet.create({
  help: {
    fontSize: 12,
    color: Colors.placeholder,
    marginBottom: 10,
  },
  row: {
    flexDirection: "row",
    alignItems: "center",
    gap: 14,
    paddingVertical: 10,
    borderBottomWidth: 1,
    borderBottomColor: Colors.borderFaint,
  },
  rowText: { flex: 1, minWidth: 0 },
  rowLabel: { fontSize: 14, fontWeight: "600", color: Colors.foreground },
  rowHref: { fontSize: 11, color: Colors.placeholder, marginTop: 1 },
  addBtn: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    paddingVertical: 12,
  },
  addText: { fontSize: 13, fontWeight: "600", color: Colors.primary },
  picker: { paddingBottom: 8 },
  pickerTitle: {
    fontSize: 16,
    fontWeight: "600",
    color: Colors.foreground,
    marginBottom: 8,
  },
  pickerRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingVertical: 14,
    borderBottomWidth: 1,
    borderBottomColor: Colors.borderFaint,
  },
  pickerLabel: { fontSize: 14, color: Colors.foreground },
});
