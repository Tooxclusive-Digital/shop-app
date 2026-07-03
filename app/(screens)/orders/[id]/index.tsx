import { View, StyleSheet } from "react-native";
import { useLocalSearchParams } from "expo-router";
import { OrderDetailScreen } from "@/features/orders/ui/order-detail-screen";

export default function OrderDetailPage() {
  const { id } = useLocalSearchParams<{ id: string }>();
  return (
    <View style={styles.container}>
      <OrderDetailScreen orderId={id} />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: "#f9f9fb" },
});
