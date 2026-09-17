import { View, Text, StyleSheet } from "react-native";
import { useLocalSearchParams } from "expo-router";
import { SafeAreaView } from "react-native-safe-area-context";

import { ReportDetailScreen } from "@/features/reports/ui/report-detail-screen";
import { useReportCatalogue } from "@/features/reports/hooks/use-reports";
import { ScreenHeader } from "@/shared/ui/screen-header";
import { SkeletonList, SkeletonListRow } from "@/shared/ui/skeleton";
import { Colors } from "@/shared/constants/colors";

export default function ReportRoute() {
  const { key } = useLocalSearchParams<{ key: string }>();
  // The catalogue is cached for an hour and fetched by the hub, so this
  // is usually instant — but a direct link has to resolve it too.
  const { data, isLoading } = useReportCatalogue();

  if (isLoading) {
    return (
      <SafeAreaView style={styles.safe} edges={["top"]}>
        <ScreenHeader title="Report" />
        <View style={styles.pad}>
          <SkeletonList
            count={4}
            RowComponent={() => <SkeletonListRow lines={2} />}
          />
        </View>
      </SafeAreaView>
    );
  }

  const report = data?.reports.find((r) => r.key === key) ?? null;

  if (!report) {
    return (
      <SafeAreaView style={styles.safe} edges={["top"]}>
        <ScreenHeader title="Report" />
        <View style={styles.pad}>
          <Text style={styles.missing}>That report is not available.</Text>
        </View>
      </SafeAreaView>
    );
  }

  return <ReportDetailScreen report={report} />;
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: Colors.background },
  pad: { padding: 16 },
  missing: { fontSize: 14, color: Colors.foregroundMuted, textAlign: "center" },
});
