import { View, StyleSheet } from "react-native";
import { useLocalSearchParams } from "expo-router";
import { SafeAreaView } from "react-native-safe-area-context";
import { TransferDetailScreen } from "@/features/inventory/transfers/ui/transfer-detail-screen";
import { useListTransfers } from "@/features/inventory/transfers/hooks/use-transfers";
import { ScreenHeader } from "@/shared/ui/screen-header";
import {
  SkeletonBox,
  SkeletonDetailCard,
  SkeletonList,
  SkeletonListRow,
} from "@/shared/ui/skeleton";
import { Colors } from "@/shared/constants/colors";

export default function TransferDetailPage() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { data: transfers = [], isLoading } = useListTransfers();
  const transfer = transfers.find((t) => t.id === id);

  if (isLoading) {
    return (
      <SafeAreaView style={styles.safe} edges={["top"]}>
        <ScreenHeader title="Transfer" />
        <View style={styles.content}>
          {/* Route card */}
          <View style={styles.card}>
            <View style={styles.routeRow}>
              <View style={{ flex: 1, gap: 6 }}>
                <SkeletonBox height={10} width={36} />
                <SkeletonBox height={16} width="70%" />
              </View>
              <SkeletonBox
                width={20}
                height={20}
                borderRadius={10}
                style={{ marginHorizontal: 12 }}
              />
              <View style={{ flex: 1, alignItems: "flex-end", gap: 6 }}>
                <SkeletonBox height={10} width={24} />
                <SkeletonBox height={16} width="70%" />
              </View>
            </View>
            <View style={styles.statusRow}>
              <SkeletonBox height={26} width={80} borderRadius={8} />
            </View>
          </View>

          {/* Details card */}
          <SkeletonDetailCard rows={4} />

          {/* Items card */}
          <View style={styles.card}>
            <SkeletonBox height={15} width="30%" style={{ marginBottom: 12 }} />
            <SkeletonList
              count={3}
              bare
              RowComponent={() => <SkeletonListRow lines={2} />}
            />
          </View>
        </View>
      </SafeAreaView>
    );
  }

  if (!transfer) return null;

  return (
    <View style={{ flex: 1, backgroundColor: Colors.background }}>
      <TransferDetailScreen transfer={transfer} />
    </View>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: Colors.background },
  content: { padding: 16, gap: 12 },
  card: {
    backgroundColor: Colors.card,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: Colors.border,
    padding: 16,
  },
  routeRow: {
    flexDirection: "row",
    alignItems: "center",
    marginBottom: 12,
  },
  statusRow: {
    borderTopWidth: 1,
    borderTopColor: Colors.borderFaint,
    paddingTop: 12,
  },
});
