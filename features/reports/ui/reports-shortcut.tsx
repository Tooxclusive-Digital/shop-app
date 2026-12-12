import { useState } from "react";
import { Pressable, StyleSheet } from "react-native";
import { Feather } from "@expo/vector-icons";
import { router } from "expo-router";

import { Colors } from "@/shared/constants/colors";
import { ActionMenuSheet } from "@/shared/ui/action-menu-sheet";
import { usePlanFeature } from "@/features/subscriptions/hooks/use-plan-feature";

import { useReportCatalogue } from "../hooks/use-reports";

/**
 * A screen's own reports, for merchants who don't get the Reports hub
 * (Enterprise): a header button opening the list, as the web's Reports
 * tabs on Transfers and Stock movements. Each opens the hub's report
 * screen, and back returns here.
 *
 * Shown only on a plan that runs reports, and only the reports this
 * person may run: the catalogue holds no others.
 */
export function ReportsShortcut({ keys }: { keys: readonly string[] }) {
  const runs = usePlanFeature("revenueReports");
  const hub = usePlanFeature("comprehensiveReports");
  const show = runs.hasAccess && !hub.hasAccess;
  const { data } = useReportCatalogue(show);
  const [open, setOpen] = useState(false);

  const reports = keys
    .map((key) => data?.reports.find((r) => r.key === key))
    .filter((r) => r !== undefined && r.available !== false);
  if (!show || reports.length === 0) return null;

  return (
    <>
      <Pressable
        onPress={() => setOpen(true)}
        hitSlop={8}
        style={styles.button}
        accessibilityRole="button"
        accessibilityLabel="Reports"
      >
        <Feather name="bar-chart-2" size={20} color={Colors.foreground} />
      </Pressable>
      <ActionMenuSheet
        open={open}
        onClose={() => setOpen(false)}
        title="Reports"
        items={reports.map((r) => ({
          label: r!.title,
          icon: "bar-chart-2",
          onPress: () => router.push(`/(screens)/reports/${r!.key}` as any),
        }))}
      />
    </>
  );
}

const styles = StyleSheet.create({
  button: {
    width: 38,
    height: 38,
    alignItems: "center",
    justifyContent: "center",
  },
});
