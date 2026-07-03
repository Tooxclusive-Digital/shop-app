import { View, StyleSheet } from "react-native";
import { InvoicesScreen } from "@/features/billing/invoices/ui/invoices-screen";
import { PlanScreenGate } from "@/features/subscriptions/ui/plan-gate";
import { Colors } from "@/shared/constants/colors";

export default function InvoicesPage() {
  return (
    <PlanScreenGate feature="invoicing" featureName="Invoices">
      <View style={styles.container}>
        <InvoicesScreen />
      </View>
    </PlanScreenGate>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: Colors.background },
});
