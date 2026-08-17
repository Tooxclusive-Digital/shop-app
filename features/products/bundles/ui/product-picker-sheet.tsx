import { useMemo, useState, useCallback, useEffect } from "react";
import {
  View,
  Text,
  TextInput,
  Pressable,
  FlatList,
  Image,
  StyleSheet,
} from "react-native";
import { Feather } from "@expo/vector-icons";
import { SheetModal } from "@/shared/ui/sheet-modal";
import { Colors } from "@/shared/constants/colors";
import { Button } from "@/shared/ui/button";
import { useDebounceValue } from "@/shared/hooks/use-debounce";
import { useGetProducts } from "@/features/products/hooks/use-products";
import type { ProductListRow } from "@/features/products/types/product.type";

type Props = {
  open: boolean;
  onClose: () => void;
  onSelect: (product: ProductListRow, quantity: number) => void;
  excludeIds: string[];
  storeId?: string | null;
};

export function ProductPickerSheet({
  open,
  onClose,
  onSelect,
  excludeIds,
  storeId,
}: Props) {
  const [search, setSearch] = useState("");
  const [selected, setSelected] = useState<ProductListRow | null>(null);
  const [quantity, setQuantity] = useState(1);

  const debouncedSearch = useDebounceValue(search, 400);

  const params = useMemo(
    () => ({
      storeId: storeId ?? undefined,
      search: debouncedSearch.trim() || undefined,
      limit: 50,
      offset: 0,
    }),
    [storeId, debouncedSearch],
  );

  const { data, isLoading } = useGetProducts(params);

  const products = useMemo(() => {
    const rows = data?.rows ?? [];
    return rows.filter((p) => !excludeIds.includes(p.id));
  }, [data, excludeIds]);

  useEffect(() => {
    if (!open) {
      setSearch("");
      setSelected(null);
      setQuantity(1);
    }
  }, [open]);

  const handlePickRow = useCallback((product: ProductListRow) => {
    setSelected(product);
    setQuantity(1);
  }, []);

  const handleConfirm = () => {
    if (!selected) return;
    onSelect(selected, quantity);
    setSelected(null);
    setQuantity(1);
    setSearch("");
  };

  const renderItem = useCallback(
    ({ item }: { item: ProductListRow }) => {
      const isSelected = selected?.id === item.id;
      return (
        <Pressable
          style={({ pressed }) => [
            styles.row,
            isSelected && styles.rowSelected,
            pressed && styles.rowPressed,
          ]}
          onPress={() => handlePickRow(item)}
        >
          <View style={styles.thumb}>
            {item.imageUrl ? (
              <Image source={{ uri: item.imageUrl }} style={styles.thumbImg} />
            ) : (
              <Feather name="box" size={20} color={Colors.placeholder} />
            )}
          </View>
          <View style={styles.rowContent}>
            <Text style={styles.rowName} numberOfLines={1}>
              {item.name}
            </Text>
            {item.priceLabel ? (
              <Text style={styles.rowMeta} numberOfLines={1}>
                {item.priceLabel}
              </Text>
            ) : null}
          </View>
          {isSelected ? (
            <Feather name="check-circle" size={22} color={Colors.primary} />
          ) : (
            <Feather name="circle" size={22} color={Colors.border} />
          )}
        </Pressable>
      );
    },
    [selected, handlePickRow],
  );

  return (
    <SheetModal
      visible={open}
      onClose={onClose}
      padded={false}
      sheetStyle={{ maxHeight: "92%", minHeight: "80%" }}
      keyboardAvoiding
    >
      <View style={styles.inner}>
        <View style={styles.header}>
          <Text style={styles.title}>Add product</Text>
          <Pressable onPress={onClose} hitSlop={8} style={styles.closeBtn}>
            <Feather name="x" size={22} color={Colors.foreground} />
          </Pressable>
        </View>

        <View style={styles.searchWrap}>
          <View style={styles.searchBox}>
            <Feather name="search" size={16} color={Colors.placeholder} />
            <TextInput
              style={styles.searchInput}
              placeholder="Search products…"
              placeholderTextColor={Colors.placeholder}
              value={search}
              onChangeText={setSearch}
              autoCapitalize="none"
              autoCorrect={false}
            />
            {search.length > 0 && (
              <Pressable onPress={() => setSearch("")} hitSlop={8}>
                <Feather name="x-circle" size={16} color={Colors.placeholder} />
              </Pressable>
            )}
          </View>
        </View>

        {isLoading ? (
          <View style={styles.emptyWrap}>
            <Text style={styles.emptyText}>Loading products…</Text>
          </View>
        ) : products.length === 0 ? (
          <View style={styles.emptyWrap}>
            <Text style={styles.emptyText}>
              {search ? "No products match your search" : "No products available"}
            </Text>
          </View>
        ) : (
          <FlatList
            data={products}
            keyExtractor={(item) => item.id}
            renderItem={renderItem}
            ItemSeparatorComponent={() => <View style={styles.separator} />}
            contentContainerStyle={styles.listContent}
            keyboardShouldPersistTaps="handled"
            showsVerticalScrollIndicator={false}
          />
        )}

        {selected && (
          <View style={styles.footer}>
            <View style={styles.selectedRow}>
              <Text style={styles.selectedName} numberOfLines={1}>
                {selected.name}
              </Text>
              <View style={styles.stepper}>
                <Pressable
                  style={styles.stepperBtn}
                  onPress={() => setQuantity((q) => Math.max(1, q - 1))}
                  hitSlop={8}
                >
                  <Feather name="minus" size={16} color={Colors.foreground} />
                </Pressable>
                <Text style={styles.stepperValue}>{quantity}</Text>
                <Pressable
                  style={styles.stepperBtn}
                  onPress={() => setQuantity((q) => q + 1)}
                  hitSlop={8}
                >
                  <Feather name="plus" size={16} color={Colors.foreground} />
                </Pressable>
              </View>
            </View>
            <Button onPress={handleConfirm}>Add</Button>
          </View>
        )}
      </View>
    </SheetModal>
  );
}

