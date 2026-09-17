import { useMemo, useState } from "react";
import { Pressable, SectionList, StyleSheet, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { Feather } from "@expo/vector-icons";
import { router } from "expo-router";

import { Colors } from "@/shared/constants/colors";
import { EmptyState } from "@/shared/ui/empty-state";
import { ListScreenHeader } from "@/shared/ui/list-screen-header";
import { SkeletonList, SkeletonListRow } from "@/shared/ui/skeleton";
import { useContentWidth } from "@/shared/ui/content-container";

import { useReportCatalogue } from "../hooks/use-reports";
import {
  REPORT_GROUP_LABELS,
  REPORT_GROUP_ORDER,
  type ReportDefinition,
  type ReportGroup,
} from "../types/report.type";

const GROUP_ICON: Record<ReportGroup, keyof typeof Feather.glyphMap> = {
  sales: "trending-up",
  expenses: "trending-down",
  inventory: "layers",
  receivables: "file-text",
  payments: "credit-card",
  tax: "percent",
  catalog: "tag",
};

export function ReportsHubScreen() {
  const contentWidth = useContentWidth();
  const { data, isLoading } = useReportCatalogue();
  const [search, setSearch] = useState("");

  const sections = useMemo(() => {
    const all = (data?.reports ?? []).filter((r) => r.available !== false);

    const q = search.trim().toLowerCase();
    const matched = q
      ? all.filter(
          (r) =>
            r.title.toLowerCase().includes(q) ||
            r.description.toLowerCase().includes(q),
        )
      : all;

    // Grouped rather than a flat list of twenty-five: a merchant looks
    // for "something about stock", not for a title they already know.
    return REPORT_GROUP_ORDER.map((g) => ({
      group: g,
      title: REPORT_GROUP_LABELS[g],
      data: matched.filter((r) => r.group === g),
    })).filter((s) => s.data.length > 0);
  }, [data, search]);

  const renderReport = ({ item }: { item: ReportDefinition }) => (
    <Pressable
      style={styles.row}
      onPress={() => router.push(`/(screens)/reports/${item.key}` as any)}
    >
      <View style={styles.rowInfo}>
        <Text style={styles.rowTitle}>{item.title}</Text>
        <Text style={styles.rowDesc} numberOfLines={2}>
          {item.description}
        </Text>
      </View>
      <Feather name="chevron-right" size={18} color={Colors.placeholder} />
    </Pressable>
  );

  return (
    <SafeAreaView style={styles.safe} edges={["top"]}>
      <View style={[styles.column, contentWidth]}>
        <ListScreenHeader
          title="Reports"
          search={search}
          onSearchChange={setSearch}
          searchPlaceholder="Search reports…"
        />

        {isLoading ? (
          <View style={styles.pad}>
            <SkeletonList
              count={6}
              RowComponent={() => <SkeletonListRow lines={2} />}
            />
          </View>
        ) : sections.length === 0 ? (
          <EmptyState
            icon="bar-chart-2"
            title={search ? "Nothing matched" : "No reports available"}
            description={
              search
                ? `Nothing matched “${search}”.`
                : "Reports appear here once your plan includes them."
            }
          />
        ) : (
          <SectionList
            sections={sections}
            keyExtractor={(r) => r.key}
            renderItem={renderReport}
            contentContainerStyle={styles.pad}
            stickySectionHeadersEnabled={false}
            renderSectionHeader={({ section }) => (
              <View style={styles.sectionHeader}>
                <Feather
                  name={GROUP_ICON[section.group]}
                  size={14}
                  color={Colors.foregroundMuted}
                />
                <Text style={styles.sectionTitle}>{section.title}</Text>
              </View>
            )}
            ItemSeparatorComponent={() => <View style={styles.sep} />}
            ListFooterComponent={<View style={{ height: 40 }} />}
          />
        )}
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: Colors.background },
  column: { flex: 1 },
  pad: { paddingHorizontal: 16, paddingTop: 4 },

  sectionHeader: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    marginTop: 22,
    marginBottom: 8,
  },
  sectionTitle: {
    fontSize: 12,
    fontWeight: "700",
    color: Colors.foregroundMuted,
    textTransform: "uppercase",
    letterSpacing: 0.5,
  },

  sep: { height: 1, backgroundColor: Colors.borderFaint },
  row: { flexDirection: "row", alignItems: "center", gap: 12, paddingVertical: 14 },
  rowInfo: { flex: 1, minWidth: 0 },
  rowTitle: { fontSize: 15, fontWeight: "600", color: Colors.foreground },
  rowDesc: { fontSize: 12, color: Colors.placeholder, marginTop: 2 },
});
