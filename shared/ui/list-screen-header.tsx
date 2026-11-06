import { View, Text, Pressable, StyleSheet } from "react-native";
import { Feather } from "@expo/vector-icons";
import { useNavigation } from "expo-router";
import { Colors } from "@/shared/constants/colors";
import { BackBar } from "@/shared/ui/back-bar";
import { SearchField } from "@/shared/ui/search-field";

type Props = {
  title: string;
  /** Search state is owned by the screen so it can drive queries/debounce.
   * Leave both out for a list with no search. */
  search?: string;
  onSearchChange?: (value: string) => void;
  searchPlaceholder?: string;
  /** Rendered as a blue "New" button when provided. */
  onAdd?: () => void;
  /** What "New" makes, for screen readers ("New customer"). */
  addLabel?: string;
  /** Extra icon buttons (settings, filter, scan…) beside New. */
  actions?: React.ReactNode;
};

/**
 * A list screen's header (redesign, 2026-11-06): a large title with New
 * on the right, and the search box always showing under it. A screen
 * pushed on top of another gets a back bar above the title; a tab has
 * nothing to go back to.
 */
export function ListScreenHeader({
  title,
  search,
  onSearchChange,
  searchPlaceholder = "Search",
  onAdd,
  addLabel,
  actions,
}: Props) {
  // Not `useNavigation("/(drawer)")`: this header is also used by screens
  // pushed under `/(screens)`, a sibling stack with no `(drawer)` ancestor,
  // where that target-route form throws. Tabs sit inside the drawer
  // navigator, which is how they're told apart.
  const navigation = useNavigation();
  const isTab = typeof (navigation as any).openDrawer === "function";

  return (
    <View style={!isTab && styles.pushed}>
      {!isTab && <BackBar />}
      <View style={[styles.titleRow, isTab && styles.titleRowTab]}>
        <Text style={styles.title} accessibilityRole="header" numberOfLines={1}>
          {title}
        </Text>
        <View style={styles.actions}>
          {actions}
          {onAdd && (
            <Pressable
              style={({ pressed }) => [styles.newBtn, pressed && styles.pressed]}
              onPress={onAdd}
              accessibilityRole="button"
              accessibilityLabel={addLabel ?? `New ${title.toLowerCase()}`}
            >
              <Feather name="plus" size={16} color="#fff" />
              <Text style={styles.newBtnText}>New</Text>
            </Pressable>
          )}
        </View>
      </View>
      {onSearchChange ? (
        <SearchField
          value={search ?? ""}
          onChangeText={onSearchChange}
          placeholder={searchPlaceholder}
          style={styles.search}
        />
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  pushed: {},
  titleRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 10,
    paddingHorizontal: 16,
    minHeight: 44,
  },
  titleRowTab: { paddingTop: 12 },
  title: {
    flexShrink: 1,
    fontSize: 28,
    fontWeight: "600",
    letterSpacing: -0.4,
    color: Colors.foreground,
  },
  actions: { flexDirection: "row", alignItems: "center", gap: 8 },
  newBtn: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    height: 36,
    paddingHorizontal: 14,
    borderRadius: 18,
    backgroundColor: Colors.primary,
  },
  newBtnText: { fontSize: 14, fontWeight: "600", color: "#fff" },
  pressed: { opacity: 0.8 },
  search: { marginHorizontal: 16, marginTop: 12, marginBottom: 4 },
});
