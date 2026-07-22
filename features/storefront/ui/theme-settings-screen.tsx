import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  Pressable,
  Alert,
  ActivityIndicator,
  RefreshControl,
  Linking,
} from "react-native";
import { useCallback, useState } from "react";
import { Feather } from "@expo/vector-icons";
import { SafeAreaView } from "react-native-safe-area-context";
import {
  usePublishedStorefrontOverride,
  useStoreThemeStatus,
  usePublishDraftOverride,
} from "../hooks/use-storefront";
import { useStoreScope } from "@/shared/providers/store-scope-provider";
import { HeaderWash } from "@/shared/ui/header-wash";
import { PermissionScreenGate } from "@/shared/ui/permission-screen-gate";
import { useContentWidth } from "@/shared/ui/content-container";
import { WashHeader } from "@/shared/ui/wash-header";
import { Colors } from "@/shared/constants/colors";
import { SkeletonBox, SkeletonDetailCard } from "@/shared/ui/skeleton";
import { getApiErrorMessage } from "@/shared/api/get-api-error-message";

const DEFAULT_THEME_ID = "019bacc9-5933-7f51-bb6c-df5ab583c255";

const SECTION_LABELS: Record<
  string,
  { label: string; icon: string; desc: string }
> = {
  appearance: {
    label: "Appearance",
    icon: "layout",
    desc: "Logo, brand color",
  },
  header: {
    label: "Header",
    icon: "menu",
    desc: "Announcement bar, nav",
  },
  homepage: { label: "Homepage", icon: "home", desc: "Hero, sections" },
  footer: {
    label: "Footer",
    icon: "layers",
    desc: "Links, social, WhatsApp",
  },
  seo: {
    label: "SEO",
    icon: "search",
    desc: "Title, description, favicon",
  },
  about: {
    label: "About",
    icon: "file-text",
    desc: "About page sections",
  },
  contact: {
    label: "Contact",
    icon: "mail",
    desc: "Phone, email, address",
  },
};

function InfoRow({ label, value }: { label: string; value: string }) {
  return (
    <View style={styles.infoRow}>
      <Text style={styles.infoLabel}>{label}</Text>
      <Text style={styles.infoValue}>{value}</Text>
    </View>
  );
}

