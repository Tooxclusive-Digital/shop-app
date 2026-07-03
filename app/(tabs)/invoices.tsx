import { View, StyleSheet } from "react-native";
import { InvoicesScreen } from "@/features/billing/invoices/ui/invoices-screen";
import { Colors } from "@/shared/constants/colors";

export default function InvoicesTab() {
  return (
    <View style={styles.container}>
      <InvoicesScreen />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: Colors.background },
});
