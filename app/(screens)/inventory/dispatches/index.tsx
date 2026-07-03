import { View, StyleSheet } from "react-native";
import { DispatchesScreen } from "@/features/inventory/dispatches/ui/dispatches-screen";
import { PlanScreenGate } from "@/features/subscriptions/ui/plan-gate";
import { Colors } from "@/shared/constants/colors";

export default function DispatchesPage() {
  return (
    <PlanScreenGate feature="dispatch" featureName="Dispatches">
      <View style={styles.container}>
        <DispatchesScreen />
      </View>
    </PlanScreenGate>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: Colors.card },
});
