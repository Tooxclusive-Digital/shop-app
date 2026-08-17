import { View, Text, FlatList, StyleSheet, RefreshControl } from "react-native";
import { useCallback, useState } from "react";
import { SafeAreaView } from "react-native-safe-area-context";
import { HeaderWash } from "@/shared/ui/header-wash";
import { useContentWidth } from "@/shared/ui/content-container";
import { WashHeader } from "@/shared/ui/wash-header";
import { RowCard } from "@/shared/ui/row-card";
import { SkeletonList, SkeletonListRow } from "@/shared/ui/skeleton";
import { EmptyState } from "@/shared/ui/empty-state";
import { Colors } from "@/shared/constants/colors";
import { useAuditLogs, type AuditLogRow } from "../hooks/use-audit-logs";

function formatTime(ts: string) {
  const d = new Date(ts);
  return `${d.toLocaleDateString(undefined, {
    month: "short",
    day: "numeric",
  })}, ${d.toLocaleTimeString(undefined, {
    hour: "2-digit",
    minute: "2-digit",
  })}`;
}

function LogRow({ row }: { row: AuditLogRow }) {
  return (
    <View style={styles.row}>
      <View style={styles.rowTop}>
        <Text style={styles.action} numberOfLines={1}>
          {row.action} · {row.entity}
        </Text>
        <Text style={styles.time}>{formatTime(row.timestamp)}</Text>
      </View>
      {row.details ? (
        <Text style={styles.details} numberOfLines={2}>
          {row.details}
        </Text>
      ) : null}
      <Text style={styles.actor} numberOfLines={1}>
        {row.name} · {row.role}
        {row.ipAddress ? ` · ${row.ipAddress}` : ""}
      </Text>
    </View>
  );
}

export function AuditLogsScreen() {
  const contentWidth = useContentWidth();
  const { data, isLoading, refetch } = useAuditLogs();
  const [refreshing, setRefreshing] = useState(false);

  const onRefresh = useCallback(async () => {
    setRefreshing(true);
    await refetch();
    setRefreshing(false);
  }, [refetch]);

  return (
    <SafeAreaView style={styles.container} edges={["top"]}>
      <HeaderWash />
      {/* Capped column: title bar + content share one width; wash stays full-bleed */}
      <View style={[styles.contentColumn, contentWidth]}>
      <WashHeader title="Activity Log" />

      {isLoading ? (
        <SkeletonList RowComponent={() => <SkeletonListRow lines={3} />} />
      ) : !data?.length ? (
        <EmptyState
          title="No activity yet"
          description="Actions taken by your team will show up here."
        />
      ) : (
        <FlatList
          data={data}
          keyExtractor={(r) => r.id}
          renderItem={({ item }) => (
            <RowCard>
              <LogRow row={item} />
            </RowCard>
          )}
          contentContainerStyle={styles.listContent}
          refreshControl={
            <RefreshControl refreshing={refreshing} onRefresh={onRefresh} />
          }
        />
      )}
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  contentColumn: { flex: 1 },
  container: {
    flex: 1,
    backgroundColor: Colors.background ?? "#f7f7fa",
  },
  pad: {
    padding: 12,
  },
  listContent: {
    paddingTop: 4,
    paddingBottom: 40,
  },
  row: {
    padding: 14,
    gap: 4,
  },
  rowTop: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "baseline",
    gap: 8,
  },
  action: {
    flex: 1,
    fontSize: 13,
    fontWeight: "600",
    color: "#1a1a2e",
  },
  time: {
    fontSize: 11,
    color: "#8888a0",
    fontVariant: ["tabular-nums"],
  },
  details: {
    fontSize: 12,
    color: "#55556b",
  },
  actor: {
    fontSize: 11,
    color: "#8888a0",
  },
});
