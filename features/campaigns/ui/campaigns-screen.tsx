import {
  View,
  Text,
  Pressable,
  TextInput,
  StyleSheet,
  FlatList,
  RefreshControl,
} from "react-native";
import { useCallback, useMemo, useState } from "react";
import { router } from "expo-router";
import { Feather } from "@expo/vector-icons";
import { SafeAreaView } from "react-native-safe-area-context";
import { HeaderWash } from "@/shared/ui/header-wash";
import { useAuthPermissions } from "@/shared/hooks/use-auth-permissions";
import { useCampaignPermissions } from "../hooks/use-campaign-permissions";
import { useContentWidth } from "@/shared/ui/content-container";
import { WashHeader } from "@/shared/ui/wash-header";
import { RowCard } from "@/shared/ui/row-card";
import { SegmentedTabs } from "@/shared/ui/segmented-tabs";
import { EmptyState } from "@/shared/ui/empty-state";
import { SkeletonInvoiceRow, SkeletonList } from "@/shared/ui/skeleton";
import { Colors } from "@/shared/constants/colors";
import { useStoreScope } from "@/shared/providers/store-scope-provider";
import { useGetCampaigns } from "../hooks/use-campaigns";
import type { Campaign, CampaignStatus } from "../types/campaign.type";
import ReadingIllustration from "@/assets/illustrations/reading.svg";

type FilterValue = CampaignStatus | "all";

const CHIPS: { label: string; value: FilterValue }[] = [
  { label: "All", value: "all" },
  { label: "Draft", value: "draft" },
  { label: "Scheduled", value: "scheduled" },
  { label: "Sent", value: "sent" },
  { label: "Failed", value: "failed" },
];

const STATUS_CONFIG: Record<
  CampaignStatus,
  { label: string; bg: string; color: string }
> = {
  draft: { label: "Draft", bg: "transparent", color: Colors.cancelledText },
  scheduled: { label: "Scheduled", bg: "transparent", color: Colors.pendingText },
  sending: { label: "Sending", bg: "transparent", color: Colors.info },
  sent: { label: "Sent", bg: "transparent", color: Colors.paidText },
  failed: { label: "Failed", bg: "transparent", color: Colors.refundedText },
};

const TEMPLATE_LABEL: Record<string, string> = {
  new_arrival: "New Arrival",
  promotion: "Promotion",
  newsletter: "Newsletter",
};

const AUDIENCE_LABEL: Record<string, string> = {
  all: "All contacts",
  customers: "Customers",
  subscribers: "Subscribers",
};

function StatusBadge({ status }: { status: CampaignStatus }) {
  const cfg = STATUS_CONFIG[status] ?? STATUS_CONFIG.draft;
  return (
    <View style={[styles.badge, { backgroundColor: cfg.bg }]}>
      <Text style={[styles.badgeText, { color: cfg.color }]}>{cfg.label}</Text>
    </View>
  );
}

function CampaignRow({
  campaign,
  onPress,
}: {
  campaign: Campaign;
  onPress: () => void;
}) {
  const showStats = campaign.status === "sent" && campaign.sentCount > 0;
  const openRate = showStats
    ? Math.round((campaign.openCount / campaign.sentCount) * 100)
    : 0;
  const clickRate = showStats
    ? Math.round((campaign.clickCount / campaign.sentCount) * 100)
    : 0;

  return (
    <Pressable
      style={({ pressed }) => [styles.row, pressed && styles.rowPressed]}
      onPress={onPress}
    >
      <View style={styles.rowTop}>
        <View style={styles.rowMain}>
          <Text style={styles.subject} numberOfLines={1}>
            {campaign.subject || "(No subject)"}
          </Text>
          <Text style={styles.meta}>
            {TEMPLATE_LABEL[campaign.templateType] ?? campaign.templateType} ·{" "}
            {AUDIENCE_LABEL[campaign.audienceType] ?? campaign.audienceType}
          </Text>
        </View>
        <StatusBadge status={campaign.status} />
      </View>

      {campaign.status === "sent" && (
        <Text style={styles.stats}>
          {campaign.sentCount} sent
          {campaign.sentCount > 0
            ? ` · ${openRate}% open · ${clickRate}% click`
            : ""}
        </Text>
      )}
    </Pressable>
  );
}

