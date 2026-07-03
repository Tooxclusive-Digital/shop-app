import { View, StyleSheet } from "react-native";
import { Header } from "@/shared/ui/header";
import { OrdersScreen } from "@/features/orders/ui/orders-screen";
import { Colors } from "@/shared/constants/colors";

export default function OrdersTab() {
  return (
    <View style={styles.container}>
      <OrdersScreen />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: Colors.background },
});
