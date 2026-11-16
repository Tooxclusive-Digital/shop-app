import { View, StyleSheet, Text } from "react-native";
import { useLocalSearchParams } from "expo-router";
import { SafeAreaView } from "react-native-safe-area-context";

import { EditTransferItemsScreen } from "@/features/inventory/transfers/ui/edit-transfer-items-screen";
import {
  useListTransfers,
  useTransferAbilities,
} from "@/features/inventory/transfers/hooks/use-transfers";
import { transferStatusLabel } from "@/features/inventory/transfers/lib/transfer-steps";
import { ScreenHeader } from "@/shared/ui/screen-header";
import { SkeletonBox, SkeletonList, SkeletonListRow } from "@/shared/ui/skeleton";
import { Colors } from "@/shared/constants/colors";

export default function EditTransferItemsPage() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { data: transfers = [], isLoading } = useListTransfers();
  const transfer = transfers.find((t) => t.id === id);
  const can = useTransferAbilities(transfer);

  if (isLoading) {
    return (
      <SafeAreaView style={styles.safe} edges={["top"]}>
        <ScreenHeader title="Edit items" />
        <View style={styles.content}>
          <SkeletonBox height={64} borderRadius={12} />
          <SkeletonList
            count={3}
            bare
            RowComponent={() => <SkeletonListRow lines={2} />}
          />
        </View>
      </SafeAreaView>
    );
  }

  // A stale link, or one cancelled in another session.
  if (!transfer) {
    return (
      <SafeAreaView style={styles.safe} edges={["top"]}>
        <ScreenHeader title="Edit items" />
        <View style={styles.missing}>
          <Text style={styles.missingText}>This transfer no longer exists.</Text>
        </View>
      </SafeAreaView>
    );
  }

  // A request or draft only, by someone at the origin (or the request's
  // own Sales Lead): once stock has moved, the item list describes
  // something that already happened.
  if (!can.edit) {
    return (
      <SafeAreaView style={styles.safe} edges={["top"]}>
        <ScreenHeader title="Edit items" />
        <View style={styles.missing}>
          <Text style={styles.missingText}>
            {transfer.status === "requested" || transfer.status === "pending"
              ? "Only someone at the origin can change these items."
              : `This transfer is ${transferStatusLabel(transfer.status).toLowerCase()}, so its items can no longer be changed.`}
          </Text>
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.safe} edges={["top"]}>
      <ScreenHeader title="Edit items" />
      <EditTransferItemsScreen transfer={transfer} />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: Colors.background },
  content: { padding: 16, gap: 12 },
  missing: { padding: 32, alignItems: "center" },
  missingText: {
    fontSize: 14,
    color: Colors.foregroundMuted,
    textAlign: "center",
  },
});