export function CampaignsScreen() {
  const { permissions } = useAuthPermissions();
  const { canManage: canManageCampaigns } = useCampaignPermissions(permissions);
  const contentWidth = useContentWidth();
  const { activeStoreId } = useStoreScope();
  const [filter, setFilter] = useState<FilterValue>("all");
  const [search, setSearch] = useState("");
  const [refreshing, setRefreshing] = useState(false);

  const status = filter === "all" ? undefined : filter;
  const { data, isLoading, refetch } = useGetCampaigns(
    activeStoreId,
    status,
    search,
  );
  const campaigns = data?.rows ?? [];

  const onRefresh = useCallback(async () => {
    setRefreshing(true);
    await refetch();
    setRefreshing(false);
  }, [refetch]);

  const renderItem = useCallback(
    ({ item }: { item: Campaign }) => (
      <RowCard>
        <CampaignRow
          campaign={item}
          onPress={() => router.push(`/(screens)/campaigns/${item.id}` as any)}
        />
      </RowCard>
    ),
    [],
  );

  const chips = useMemo(() => CHIPS, []);

  return (
    <SafeAreaView style={styles.safe} edges={["top"]}>
      <HeaderWash />
      <View style={styles.container}>
        {/* Capped column: title bar + content share one width; wash stays full-bleed */}
        <View style={[styles.contentColumn, contentWidth]}>
        <WashHeader
          title="Campaigns"
          right={
            canManageCampaigns ? (
              <Pressable
                style={styles.headerAddBtn}
                onPress={() => router.push("/(screens)/campaigns/new" as any)}
              >
                <Feather name="plus" size={20} color="#fff" />
              </Pressable>
            ) : undefined
          }
        />

        <View style={styles.chipsWrapper}>
          <SegmentedTabs tabs={chips} value={filter} onChange={setFilter} scrollable />
        </View>

        <View style={styles.searchRow}>
          <View style={styles.searchBox}>
            <Feather name="search" size={16} color={Colors.placeholder} />
            <TextInput
              style={styles.searchInput}
              placeholder="Search campaigns..."
              placeholderTextColor={Colors.placeholder}
              value={search}
              onChangeText={setSearch}
              autoCapitalize="none"
              autoCorrect={false}
            />
            {search.length > 0 && (
              <Pressable onPress={() => setSearch("")} hitSlop={8}>
                <Feather name="x-circle" size={16} color={Colors.placeholder} />
              </Pressable>
            )}
          </View>
        </View>

        <FlatList
          data={isLoading ? [] : campaigns}
          keyExtractor={(item) => item.id}
          renderItem={renderItem}
          refreshControl={
            <RefreshControl
              refreshing={refreshing}
              onRefresh={onRefresh}
              tintColor={Colors.primary}
            />
          }
          contentContainerStyle={
            campaigns.length === 0 && !isLoading
              ? styles.emptyContainer
              : styles.listContent
          }
          showsVerticalScrollIndicator={false}
          ListEmptyComponent={
            isLoading ? (
              <SkeletonList count={8} RowComponent={SkeletonInvoiceRow} />
            ) : (
              <EmptyState
                illustration={ReadingIllustration}
                title="No campaigns yet"
                description="Send your first email campaign to customers."
                primaryAction={
                  canManageCampaigns
                    ? {
                        label: "Create Campaign",
                        onPress: () =>
                          router.push("/(screens)/campaigns/new" as any),
                      }
                    : undefined
                }
              />
            )
          }
        />
      </View>
        </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  contentColumn: { flex: 1 },
  safe: { flex: 1, backgroundColor: Colors.background },
  container: { flex: 1 },
  headerAddBtn: {
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: Colors.primary,
    alignItems: "center",
    justifyContent: "center",
  },
  chipsWrapper: { paddingTop: 10, paddingBottom: 10, paddingHorizontal: 16 },
  searchRow: { paddingHorizontal: 16, paddingTop: 10, paddingBottom: 10 },
  searchBox: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: Colors.card,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: Colors.border,
    paddingHorizontal: 12,
    height: 40,
    gap: 8,
  },
  searchInput: { flex: 1, fontSize: 14, color: Colors.foreground },
  listContent: { paddingTop: 4, paddingBottom: 40 },
  emptyContainer: { flex: 1 },
  row: {
    paddingHorizontal: 16,
    paddingVertical: 14,
    gap: 6,
  },
  rowPressed: { backgroundColor: Colors.muted },
  rowTop: {
    flexDirection: "row",
    alignItems: "flex-start",
    justifyContent: "space-between",
    gap: 10,
  },
  rowMain: { flex: 1, gap: 3 },
  subject: { fontSize: 14, fontWeight: "700", color: Colors.foreground },
  meta: { fontSize: 12, color: Colors.placeholder },
  badge: { paddingHorizontal: 8, paddingVertical: 3, borderRadius: 6 },
  badgeText: { fontSize: 11, fontWeight: "600" },
  stats: { fontSize: 12, color: Colors.foregroundMuted },
});
