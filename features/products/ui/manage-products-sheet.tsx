import { View, Text, Pressable, StyleSheet } from "react-native";
import { router } from "expo-router";
import { Feather } from "@expo/vector-icons";
import { Colors } from "@/shared/constants/colors";
import { SheetModal } from "@/shared/ui/sheet-modal";

type Props = {
  open: boolean;
  onClose: () => void;
};

const ITEMS: { label: string; icon: keyof typeof Feather.glyphMap; route: string }[] = [
  { label: "Collections", icon: "folder", route: "/(screens)/collections" },
  { label: "Colours", icon: "droplet", route: "/(screens)/products/colours" },
  { label: "Bundles", icon: "box", route: "/(screens)/products/bundles" },
  { label: "Barcodes", icon: "grid", route: "/(screens)/products/barcodes" },
  { label: "Reviews", icon: "star", route: "/(screens)/reviews" },
];

// Entry point to product-adjacent management screens — mirrors booking's
// ManageBookingSheet gear menu. Products already gets its own tab (unlike
// booking, which reuses this pattern because it has no tab of its own), so
// this exists purely to pull Collections/Bundles/Barcodes/Reviews out of
// the generic "More" list into a one-tap hub scoped to Products, rather
// than to save a tab slot. Inventory (stock/transfers/dispatches) stays in
// More — it's a separate operational workflow, not a catalog sub-task, and
// folding it in here made the sheet too long.
export function ManageProductsSheet({ open, onClose }: Props) {
  return (
    <SheetModal visible={open} onClose={onClose}>
      <Text style={styles.title}>Manage catalog</Text>
      <View style={styles.list}>
        {ITEMS.map((item) => (
          <Pressable
            key={item.route}
            style={({ pressed }) => [styles.row, pressed && styles.rowPressed]}
            onPress={() => {
              onClose();
              router.push(item.route as any);
            }}
          >
            <View style={styles.iconWrap}>
              <Feather name={item.icon} size={16} color={Colors.primary} />
            </View>
            <Text style={styles.rowLabel}>{item.label}</Text>
            <Feather
              name="chevron-right"
              size={16}
              color={Colors.placeholder}
            />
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
