import { View, StyleSheet } from "react-native";
import { useLocalSearchParams } from "expo-router";
import { InvoiceDetailScreen } from "@/features/billing/invoices/ui/invoice-detail-screen";
import { Colors } from "@/shared/constants/colors";

export default function InvoiceDetailPage() {
  const { id } = useLocalSearchParams<{ id: string }>();
  return (
    <View style={styles.container}>
      <InvoiceDetailScreen invoiceId={id} />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: Colors.background },
});