function ThemeSettingsScreenInner() {
  const contentWidth = useContentWidth();
  const { activeStoreId } = useStoreScope();
  const [refreshing, setRefreshing] = useState(false);

  const {
    data: override,
    isLoading: overrideLoading,
    refetch: refetchOverride,
  } = usePublishedStorefrontOverride();

  const {
    data: themeStatus,
    isLoading: statusLoading,
    refetch: refetchStatus,
  } = useStoreThemeStatus();

  const publishMut = usePublishDraftOverride();

  const isLoading = overrideLoading || statusLoading;

  const onRefresh = useCallback(async () => {
    setRefreshing(true);
    await Promise.all([refetchOverride(), refetchStatus()]);
    setRefreshing(false);
  }, [refetchOverride, refetchStatus]);

  const handlePublish = () => {
    Alert.alert(
      "Publish Changes?",
      "This will make all saved draft changes live on your site.",
      [
        { text: "Cancel", style: "cancel" },
        {
          text: "Publish",
          onPress: async () => {
            try {
              await publishMut.mutateAsync();
              Alert.alert("Published", "Your changes are now live.");
            } catch (e: any) {
              Alert.alert("Error", getApiErrorMessage(e) ?? "Could not publish — please try again.");
            }
          },
        },
      ],
    );
  };

  const handleOpenEditor = (section?: string) => {
    // Replace with your actual web URL
    const base = `https://app.salescenta.com/online-store`;
    const url = section ? `${base}?section=${section}` : base;
    Linking.openURL(url).catch(() =>
      Alert.alert("Error", "Could not open browser"),
    );
  };

  const isLive = themeStatus?.isLive ?? false;
  const hasDraft = override?.status === "draft";
  const themeName =
    themeStatus?.themeId === DEFAULT_THEME_ID ? "Modave" : "Custom";
  const lastUpdated = override?.updatedAt
    ? new Date(override.updatedAt).toLocaleDateString()
    : "—";
  const publishedAt = override?.publishedAt
    ? new Date(override.publishedAt).toLocaleDateString()
    : "Never";

  return (
    <SafeAreaView style={styles.safe} edges={["top"]}>
      <HeaderWash />
      {/* Capped column: title bar + content share one width; wash stays full-bleed */}
      <View style={[styles.contentColumn, contentWidth]}>
      <WashHeader title="Theme Settings" />

      <ScrollView
        style={styles.scroll}
        contentContainerStyle={[styles.content, contentWidth]}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={onRefresh}
            tintColor={Colors.primary}
          />
        }
      >
        {isLoading ? (
          <>
            <SkeletonBox height={80} borderRadius={16} />
            <SkeletonDetailCard rows={4} />
            <SkeletonBox
              height={48}
              borderRadius={12}
              style={{ marginTop: 8 }}
            />
          </>
        ) : (
          <>
            {/* Status card */}
            <View style={styles.statusCard}>
              <View style={styles.statusLeft}>
                <View
                  style={[
                    styles.statusDot,
                    {
                      backgroundColor: isLive ? Colors.success : Colors.warning,
                    },
                  ]}
                />
                <View>
                  <Text style={styles.statusTitle}>
                    {isLive ? "Live" : "Not Published"}
                  </Text>
                  <Text style={styles.statusDesc}>
                    {isLive
                      ? "Your storefront is live"
                      : "No published theme yet"}
                  </Text>
                </View>
              </View>

              {hasDraft && (
                <View style={styles.draftBadge}>
                  <Text style={styles.draftBadgeText}>Draft pending</Text>
                </View>
              )}
            </View>

            {/* Theme info */}
            <View style={styles.card}>
              <Text style={styles.cardTitle}>Current Theme</Text>
              <InfoRow label="Theme" value={themeName} />
              <View style={styles.divider} />
              <InfoRow label="Last Updated" value={lastUpdated} />
              <View style={styles.divider} />
              <InfoRow label="Last Published" value={publishedAt} />
            </View>

            {/* Publish button */}
            <Pressable
              style={({ pressed }) => [
                styles.publishBtn,
                pressed && styles.publishBtnPressed,
                publishMut.isPending && styles.publishBtnDisabled,
              ]}
              onPress={handlePublish}
              disabled={publishMut.isPending}
            >
              {publishMut.isPending ? (
                <ActivityIndicator size="small" color="#fff" />
              ) : (
                <Feather name="upload-cloud" size={18} color="#fff" />
              )}
              <Text style={styles.publishBtnText}>
                {publishMut.isPending ? "Publishing..." : "Publish Changes"}
              </Text>
            </Pressable>

            <Text style={styles.publishHint}>
              Publishing makes your latest saved draft changes live on your
              storefront.
            </Text>

            {/* Open editor */}
            <View style={styles.card}>
              <Text style={styles.cardTitle}>Edit in Browser</Text>
              <Text style={styles.cardDesc}>
                The full theme editor with live preview is available on desktop.
                Tap a section below to open it directly.
              </Text>

              <View style={styles.sectionList}>
                {Object.entries(SECTION_LABELS).map(
                  ([key, cfg], index, arr) => (
                    <View key={key}>
                      <Pressable
                        style={({ pressed }) => [
                          styles.sectionRow,
                          pressed && styles.sectionRowPressed,
                        ]}
                        onPress={() => handleOpenEditor(key)}
                      >
                        <View style={styles.sectionIcon}>
                          <Feather name={cfg.icon as any}
                            size={18}
                            color={Colors.primary}
                          />
                        </View>
                        <View style={styles.sectionInfo}>
                          <Text style={styles.sectionLabel}>{cfg.label}</Text>
                          <Text style={styles.sectionDesc}>{cfg.desc}</Text>
                        </View>
                        <Feather name="external-link"
                          size={14}
                          color={Colors.placeholder}
                        />
                      </Pressable>
                      {index < arr.length - 1 && (
                        <View style={styles.divider} />
                      )}
                    </View>
                  ),
                )}
              </View>
            </View>

            {/* Open full editor */}
            <Pressable
              style={({ pressed }) => [
                styles.openEditorBtn,
                pressed && styles.openEditorBtnPressed,
              ]}
              onPress={() => handleOpenEditor()}
            >
              <Feather name="monitor"
                size={16}
                color={Colors.primary}
              />
              <Text style={styles.openEditorBtnText}>
                Open Full Theme Editor
              </Text>
              <Feather name="chevron-right"
                size={14}
                color={Colors.primary}
              />
            </Pressable>
          </>
        )}

        <View style={{ height: 40 }} />
      </ScrollView>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  contentColumn: { flex: 1 },
  safe: { flex: 1, backgroundColor: Colors.background },
  scroll: { flex: 1 },
  content: { padding: 16, gap: 12 },

  statusCard: {
    backgroundColor: Colors.card,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: Colors.border,
    padding: 16,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  statusLeft: { flexDirection: "row", alignItems: "center", gap: 12 },
  statusDot: { width: 10, height: 10, borderRadius: 5 },
  statusTitle: { fontSize: 14, fontWeight: "700", color: Colors.foreground },
  statusDesc: { fontSize: 12, color: Colors.placeholder, marginTop: 2 },
  draftBadge: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    backgroundColor: Colors.warningLight,
    borderRadius: 8,
  },
  draftBadgeText: { fontSize: 11, fontWeight: "600", color: Colors.warning },

  card: {
    backgroundColor: Colors.card,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: Colors.border,
    padding: 16,
  },
  cardTitle: {
    fontSize: 14,
    fontWeight: "700",
    color: Colors.foreground,
    marginBottom: 12,
  },
  cardDesc: {
    fontSize: 13,
    color: Colors.placeholder,
    lineHeight: 18,
    marginBottom: 12,
  },
  infoRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingVertical: 8,
  },
  infoLabel: { fontSize: 13, color: Colors.placeholder },
  infoValue: { fontSize: 13, fontWeight: "600", color: Colors.foreground },
  divider: { height: 1, backgroundColor: Colors.borderFaint },

  publishBtn: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    backgroundColor: Colors.primary,
    borderRadius: 14,
    paddingVertical: 14,
  },
  publishBtnPressed: { opacity: 0.85 },
  publishBtnDisabled: { opacity: 0.6 },
  publishBtnText: { fontSize: 15, fontWeight: "700", color: "#fff" },
  publishHint: {
    fontSize: 11,
    color: Colors.placeholder,
    textAlign: "center",
    marginTop: -4,
  },

  sectionList: { gap: 0 },
  sectionRow: {
    flexDirection: "row",
    alignItems: "center",
    paddingVertical: 10,
    gap: 12,
  },
  sectionRowPressed: { backgroundColor: Colors.muted },
  sectionIcon: {
    width: 36,
    height: 36,
    borderRadius: 10,
    backgroundColor: Colors.primaryLight,
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 1,
    borderColor: Colors.border,
  },
  sectionInfo: { flex: 1 },
  sectionLabel: { fontSize: 13, fontWeight: "600", color: Colors.foreground },
  sectionDesc: { fontSize: 11, color: Colors.placeholder, marginTop: 1 },

  openEditorBtn: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    backgroundColor: Colors.primaryLight,
    borderRadius: 14,
    paddingVertical: 14,
    borderWidth: 1.5,
    borderColor: Colors.primary,
  },
  openEditorBtnPressed: { opacity: 0.7 },
  openEditorBtnText: {
    fontSize: 14,
    fontWeight: "700",
    color: Colors.primary,
  },
});

export function ThemeSettingsScreen() {
  return (
    <PermissionScreenGate anyOf={["stores.update"]} name="Theme Settings">
      <ThemeSettingsScreenInner />
    </PermissionScreenGate>
  );
}
