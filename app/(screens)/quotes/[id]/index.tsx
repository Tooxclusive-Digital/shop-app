import { View, StyleSheet } from "react-native";
import { useLocalSearchParams } from "expo-router";
import { QuoteDetailScreen } from "@/features/quotes/ui/quote-detail-screen";
import { Colors } from "@/shared/constants/colors";

export default function QuoteDetailPage() {
  const { id } = useLocalSearchParams<{ id: string }>();
  return (
    <View style={styles.container}>
      <QuoteDetailScreen quoteId={id} />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: Colors.background },
});
