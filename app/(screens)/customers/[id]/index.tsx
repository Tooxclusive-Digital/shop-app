import { View, StyleSheet } from "react-native";
import { useLocalSearchParams } from "expo-router";
import { CustomerDetailScreen } from "@/features/customers/ui/customer-detail-screen";
import { Colors } from "@/shared/constants/colors";

export default function CustomerDetailPage() {
  const { id } = useLocalSearchParams<{ id: string }>();
  return (
    <View style={styles.container}>
      <CustomerDetailScreen customerId={id} />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: Colors.background },
});
