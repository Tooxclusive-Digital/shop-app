import { View, StyleSheet } from "react-native";
import { QuotesScreen } from "@/features/quotes/ui/quotes-screen";
import { Colors } from "@/shared/constants/colors";

export default function QuotesPage() {
  return (
    <View style={styles.container}>
      <QuotesScreen />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: Colors.card },
});
