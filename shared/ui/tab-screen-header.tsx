import { View, Text, TextInput, Pressable, StyleSheet } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { Colors } from "@/shared/constants/colors";

type Props = {
  title: string;
  // Search
  search?: string;
  onSearchChange?: (v: string) => void;
  searchPlaceholder?: string;
  // Action button (the + button)
  onAction?: () => void;
  actionIcon?: string;
  // Optional right element instead of action button
  right?: React.ReactNode;
};

export function TabScreenHeader({
  title,
  search,
  onSearchChange,
  searchPlaceholder = "Search...",
  onAction,
  actionIcon = "add",
  right,
}: Props) {
  const hasSearch = onSearchChange !== undefined;

  return (
    <View style={styles.wrapper}>
      {/* Title row */}
      <View style={styles.titleRow}>
        <Text style={styles.title}>{title}</Text>
        {right ??
          (onAction && (
            <Pressable style={styles.actionBtn} onPress={onAction} hitSlop={8}>
              <Ionicons name={actionIcon as any} size={20} color="#fff" />
            </Pressable>
          ))}
      </View>

      {/* Search row */}
      {hasSearch && (
        <View style={styles.searchRow}>
          <View style={styles.searchBox}>
            <Ionicons
              name="search-outline"
              size={16}
              color={Colors.placeholder}
            />
            <TextInput
              style={styles.searchInput}
              placeholder={searchPlaceholder}
              placeholderTextColor={Colors.placeholder}
              value={search}
              onChangeText={onSearchChange}
              autoCapitalize="none"
              autoCorrect={false}
            />
            {search && search.length > 0 && (
              <Pressable onPress={() => onSearchChange("")} hitSlop={8}>
                <Ionicons
                  name="close-circle"
                  size={16}
                  color={Colors.placeholder}
                />
              </Pressable>
            )}
          </View>
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  wrapper: {
    backgroundColor: Colors.card,
    borderBottomWidth: 1,
    borderBottomColor: Colors.border,
    paddingTop: 4,
    paddingBottom: 10,
  },
  titleRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 16,
    paddingVertical: 10,
  },
  title: {
    fontSize: 22,
    fontWeight: "700",
    color: Colors.foreground,
  },
  actionBtn: {
    width: 36,
    height: 36,
    borderRadius: 10,
    backgroundColor: Colors.primary,
    alignItems: "center",
    justifyContent: "center",
  },
  searchRow: {
    paddingHorizontal: 16,
    paddingTop: 2,
  },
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
  searchInput: {
    flex: 1,
    fontSize: 14,
    color: Colors.foreground,
  },
});
