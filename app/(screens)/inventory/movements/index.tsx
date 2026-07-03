import { View, StyleSheet } from "react-native";
import { StockMovementsScreen } from "@/features/inventory/movements/ui/stock-movements-screen";
import { Colors } from "@/shared/constants/colors";

export default function StockMovementsPage() {
  return (
    <View style={styles.container}>
      <StockMovementsScreen />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: Colors.card },
});
