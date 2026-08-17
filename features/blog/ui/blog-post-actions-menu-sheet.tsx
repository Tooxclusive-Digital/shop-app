import { View, Text, Pressable, StyleSheet } from "react-native";
import { Feather } from "@expo/vector-icons";
import { Colors } from "@/shared/constants/colors";
import { SheetModal } from "@/shared/ui/sheet-modal";

type MenuItem = {
  label: string;
  icon: keyof typeof Feather.glyphMap;
  destructive?: boolean;
  onPress: () => void;
};

type Props = {
  open: boolean;
  onClose: () => void;
  title: string;
  items: MenuItem[];
};

export function BlogPostActionsMenuSheet({ open, onClose, title, items }: Props) {
  return (
    <SheetModal visible={open} onClose={onClose}>
      <Text style={styles.title}>{title}</Text>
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
            <View
              style={[
                styles.iconWrap,
                item.destructive && styles.iconWrapDestructive,
              ]}
            >
              <Feather
                name={item.icon}
                size={16}
                color={item.destructive ? Colors.error : Colors.primary}
              />
            </View>
            <Text
              style={[styles.rowLabel, item.destructive && styles.rowLabelDestructive]}
            >
              {item.label}
            </Text>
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
  iconWrapDestructive: { backgroundColor: Colors.errorLight ?? "#fff1f1" },
  rowLabel: { flex: 1, fontSize: 14, fontWeight: "600", color: Colors.foreground },
  rowLabelDestructive: { color: Colors.error },
});
