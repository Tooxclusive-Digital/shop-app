import { Pressable, StyleSheet } from "react-native";
import { Feather } from "@expo/vector-icons";
import { Colors } from "@/shared/constants/colors";
import { WashHeader } from "@/shared/ui/wash-header";
import { NewButton } from "@/shared/ui/new-button";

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
      <NewButton
        onPress={onAction}
        accessibilityLabel={`New ${title.toLowerCase()}`}
      />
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
  iconBtn: {
    width: 44,
    height: 44,
    alignItems: "center",
    justifyContent: "center",
  },
  pressed: { opacity: 0.8 },
});
