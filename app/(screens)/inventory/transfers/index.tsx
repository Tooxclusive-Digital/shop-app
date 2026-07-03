import { View, StyleSheet } from "react-native";
import { TransfersScreen } from "@/features/inventory/transfers/ui/transfers-screen";
import { PlanScreenGate } from "@/features/subscriptions/ui/plan-gate";
import { Colors } from "@/shared/constants/colors";

export default function TransfersPage() {
  return (
    <PlanScreenGate feature="multiLocation" featureName="Inventory Transfers">
      <View style={styles.container}>
        <TransfersScreen />
      </View>
    </PlanScreenGate>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: Colors.card },
});
