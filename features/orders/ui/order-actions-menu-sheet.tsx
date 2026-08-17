import { View, Text, Pressable, StyleSheet } from "react-native";
import { Feather } from "@expo/vector-icons";
import { Colors } from "@/shared/constants/colors";
import { SheetModal } from "@/shared/ui/sheet-modal";

type MenuItem = {
  label: string;
  icon: keyof typeof Feather.glyphMap;
  onPress: () => void;
};

type Props = {
  open: boolean;
  onClose: () => void;
  orderNumber: string;
  items: MenuItem[];
};

export function OrderActionsMenuSheet({
  open,
  onClose,
  orderNumber,
  items,
}: Props) {
  return (
    <SheetModal visible={open} onClose={onClose}>
      <Text style={styles.title}>{`#${orderNumber}`}</Text>
      <View style={styles.list}>
        {items.map((item) => (
          <Pressable
            key={item.label}
            style={({ pressed }) => [styles.row, pressed && styles.rowPressed]}
            onPress={() => {
              onClose();
              item.onPress();
            }}
          >
            <View style={styles.iconWrap}>
              <Feather name={item.icon} size={16} color={Colors.primary} />
            </View>
            <Text style={styles.rowLabel}>{item.label}</Text>
            <Feather name="chevron-right" size={16} color={Colors.placeholder} />
          </Pressable>
        ))}
      </View>
    </SheetModal>
  );
}

const styles = StyleSheet.create({
  title: { fontSize: 17, fontWeight: "600", color: Colors.foreground },
  list: { marginTop: 12, gap: 4 },
  row: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    paddingVertical: 12,
    paddingHorizontal: 4,
    borderRadius: 10,
  },
  rowPressed: { backgroundColor: Colors.muted },
  iconWrap: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: Colors.primaryLight,
    alignItems: "center",
    justifyContent: "center",
  },
  rowLabel: { flex: 1, fontSize: 14, fontWeight: "600", color: Colors.foreground },
});
