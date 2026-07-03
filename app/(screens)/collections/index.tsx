import { View, StyleSheet } from "react-native";
import { CollectionsScreen } from "@/features/collections/ui/collections-screen";
import { Colors } from "@/shared/constants/colors";

export default function CollectionsPage() {
  return (
    <View style={styles.container}>
      <CollectionsScreen />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: Colors.card },
});
