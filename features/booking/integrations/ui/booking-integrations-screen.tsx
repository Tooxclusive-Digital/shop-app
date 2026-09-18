import { useState } from "react";
import {
  View,
  Text,
  Pressable,
  StyleSheet,
  Alert,
  Platform,
} from "react-native";
import { KeyboardAwareScrollView } from "@/shared/ui/keyboard-aware-scroll-view";
import { SafeAreaView } from "react-native-safe-area-context";
import { Feather } from "@expo/vector-icons";
import { HeaderWash } from "@/shared/ui/header-wash";
import { WashHeader } from "@/shared/ui/wash-header";
import { useContentWidth } from "@/shared/ui/content-container";
import { Colors } from "@/shared/constants/colors";
import { Toggle } from "@/shared/ui/toggle";
import { SkeletonList, SkeletonListRow } from "@/shared/ui/skeleton";
import {
  useGetCompanySettingBoolean,
  useSetCompanySettingBoolean,
} from "@/shared/hooks/use-company-setting";
import {
  useGoogleCalendarConnection,
  useConnectGoogleCalendar,
  useSetGoogleCalendarEnabled,
  useDisconnectGoogleCalendar,
} from "../hooks/use-google-calendar-connection";

// Must match backend's REQUIRE_MERCHANT_APPROVAL_SETTING_KEY
// (src/domains/booking/services/appointments.service.ts).
const REQUIRE_MERCHANT_APPROVAL_KEY = "booking.require_merchant_approval";

