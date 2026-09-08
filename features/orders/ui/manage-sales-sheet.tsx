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
  { label: "Quotes", icon: "book-open", route: "/(screens)/quotes" },
  { label: "Invoices", icon: "file-text", route: "/(screens)/invoices" },
  { label: "Payments Received", icon: "credit-card", route: "/(screens)/payments" },
  // Sits with the money screens rather than under Inventory: it is what
  // sales are measured against, and the P&L reads both.
  { label: "Expenses", icon: "trending-down", route: "/(screens)/expenses" },
  { label: "Abandoned Carts", icon: "shopping-cart", route: "/(screens)/abandoned-carts" },
  { label: "Settings", icon: "settings", route: "/(screens)/sales-settings" },
];

// Entry point to sales-adjacent screens — mirrors ManageBookingSheet /
// ManageProductsSheet. Quotes/Invoices/Payments/Abandoned Carts used to
// live scattered inside "More → Finance"; pulled into a hub scoped to the
// Orders tab instead, one tap away via the gear icon.
export function ManageSalesSheet({ open, onClose }: Props) {
  return (
    <SheetModal visible={open} onClose={onClose}>
      <Text style={styles.title}>Manage sales</Text>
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
