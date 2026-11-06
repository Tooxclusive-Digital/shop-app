import { Text, Pressable, StyleSheet } from "react-native";
import { Feather } from "@expo/vector-icons";
import { Colors } from "@/shared/constants/colors";
import { WashHeader } from "@/shared/ui/wash-header";

type Props = {
  title: string;
  search?: string;
  onSearchChange?: (v: string) => void;
  searchPlaceholder?: string;
  onAction?: () => void;
  actionIcon?: string;
  right?: React.ReactNode;
};

/**
 * Older name for a pushed screen's header; now the same layout as
 * WashHeader (redesign, 2026-11-06). A plus action reads "New"; any
 * other icon stays an icon.
 */
export function ScreenHeader({
  title,
  search,
  onSearchChange,
  searchPlaceholder = "Search",
  onAction,
  actionIcon = "plus",
  right,
}: Props) {
  const action = onAction ? (
    actionIcon === "plus" ? (
      <Pressable
        style={({ pressed }) => [styles.newBtn, pressed && styles.pressed]}
        onPress={onAction}
        accessibilityRole="button"
        accessibilityLabel={`New ${title.toLowerCase()}`}
      >
        <Feather name="plus" size={16} color="#fff" />
        <Text style={styles.newBtnText}>New</Text>
      </Pressable>
    ) : (
      <Pressable
        style={({ pressed }) => [styles.iconBtn, pressed && styles.pressed]}
        onPress={onAction}
        hitSlop={8}
      >
        <Feather name={actionIcon as any} size={20} color={Colors.foreground} />
      </Pressable>
    )
  ) : null;

  return (
    <WashHeader
      title={title}
      right={right ?? action}
      search={
        onSearchChange
          ? {
              value: search ?? "",
              onChange: onSearchChange,
              placeholder: searchPlaceholder,
            }
          : undefined
      }
    />
  );
}

const styles = StyleSheet.create({
  newBtn: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    height: 36,
    paddingHorizontal: 14,
    marginRight: 8,
    borderRadius: 18,
    backgroundColor: Colors.primary,
  },
  newBtnText: { fontSize: 14, fontWeight: "600", color: "#fff" },
  iconBtn: {
    width: 44,
    height: 44,
    alignItems: "center",
    justifyContent: "center",
  },
  pressed: { opacity: 0.8 },
});