// Single-card screen rather than a general "Integrations" list — there's
// only one booking integration today. Follows the visual language of
// features/settings/payment-methods/ui/payment-methods-screen.tsx's
// MethodCard (icon, connected/not-connected badge, toggle, action button)
// without that screen's category grouping/multi-provider config sheet,
// which this doesn't need.
export function BookingIntegrationsScreen() {
  const contentWidth = useContentWidth();
  const { data: connection, isLoading } = useGoogleCalendarConnection();
  const connectMutation = useConnectGoogleCalendar();
  const setEnabledMutation = useSetGoogleCalendarEnabled();
  const disconnectMutation = useDisconnectGoogleCalendar();
  const [busy, setBusy] = useState(false);

  const { data: requireApproval = false, isLoading: approvalLoading } =
    useGetCompanySettingBoolean(REQUIRE_MERCHANT_APPROVAL_KEY);
  const setRequireApproval = useSetCompanySettingBoolean(
    REQUIRE_MERCHANT_APPROVAL_KEY,
  );

  const connected = !!connection?.id;
  const isEnabled = connection?.isActive ?? false;

  const handleConnect = async () => {
    setBusy(true);
    try {
      await connectMutation.mutateAsync();
    } catch (e: any) {
      if (e?.message !== "Connection cancelled") {
        Alert.alert("Error", e?.message ?? "Failed to connect Google Calendar");
      }
    } finally {
      setBusy(false);
    }
  };

  const handleToggle = async (value: boolean) => {
    try {
      await setEnabledMutation.mutateAsync(value);
    } catch (e: any) {
      Alert.alert("Error", e?.message ?? "Failed to update");
    }
  };

  const handleDisconnect = () => {
    Alert.alert(
      "Disconnect Google Calendar?",
      "Bookings will no longer sync to this calendar.",
      [
        { text: "Cancel", style: "cancel" },
        {
          text: "Disconnect",
          style: "destructive",
          onPress: () => disconnectMutation.mutate(),
        },
      ],
    );
  };

  return (
    <SafeAreaView style={styles.safe} edges={["top"]}>
      <HeaderWash />
      <View style={[styles.contentColumn, contentWidth]}>
        <WashHeader title="Booking Settings" />

        {isLoading ? (
          <SkeletonList count={1} RowComponent={() => <SkeletonListRow lines={2} />} />
        ) : (
          <KeyboardAwareScrollView
            contentContainerStyle={styles.content}
            showsVerticalScrollIndicator={false}
          >
            <View style={styles.card}>
              <View style={styles.cardTop}>
                <View style={styles.cardIconWrap}>
                  <Feather name="check-square" size={26} color={Colors.primary} />
                </View>

                <View style={styles.cardInfo}>
                  <Text style={styles.cardName}>Require booking approval</Text>
                  <Text style={styles.cardDescription}>
                    New bookings confirm automatically once a slot is
                    available. Turn this on to review and accept or decline
                    each request yourself before the guest is asked to pay.
                  </Text>
                </View>

                <Toggle
                  value={requireApproval}
                  onValueChange={(v) => setRequireApproval.mutate(v)}
                  disabled={approvalLoading || setRequireApproval.isPending}
                  thumbColor={
                    Platform.OS === "android"
                      ? requireApproval
                        ? Colors.primary
                        : "#f4f3f4"
                      : undefined
                  }
                  ios_backgroundColor={Colors.border}
                />
              </View>
            </View>

            <View style={styles.card}>
              <View style={styles.cardTop}>
                <View style={styles.cardIconWrap}>
                  <Feather name="calendar" size={26} color="#4285F4" />
                </View>

                <View style={styles.cardInfo}>
                  <View style={styles.cardNameRow}>
                    <Text style={styles.cardName}>Google Calendar</Text>
                    <View style={styles.statusBadge}>
                      <Text
                        style={[
                          styles.statusBadgeText,
                          connected
                            ? styles.statusBadgeTextConnected
                            : styles.statusBadgeTextMuted,
                        ]}
                      >
                        {connected ? "Connected" : "Not connected"}
                      </Text>
                    </View>
                  </View>
                  <Text style={styles.cardDescription} numberOfLines={3}>
                    New bookings, changes, and cancellations sync to your
                    calendar automatically.
                  </Text>
                  {connected && connection?.googleAccountEmail && (
                    <Text style={styles.cardMeta} numberOfLines={1}>
                      {connection.googleAccountEmail}
                    </Text>
                  )}
                  {connection?.lastError && (
                    <Text style={styles.cardError} numberOfLines={2}>
                      {connection.lastError}
                    </Text>
                  )}
                </View>

                {connected && (
                  <Toggle
                    value={isEnabled}
                    onValueChange={handleToggle}
                    disabled={setEnabledMutation.isPending}
                    thumbColor={
                      Platform.OS === "android"
                        ? isEnabled
                          ? Colors.primary
                          : "#f4f3f4"
                        : undefined
                    }
                    ios_backgroundColor={Colors.border}
                  />
                )}
              </View>

              <View style={styles.actionsRow}>
                <Pressable
                  style={styles.actionBtn}
                  onPress={handleConnect}
                  disabled={busy || connectMutation.isPending}
                >
                  <Text style={styles.actionBtnText}>
                    {busy || connectMutation.isPending
                      ? "Connecting…"
                      : connected
                        ? "Reconnect"
                        : "Connect"}
                  </Text>
                </Pressable>

                {connected && (
                  <Pressable
                    style={styles.actionBtn}
                    onPress={handleDisconnect}
                    disabled={disconnectMutation.isPending}
                  >
                    <Text style={styles.actionBtnTextDestructive}>
                      {disconnectMutation.isPending
                        ? "Disconnecting…"
                        : "Disconnect"}
                    </Text>
                  </Pressable>
                )}
              </View>
            </View>

            <View style={{ height: 40 }} />
          </KeyboardAwareScrollView>
        )}
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  contentColumn: { flex: 1 },
  safe: { flex: 1, backgroundColor: Colors.background },
  content: { padding: 16, gap: 8 },

  card: {
    backgroundColor: Colors.card,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: Colors.border,
    padding: 14,
  },
  cardTop: { flexDirection: "row", alignItems: "flex-start", gap: 12 },
  cardIconWrap: {
    width: 44,
    height: 44,
    alignItems: "center",
    justifyContent: "center",
  },
  cardInfo: { flex: 1, gap: 3 },
  cardNameRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    flexWrap: "wrap",
  },
  cardName: { fontSize: 14, fontWeight: "600", color: Colors.foreground },
  cardDescription: { fontSize: 12, color: Colors.placeholder, lineHeight: 16 },
  cardMeta: { fontSize: 11, color: Colors.foregroundMuted, marginTop: 2 },
  cardError: { fontSize: 11, color: Colors.error, lineHeight: 15 },

  statusBadge: { paddingHorizontal: 8, paddingVertical: 2, borderRadius: 20 },
  statusBadgeText: { fontSize: 10, fontWeight: "600" },
  statusBadgeTextConnected: { color: Colors.success },
  statusBadgeTextMuted: { color: Colors.placeholder },

  actionsRow: { flexDirection: "row", gap: 8, marginTop: 12 },
  actionBtn: {
    alignSelf: "flex-start",
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: Colors.border,
    backgroundColor: Colors.muted,
  },
  actionBtnText: { fontSize: 14, fontWeight: "600", color: Colors.foreground },
  actionBtnTextDestructive: { fontSize: 12, fontWeight: "600", color: Colors.error },
});
