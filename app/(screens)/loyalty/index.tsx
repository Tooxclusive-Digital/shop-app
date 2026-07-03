import { View, StyleSheet } from "react-native";
import { LoyaltyScreen } from "@/features/loyalty/ui/loyalty-screen";
import { PlanScreenGate } from "@/features/subscriptions/ui/plan-gate";
import { Colors } from "@/shared/constants/colors";

export default function LoyaltyPage() {
  return (
    <PlanScreenGate feature="loyaltyProgram" featureName="Loyalty Program">
      <View style={styles.container}>
        <LoyaltyScreen />
      </View>
    </PlanScreenGate>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: Colors.background },
});
