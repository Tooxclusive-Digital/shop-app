import { View, StyleSheet } from "react-native";
import { ReviewsScreen } from "@/features/reviews/ui/reviews-screen";
import { Colors } from "@/shared/constants/colors";

export default function ReviewsPage() {
  return (
    <View style={styles.container}>
      <ReviewsScreen />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: Colors.card },
});
