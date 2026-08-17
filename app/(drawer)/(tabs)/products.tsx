import { View, StyleSheet } from "react-native";
import { ProductsScreen } from "@/features/products/ui/products-screen";
import { Colors } from "@/shared/constants/colors";
import { PermissionScreenGate } from "@/shared/ui/permission-screen-gate";

// The shared tab Header (hamburger/search/bell) is Home-only — every other
// tab screen already renders its own header row, so adding it here just
// duplicated it on iPad (two stacked headers).
export default function ProductsTab() {
  return (
    <View style={styles.container}>
      <PermissionScreenGate anyOf={["products.catalog.read"]} name="Products">
        <ProductsScreen />
      </PermissionScreenGate>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: Colors.background },
});
