import { useState } from "react";
import { View, Text, Pressable, TextInput, StyleSheet } from "react-native";
import { Feather } from "@expo/vector-icons";
import { router, useNavigation } from "expo-router";
import { Colors } from "@/shared/constants/colors";

type Props = {
  title: string;
  /** Search state is owned by the screen so it can drive queries/debounce. */
  search: string;
  onSearchChange: (value: string) => void;
  searchPlaceholder?: string;
  /** Rendered as a primary + button when provided. */
  onAdd?: () => void;
  /** Extra icon buttons (filter, scan…) shown beside search. */
  actions?: React.ReactNode;
};

/**
 * Title row that collapses into a search field, so a list screen never
 * carries a title band and a separate search band at the same time.
 *
 * Roughly 60px of vertical space back per screen — meaningful on a phone
 * where the header was eating a third of the viewport before the first row.
 */
export function ListScreenHeader({
  title,
  search,
  onSearchChange,
  searchPlaceholder = "Search…",
  onAdd,
  actions,
}: Props) {
  const [open, setOpen] = useState(false);
  // Not `useNavigation("/(drawer)")` — this header is also used by screens
  // pushed under `/(screens)`, a sibling stack with no `(drawer)` ancestor,
  // where that target-route form throws. Plain `useNavigation()` finds the
  // nearest navigator instead, and we fall back to `router.back()` when
  // it isn't a drawer.
  const navigation = useNavigation();
  // A tab (inside the drawer navigator) has nothing to go back to and no
  // menu any more: the More tab replaced the drawer. Pushed screens keep
  // their back arrow.
  const isTab = typeof (navigation as any).openDrawer === "function";

  if (open) {
    return (
      <View style={styles.header}>
        <View style={styles.searchBox}>
          <Feather name="search" size={16} color={Colors.placeholder} />
          <TextInput
            style={styles.searchInput}
            placeholder={searchPlaceholder}
            placeholderTextColor={Colors.placeholder}
            value={search}
            onChangeText={onSearchChange}
            autoCapitalize="none"
            autoCorrect={false}
            autoFocus
          />
          <Pressable
            onPress={() => {
              onSearchChange("");
              setOpen(false);
            }}
            hitSlop={8}
          >
            <Feather name="x" size={18} color={Colors.placeholder} />
          </Pressable>
        </View>
      </View>
    );
  }

  return (
    <View style={styles.header}>
      <View style={styles.titleGroup}>
        {!isTab && (
          <Pressable
            style={styles.iconBtn}
            hitSlop={8}
            onPress={() => router.canGoBack() && router.back()}
            accessibilityLabel="Back"
          >
            <Feather name="arrow-left" size={22} color={Colors.foreground} />
          </Pressable>
        )}
        <Text style={styles.headerTitle}>{title}</Text>
      </View>
      <View style={styles.actions}>
        <Pressable
          style={styles.iconBtn}
          onPress={() => setOpen(true)}
          hitSlop={8}
        >
          <Feather name="search" size={20} color={Colors.foreground} />
        </Pressable>
        {actions}
        {onAdd && (
          <Pressable style={styles.addBtn} onPress={onAdd}>
            <Feather name="plus" size={20} color="#fff" />
          </Pressable>
        )}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  header: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 16,
    paddingTop: 8,
    paddingBottom: 4,
    gap: 10,
  },
  titleGroup: { flexDirection: "row", alignItems: "center", gap: 4 },
  headerTitle: { fontSize: 22, fontWeight: "600", color: Colors.foreground },
  actions: { flexDirection: "row", alignItems: "center", gap: 10 },
  iconBtn: {
    width: 40,
    height: 40,
    alignItems: "center",
    justifyContent: "center",
  },
  addBtn: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: Colors.primary,
    alignItems: "center",
    justifyContent: "center",
  },
  searchBox: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: Colors.card,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: Colors.border,
    paddingHorizontal: 12,
    height: 40,
    gap: 8,
  },
  searchInput: { flex: 1, fontSize: 14, color: Colors.foreground },
});
