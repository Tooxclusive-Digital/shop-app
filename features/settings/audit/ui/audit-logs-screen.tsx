import { View, Text, FlatList, StyleSheet, RefreshControl } from "react-native";
import { useCallback, useState } from "react";
import { SafeAreaView } from "react-native-safe-area-context";
import { ScreenHeader } from "@/shared/ui/screen-header";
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
  const { data, isLoading, refetch } = useAuditLogs();
  const [refreshing, setRefreshing] = useState(false);

  const onRefresh = useCallback(async () => {
    setRefreshing(true);
    await refetch();
    setRefreshing(false);
  }, [refetch]);

  return (
    <SafeAreaView style={styles.container} edges={["top"]}>
      <ScreenHeader title="Activity Log" />
      {isLoading ? (
        <View style={styles.pad}>
          <SkeletonList RowComponent={() => <SkeletonListRow lines={3} />} />
        </View>
      ) : !data?.length ? (
        <EmptyState
          title="No activity yet"
          description="Actions taken by your team will show up here."
        />
      ) : (
        <FlatList
          data={data}
          keyExtractor={(r) => r.id}
          renderItem={({ item }) => <LogRow row={item} />}
          contentContainerStyle={styles.listContent}
          refreshControl={
            <RefreshControl refreshing={refreshing} onRefresh={onRefresh} />
          }
        />
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Colors.background ?? "#f7f7fa",
  },
  pad: {
    padding: 12,
  },
  listContent: {
    padding: 12,
    gap: 8,
  },
  row: {
    backgroundColor: "#fff",
    borderRadius: 8,
    borderWidth: 1,
    borderColor: "#e2e2ef",
    padding: 12,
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
    fontWeight: "700",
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
