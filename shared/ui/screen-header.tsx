import { View, Text, TextInput, Pressable, StyleSheet } from "react-native";
import { router } from "expo-router";
import { Ionicons } from "@expo/vector-icons";
import { Colors } from "@/shared/constants/colors";

type Props = {
  title: string;
  // Search
  search?: string;
  onSearchChange?: (v: string) => void;
  searchPlaceholder?: string;
  // Action button
  onAction?: () => void;
  actionIcon?: string;
  // Optional right element
  right?: React.ReactNode;
};

export function ScreenHeader({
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
      <View style={styles.titleRow}>
        {/* Back button */}
        <Pressable
          onPress={() => router.back()}
          hitSlop={8}
          style={styles.backBtn}
        >
          <Ionicons name="arrow-back" size={22} color={Colors.foreground} />
        </Pressable>

        <Text style={styles.title} numberOfLines={1}>
          {title}
        </Text>

        {right ??
          (onAction ? (
            <Pressable style={styles.actionBtn} onPress={onAction} hitSlop={8}>
              <Ionicons name={actionIcon as any} size={20} color="#fff" />
            </Pressable>
          ) : (
            <View style={styles.placeholder} />
          ))}
      </View>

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
    paddingHorizontal: 16,
    paddingVertical: 10,
    gap: 10,
  },
  backBtn: {
    padding: 4,
  },
  title: {
    flex: 1,
    fontSize: 18,
    fontWeight: "700",
    color: Colors.foreground,
  },
  placeholder: {
    width: 36,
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
