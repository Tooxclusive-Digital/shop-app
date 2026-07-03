import { View, StyleSheet } from "react-native";
import { AbandonedCartsScreen } from "@/features/abandoned-carts/ui/abandoned-carts-screen";
import { PlanScreenGate } from "@/features/subscriptions/ui/plan-gate";
import { Colors } from "@/shared/constants/colors";

export default function AbandonedCartsPage() {
  return (
    <PlanScreenGate feature="abandonedCarts" featureName="Abandoned Carts">
      <View style={styles.container}>
        <AbandonedCartsScreen />
      </View>
    </PlanScreenGate>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: Colors.background },
});
