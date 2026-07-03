import { View, StyleSheet } from "react-native";
import { QuotesScreen } from "@/features/quotes/ui/quotes-screen";
import { PlanScreenGate } from "@/features/subscriptions/ui/plan-gate";
import { Colors } from "@/shared/constants/colors";

export default function QuotesPage() {
  return (
    <PlanScreenGate feature="quotes" featureName="Quotes">
      <View style={styles.container}>
        <QuotesScreen />
      </View>
    </PlanScreenGate>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: Colors.card },
});
