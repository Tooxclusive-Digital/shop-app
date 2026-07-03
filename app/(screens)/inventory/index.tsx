import { View, StyleSheet } from "react-native";
import { InventoryOverviewScreen } from "@/features/inventory/core/ui/inventory-overview-screen";
import { Colors } from "@/shared/constants/colors";

export default function InventoryPage() {
  return (
    <View style={styles.container}>
      <InventoryOverviewScreen />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: Colors.card },
});
