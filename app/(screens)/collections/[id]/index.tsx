import { View, StyleSheet } from "react-native";
import { useLocalSearchParams } from "expo-router";
import { CollectionDetailScreen } from "@/features/collections/ui/collection-detail-screen";
import { Colors } from "@/shared/constants/colors";

export default function CollectionDetailPage() {
  const { id } = useLocalSearchParams<{ id: string }>();
  return (
    <View style={styles.container}>
      <CollectionDetailScreen collectionId={id} />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: Colors.card },
});
