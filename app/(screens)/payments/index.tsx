import { View, StyleSheet } from "react-native";
import { PaymentsScreen } from "@/features/billing/payments/ui/payments-screen";
import { Colors } from "@/shared/constants/colors";

export default function PaymentsPage() {
  return (
    <View style={styles.container}>
      <PaymentsScreen />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: Colors.card },
});
