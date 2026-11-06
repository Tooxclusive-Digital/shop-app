import { View, Text, Pressable, StyleSheet } from "react-native";
import { Feather } from "@expo/vector-icons";
import { Colors } from "@/shared/constants/colors";
import { SheetModal } from "@/shared/ui/sheet-modal";

export type OrderMenuItem = {
  label: string;
  icon: keyof typeof Feather.glyphMap;
  onPress: () => void;
  destructive?: boolean;
  /** Shown but not tappable; the page's note says why. */
  disabled?: boolean;
};

type Props = {
  open: boolean;
  onClose: () => void;
  orderNumber: string;
  items: OrderMenuItem[];
};

/**
 * The order's ⋯ menu: everything that isn't the page's main action, with
 * the destructive ones (cancel, refund, delete) last and in red.
 */
export function OrderActionsMenuSheet({
  open,
  onClose,
  orderNumber,
  items,
}: Props) {
  const ordered = [
    ...items.filter((i) => !i.destructive),
    ...items.filter((i) => i.destructive),
  ];
  return (
    <SheetModal visible={open} onClose={onClose}>
      <Text style={styles.title}>{`#${orderNumber}`}</Text>
      <View style={styles.list}>
        {ordered.map((item, i) => {
          const color = item.disabled
            ? Colors.placeholder
            : item.destructive
              ? Colors.error
              : Colors.foreground;
          const firstDestructive =
            item.destructive && (i === 0 || !ordered[i - 1].destructive);
          return (
            <Pressable
              key={item.label}
              disabled={item.disabled}
              accessibilityRole="button"
              accessibilityState={{ disabled: !!item.disabled }}
              style={({ pressed }) => [
                styles.row,
                firstDestructive && i > 0 && styles.groupBreak,
                pressed && styles.pressed,
              ]}
              onPress={() => {
                onClose();
                item.onPress();
              }}
            >
              <Feather
                name={item.icon}
                size={20}
                color={item.destructive && !item.disabled ? Colors.error : Colors.foregroundMuted}
              />
              <Text style={[styles.rowLabel, { color }]}>{item.label}</Text>
            </Pressable>
          );
        })}
      </View>
    </SheetModal>
  );
}

const styles = StyleSheet.create({
  title: { fontSize: 17, fontWeight: "600", color: Colors.foreground },
  list: { marginTop: 8 },
  row: {
    flexDirection: "row",
    alignItems: "center",
    gap: 14,
    minHeight: 50,
  },
  groupBreak: {
    marginTop: 6,
    paddingTop: 6,
    borderTopWidth: 1,
    borderTopColor: Colors.borderLight,
  },
  pressed: { opacity: 0.6 },
  rowLabel: { flex: 1, fontSize: 15, fontWeight: "500" },
});
