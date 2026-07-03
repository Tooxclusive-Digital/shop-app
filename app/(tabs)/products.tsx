import { View, StyleSheet } from "react-native";
import { ProductsScreen } from "@/features/products/ui/products-screen";
import { Colors } from "@/shared/constants/colors";

export default function ProductsTab() {
  return (
    <View style={styles.container}>
      <ProductsScreen />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: Colors.background },
});