const styles = StyleSheet.create({
  inner: { flex: 1 },
  header: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: Colors.borderFaint,
  },
  title: { fontSize: 17, fontWeight: "600", color: Colors.foreground },
  closeBtn: { padding: 4 },
  searchWrap: { paddingHorizontal: 16, paddingVertical: 12 },
  searchBox: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: Colors.muted,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: Colors.border,
    paddingHorizontal: 12,
    height: 40,
    gap: 8,
  },
  searchInput: { flex: 1, fontSize: 14, color: Colors.foreground },
  listContent: { paddingBottom: 24 },
  separator: { height: 1, backgroundColor: Colors.borderFaint },
  row: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 16,
    paddingVertical: 12,
    gap: 12,
  },
  rowSelected: { backgroundColor: Colors.primaryLight },
  rowPressed: { backgroundColor: Colors.muted },
  thumb: {
    width: 40,
    height: 40,
    borderRadius: 8,
    backgroundColor: Colors.muted,
    borderWidth: 1,
    borderColor: Colors.border,
    alignItems: "center",
    justifyContent: "center",
    overflow: "hidden",
    flexShrink: 0,
  },
  thumbImg: { width: "100%", height: "100%" },
  rowContent: { flex: 1, gap: 2 },
  rowName: { fontSize: 14, fontWeight: "600", color: Colors.foreground },
  rowMeta: { fontSize: 12, color: Colors.placeholder },
  emptyWrap: { flex: 1, alignItems: "center", justifyContent: "center", padding: 32 },
  emptyText: { fontSize: 13, color: Colors.placeholder, textAlign: "center" },
  footer: {
    borderTopWidth: 1,
    borderTopColor: Colors.borderFaint,
    paddingHorizontal: 16,
    paddingTop: 12,
    paddingBottom: 12,
    gap: 12,
  },
  selectedRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 12,
  },
  selectedName: { flex: 1, fontSize: 14, fontWeight: "600", color: Colors.foreground },
  stepper: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    backgroundColor: Colors.muted,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: Colors.border,
    paddingHorizontal: 4,
  },
  stepperBtn: {
    width: 28,
    height: 28,
    alignItems: "center",
    justifyContent: "center",
  },
  stepperValue: {
    minWidth: 24,
    textAlign: "center",
    fontSize: 14,
    fontWeight: "600",
    color: Colors.foreground,
  },
});
