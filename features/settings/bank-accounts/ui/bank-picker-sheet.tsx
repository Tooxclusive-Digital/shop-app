import { useMemo, useState } from "react";
import {
  View,
  Text,
  TextInput,
  FlatList,
  Pressable,
  StyleSheet,
} from "react-native";
import { Feather } from "@expo/vector-icons";

import { Colors } from "@/shared/constants/colors";
import { SheetModal } from "@/shared/ui/sheet-modal";
import type { PaystackBank } from "../hooks/use-bank-accounts";

/**
 * Bank picker with search.
 *
 * A plain list is unusable here: Paystack returns 283 Nigerian banks, many
 * with near-identical names (dozens of microfinance banks alone), so
 * scrolling to find one is slow and error-prone. Filtering is client-side
 * because the whole list is already loaded and cached for an hour.
 */
export function BankPickerSheet({
  open,
  onClose,
  banks,
  selectedCode,
  onSelect,
}: {
  open: boolean;
  onClose: () => void;
  banks: PaystackBank[];
  selectedCode: string | null;
  onSelect: (bank: PaystackBank) => void;
}) {
  const [query, setQuery] = useState("");

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return banks;
    return banks.filter((b) => b.name.toLowerCase().includes(q));
  }, [banks, query]);

  return (
    <SheetModal
      visible={open}
      onClose={onClose}
      keyboardAvoiding
      padded={false}
      sheetStyle={{ maxHeight: "85%" }}
    >
      <View style={styles.header}>
        <Text style={styles.title}>Select bank</Text>
        <Pressable onPress={onClose} hitSlop={8}>
          <Feather name="x" size={22} color={Colors.placeholder} />
        </Pressable>
      </View>

      <View style={styles.searchWrap}>
        <Feather name="search" size={16} color={Colors.placeholder} />
        <TextInput
          style={styles.search}
          placeholder="Search banks"
          placeholderTextColor={Colors.placeholder}
          value={query}
          onChangeText={setQuery}
          autoCorrect={false}
        />
      </View>

      <FlatList
        data={filtered}
        keyExtractor={(b) => `${b.code}-${b.name}`}
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={styles.listContent}
        ListEmptyComponent={
          <Text style={styles.empty}>No banks match that search.</Text>
        }
        renderItem={({ item }) => {
          const selected = item.code === selectedCode;
          return (
            <Pressable
              style={styles.row}
              onPress={() => {
                onSelect(item);
                setQuery("");
                onClose();
              }}
            >
              <Text style={styles.rowText} numberOfLines={1}>
                {item.name}
              </Text>
              {selected && (
                <Feather name="check" size={18} color={Colors.primary} />
              )}
            </Pressable>
          );
        }}
      />
    </SheetModal>
  );
}

const styles = StyleSheet.create({
  header: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 20,
    paddingTop: 4,
    paddingBottom: 12,
  },
  title: { fontSize: 17, fontWeight: "600", color: Colors.foreground },
  searchWrap: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    marginHorizontal: 20,
    paddingHorizontal: 12,
    height: 44,
    borderRadius: 10,
    backgroundColor: Colors.muted,
  },
  search: { flex: 1, fontSize: 15, color: Colors.foreground },
  listContent: { paddingHorizontal: 20, paddingVertical: 8 },
  row: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 12,
    paddingVertical: 14,
    borderBottomWidth: 1,
    borderBottomColor: Colors.border,
  },
  rowText: { flex: 1, fontSize: 15, color: Colors.foreground },
  empty: {
    paddingVertical: 24,
    textAlign: "center",
    fontSize: 14,
    color: Colors.foregroundMuted,
  },
});
