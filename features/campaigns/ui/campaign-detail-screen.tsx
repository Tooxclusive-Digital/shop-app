import { useState } from "react";
import {
  View,
  Text,
  ScrollView,
  Pressable,
  Image,
  StyleSheet,
  Alert,
  ActionSheetIOS,
  Platform,
  ActivityIndicator,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { router } from "expo-router";
import { Feather } from "@expo/vector-icons";
import * as FileSystem from "expo-file-system/legacy";
import * as Sharing from "expo-sharing";
import * as WebBrowser from "expo-web-browser";
import { Colors } from "@/shared/constants/colors";
import { HeaderWash } from "@/shared/ui/header-wash";
import { useAuthPermissions } from "@/shared/hooks/use-auth-permissions";
import { useCampaignPermissions } from "../hooks/use-campaign-permissions";
import { useContentWidth } from "@/shared/ui/content-container";
import { WashHeader } from "@/shared/ui/wash-header";
import { Input } from "@/shared/ui/input";
import { TopCropImage } from "@/shared/ui/top-crop-image";
import { Button } from "@/shared/ui/button";
import {
  useGetCampaign,
  useDeleteCampaign,
  useSendTestCampaign,
  useDownloadReportPdf,
  useDownloadReportCsv,
} from "../hooks/use-campaigns";
import type { CampaignContent, CampaignStatus } from "../types/campaign.type";
import { getApiErrorMessage } from "@/shared/api/get-api-error-message";
import { KeyboardAvoidingView } from "react-native-keyboard-controller";

const STATUS_CONFIG: Record<
  CampaignStatus,
  { label: string; bg: string; color: string }
> = {
  draft: {
    label: "Draft",
    bg: "transparent",
    color: Colors.cancelledText,
  },
  scheduled: {
    label: "Scheduled",
    bg: "transparent",
    color: Colors.pendingText,
  },
  sending: { label: "Sending", bg: "transparent", color: Colors.info },
  sent: { label: "Sent", bg: "transparent", color: Colors.paidText },
  failed: {
    label: "Failed",
    bg: "transparent",
    color: Colors.refundedText,
  },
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

function formatDate(iso: string | null) {
  if (!iso) return null;
  return new Date(iso).toLocaleDateString(undefined, {
    month: "short",
    day: "numeric",
    year: "numeric",
    hour: "numeric",
    minute: "2-digit",
  });
}

export function CampaignDetailScreen({ id }: { id: string }) {
  const { permissions } = useAuthPermissions();
  const { canManage: canManageCampaigns } = useCampaignPermissions(permissions);
  const contentWidth = useContentWidth();
  const { data: campaign, isLoading } = useGetCampaign(id);
  const deleteCampaign = useDeleteCampaign();
  const sendTest = useSendTestCampaign();
  const downloadPdf = useDownloadReportPdf();
  const downloadCsv = useDownloadReportCsv();
  const [testEmail, setTestEmail] = useState("");
  const [downloading, setDownloading] = useState(false);

  const cfg = campaign
    ? STATUS_CONFIG[campaign.status] ?? STATUS_CONFIG.draft
    : STATUS_CONFIG.draft;
  const canEdit =
    canManageCampaigns &&
    (campaign
      ? campaign.status === "draft" || campaign.status === "scheduled"
      : false);
  const canDelete = canManageCampaigns && campaign?.status === "draft";
  const showStats = campaign
    ? campaign.status === "sent" && campaign.sentCount > 0
    : false;
  const openRate =
    showStats && campaign
      ? Math.round((campaign.openCount / campaign.sentCount) * 100)
      : 0;
  const clickRate =
    showStats && campaign
      ? Math.round((campaign.clickCount / campaign.sentCount) * 100)
      : 0;

  let content: CampaignContent | null = null;
  try {
    content = campaign?.contentJson ? JSON.parse(campaign.contentJson) : null;
  } catch {
    content = null;
  }

  const handleSendTest = async () => {
    if (!campaign) return;
    if (!testEmail.trim()) {
      Alert.alert("Enter an email", "Type an email address to send a test to.");
      return;
    }
    try {
      const result = await sendTest.mutateAsync({
        id: campaign.id,
        toEmail: testEmail.trim(),
      });
      Alert.alert("Test sent", `Sent to ${result.sentTo}`);
      setTestEmail("");
    } catch (e: any) {
      Alert.alert(
        "Failed to send test",
        getApiErrorMessage(e) ?? "Something went wrong — please try again.",
      );
    }
  };

  const handleDelete = () => {
    if (!campaign) return;
    Alert.alert(
      "Delete campaign",
      "This draft campaign will be permanently deleted.",
      [
        { text: "Cancel", style: "cancel" },
        {
          text: "Delete",
          style: "destructive",
          onPress: async () => {
            try {
              await deleteCampaign.mutateAsync(campaign.id);
              router.back();
            } catch (e: any) {
              Alert.alert(
                "Failed to delete",
                getApiErrorMessage(e) ?? "Something went wrong — please try again.",
              );
            }
          },
        },
      ],
    );
  };

  const handleDownloadPdf = async () => {
    if (!campaign) return;
    setDownloading(true);
    try {
      const result = await downloadPdf.mutateAsync(campaign.id);
      await WebBrowser.openBrowserAsync(result.pdfUrl);
    } catch (e: any) {
      Alert.alert(
        "Failed to generate report",
        getApiErrorMessage(e) ?? "Something went wrong — please try again.",
      );
    } finally {
      setDownloading(false);
    }
  };

  const handleDownloadCsv = async () => {
    if (!campaign) return;
    setDownloading(true);
    try {
      const result = await downloadCsv.mutateAsync(campaign.id);
      const fileUri = FileSystem.documentDirectory + result.fileName;
      await FileSystem.writeAsStringAsync(fileUri, result.csv);

      if (await Sharing.isAvailableAsync()) {
        await Sharing.shareAsync(fileUri, {
          mimeType: "text/csv",
          dialogTitle: result.fileName,
        });
      } else {
        Alert.alert("Saved", `Report saved to ${fileUri}`);
      }
    } catch (e: any) {
      Alert.alert(
        "Failed to generate report",
        getApiErrorMessage(e) ?? "Something went wrong — please try again.",
      );
    } finally {
      setDownloading(false);
    }
  };

  const handleDownloadReport = () => {
    if (Platform.OS === "ios") {
      ActionSheetIOS.showActionSheetWithOptions(
        {
          options: ["Cancel", "Download as PDF", "Download as CSV"],
          cancelButtonIndex: 0,
        },
        (index) => {
          if (index === 1) handleDownloadPdf();
          if (index === 2) handleDownloadCsv();
        },
      );
    } else {
      Alert.alert("Download report", "Choose a format", [
        { text: "Cancel", style: "cancel" },
        { text: "PDF", onPress: handleDownloadPdf },
        { text: "CSV", onPress: handleDownloadCsv },
      ]);
    }
  };

  return (
    <SafeAreaView style={styles.safe} edges={["top"]}>
      <HeaderWash />
      {/* Capped column: title bar + content share one width; wash stays full-bleed */}
      <View style={[styles.contentColumn, contentWidth]}>
      <WashHeader
        title="Campaign"
        right={
          campaign && canEdit ? (
            <Pressable
              onPress={() =>
                router.push(`/(screens)/campaigns/${campaign.id}/edit` as any)
              }
              hitSlop={8}
              style={styles.roundBackBtn}
            >
              <Feather name="edit-2" size={18} color={Colors.foreground} />
            </Pressable>
          ) : undefined
        }
      />


      {isLoading || !campaign ? (
        <View style={styles.loadingBox}>
          <ActivityIndicator color={Colors.primary} />
        </View>
      ) : (
      <KeyboardAvoidingView
        style={{ flex: 1 }}
        behavior="padding"
      >
      <ScrollView
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.topRow}>
          <View style={[styles.badge, { backgroundColor: cfg.bg }]}>
            <Text style={[styles.badgeText, { color: cfg.color }]}>
              {cfg.label}
            </Text>
          </View>
        </View>

        <Text style={styles.subject}>{campaign.subject || "(No subject)"}</Text>
        {campaign.previewText && (
          <Text style={styles.previewText}>{campaign.previewText}</Text>
        )}

        <View style={styles.metaCard}>
          <MetaRow
            label="Template"
            value={
              TEMPLATE_LABEL[campaign.templateType] ?? campaign.templateType
            }
          />
          <MetaRow
            label="Audience"
            value={
              AUDIENCE_LABEL[campaign.audienceType] ?? campaign.audienceType
            }
          />
          {campaign.scheduledAt && (
            <MetaRow
              label="Scheduled for"
              value={formatDate(campaign.scheduledAt) ?? "—"}
            />
          )}
          {campaign.sentAt && (
            <MetaRow label="Sent" value={formatDate(campaign.sentAt) ?? "—"} />
          )}
        </View>

        {showStats && (
          <>
            <View style={styles.statsRow}>
              <StatCard label="Sent" value={String(campaign.sentCount)} />
              <StatCard label="Open rate" value={`${openRate}%`} />
              <StatCard label="Click rate" value={`${clickRate}%`} />
            </View>

            <Pressable
              style={styles.downloadBtn}
              onPress={handleDownloadReport}
              disabled={downloading}
            >
              {downloading ? (
                <ActivityIndicator size="small" color={Colors.primary} />
              ) : (
                <Feather
                  name="download"
                  size={16}
                  color={Colors.primary}
                />
              )}
              <Text style={styles.downloadBtnText}>Download report</Text>
            </Pressable>
          </>
        )}

        {content?.blocks && content.blocks.length > 0 && (
          <View style={styles.previewSection}>
            <Text style={styles.sectionLabel}>Content</Text>
            <View style={styles.previewFrame}>
              {content.blocks.map((block, i) => (
                <TopCropImage
                  key={i}
                  source={{ uri: block.imageUrl }}
                  height={140}
                  borderRadius={8}
                  style={block.width === "half" ? styles.previewImageHalf : undefined}
                />
              ))}
            </View>
          </View>
        )}
        {!showStats && (
          <View style={styles.testSection}>
            <Text style={styles.sectionLabel}>Send a test email</Text>
            <View style={styles.testRow}>
              <View style={styles.testInputWrap}>
                <Input
                  placeholder="you@example.com"
                  keyboardType="email-address"
                  autoCapitalize="none"
                  autoCorrect={false}
                  value={testEmail}
                  onChangeText={setTestEmail}
                />
              </View>
              <Button
                size="sm"
                variant="outline"
                onPress={handleSendTest}
                loading={sendTest.isPending}
              >
                Send test
              </Button>
            </View>
          </View>
        )}

        {canDelete && (
          <Pressable
            style={styles.deleteBtn}
            onPress={handleDelete}
            disabled={deleteCampaign.isPending}
          >
            <Feather name="trash-2" size={16} color={Colors.error} />
            <Text style={styles.deleteBtnText}>Delete campaign</Text>
          </Pressable>
        )}
      </ScrollView>
      </KeyboardAvoidingView>
      )}
      </View>
    </SafeAreaView>
  );
}

function MetaRow({ label, value }: { label: string; value: string }) {
  return (
    <View style={styles.metaRow}>
      <Text style={styles.metaLabel}>{label}</Text>
      <Text style={styles.metaValue}>{value}</Text>
    </View>
  );
}

function StatCard({ label, value }: { label: string; value: string }) {
  return (
    <View style={styles.statCard}>
      <Text style={styles.statValue}>{value}</Text>
      <Text style={styles.statLabel}>{label}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  contentColumn: { flex: 1 },
  safe: { flex: 1, backgroundColor: Colors.background },
  loadingBox: { flex: 1, alignItems: "center", justifyContent: "center" },
  roundBackBtn: {
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: "#ffffff",
    alignItems: "center",
    justifyContent: "center",
  },
  scrollContent: { padding: 16, paddingBottom: 48, gap: 16 },
  topRow: { flexDirection: "row" },
  badge: { paddingHorizontal: 10, paddingVertical: 4, borderRadius: 8 },
  badgeText: { fontSize: 12, fontWeight: "600" },
  subject: { fontSize: 20, fontWeight: "600", color: Colors.foreground },
  previewText: { fontSize: 13, color: Colors.foregroundMuted, marginTop: -8 },
  metaCard: {
    backgroundColor: Colors.background,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: Colors.border,
    padding: 14,
    gap: 10,
  },
  metaRow: { flexDirection: "row", justifyContent: "space-between" },
  metaLabel: { fontSize: 13, color: Colors.foregroundMuted },
  metaValue: { fontSize: 14, fontWeight: "600", color: Colors.foreground },
  statsRow: { flexDirection: "row", gap: 10 },
  statCard: {
    flex: 1,
    alignItems: "center",
    backgroundColor: Colors.background,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: Colors.border,
    paddingVertical: 14,
  },
  statValue: { fontSize: 18, fontWeight: "600", color: Colors.foreground },
  statLabel: { fontSize: 11, color: Colors.foregroundMuted, marginTop: 2 },
  downloadBtn: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    paddingVertical: 12,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: Colors.primary,
  },
  downloadBtnText: { fontSize: 14, fontWeight: "600", color: Colors.primary },
  previewSection: { gap: 8 },
  sectionLabel: {
    fontSize: 12,
    fontWeight: "600",
    color: Colors.foregroundMuted,
    textTransform: "uppercase",
    letterSpacing: 0.4,
  },
  previewFrame: {
    borderWidth: 1,
    borderColor: Colors.border,
    borderRadius: 12,
    padding: 10,
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 8,
  },
  previewImageHalf: { width: "48%" },
  testSection: { gap: 8 },
  testRow: { flexDirection: "row", gap: 8, alignItems: "flex-start" },
  testInputWrap: { flex: 1 },
  deleteBtn: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 6,
    paddingVertical: 12,
    marginTop: 4,
  },
  deleteBtnText: { fontSize: 14, fontWeight: "600", color: Colors.error },
});
