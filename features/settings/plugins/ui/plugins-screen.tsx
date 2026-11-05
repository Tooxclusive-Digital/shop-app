import { useState } from "react";
import { View, Text, Pressable, StyleSheet, Alert } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { Feather } from "@expo/vector-icons";
import { HeaderWash } from "@/shared/ui/header-wash";
import { WashHeader } from "@/shared/ui/wash-header";
import { useContentWidth } from "@/shared/ui/content-container";
import { Colors } from "@/shared/constants/colors";
import { Toggle } from "@/shared/ui/toggle";
import { SkeletonList, SkeletonListRow } from "@/shared/ui/skeleton";
import { KeyboardAwareScrollView } from "@/shared/ui/keyboard-aware-scroll-view";
import { useGetPlugins, useSetPlugin } from "../hooks/use-plugins";
import { PLUGIN_DISPLAY } from "../config/plugin-display";
import type { PluginRow } from "@/features/more/types/plugin.type";
import {
  useGetCompanySettingBoolean,
  useSetCompanySettingBoolean,
} from "@/shared/hooks/use-company-setting";
import {
  useGoogleCalendarConnection,
  useConnectGoogleCalendar,
  useSetGoogleCalendarEnabled,
  useDisconnectGoogleCalendar,
} from "@/features/booking/integrations/hooks/use-google-calendar-connection";

// Must match backend's REQUIRE_MERCHANT_APPROVAL_SETTING_KEY
// (src/domains/booking/services/appointments.service.ts).
const REQUIRE_MERCHANT_APPROVAL_KEY = "booking.require_merchant_approval";

function PluginCard({
  plugin,
  onToggle,
  isPending,
}: {
  plugin: PluginRow;
  onToggle: (enabled: boolean) => void;
  isPending: boolean;
}) {
  const display = PLUGIN_DISPLAY[plugin.key];
  const locked = plugin.enabled && !plugin.canDisable;

  return (
    <View style={styles.card}>
      <View style={styles.cardTop}>
        <View style={styles.cardIconWrap}>
          <Feather name={display.icon} size={26} color={display.color} />
        </View>

        <View style={styles.cardInfo}>
          <View style={styles.cardNameRow}>
            <Text style={styles.cardName}>{plugin.label}</Text>
            {locked && (
              <Pressable
                hitSlop={8}
                onPress={() =>
                  Alert.alert(
                    `${plugin.label} can't be turned off`,
                    plugin.inUseReason ?? "In use — cannot be turned off.",
                  )
                }
              >
                <Feather name="lock" size={13} color={Colors.placeholder} />
              </Pressable>
            )}
          </View>
          <Text style={styles.cardDescription} numberOfLines={4}>
            {plugin.description}
          </Text>
        </View>

        <Toggle
          value={plugin.enabled}
          onValueChange={onToggle}
          disabled={isPending || locked}
        />
      </View>
    </View>
  );
}

function SectionHeader({ title }: { title: string }) {
  return (
    <View style={styles.sectionHeader}>
      <View style={styles.sectionRule} />
      <Text style={styles.sectionTitle}>{title}</Text>
      <View style={styles.sectionRule} />
    </View>
  );
}

/**
 * Turn features on and off, plus the two integrations that used to live
 * on their own screens (BookingIntegrationsScreen, SalesSettingsScreen)
 * — both were a single toggle each and belonged here with everything
 * else a merchant opts into, not scattered one tap deep behind two
 * different tabs' gear menus. Invoicing itself moved further still: it
 * used to be its own company-setting toggle (SalesSettingsScreen); it's
 * really the same flag as the registry's "invoicing" plugin
 * (settingKey: billing.invoicing_enabled on the backend), so it's one
 * card now, not two different UIs for one switch.
 *
 * Split into two sections, not one flat stack: Plugins are on/off
 * switches with nothing else to configure, Integrations are actual
 * third-party connections (Google Calendar has a connect/disconnect
 * flow, a connected email, an error state) — a bare rule between them
 * says so at a glance instead of Google Calendar just sitting among
 * eight toggle cards looking out of place.
 *
 * Top-level in the drawer, not inside a tab's gear menu — nothing here
 * is scoped to Products or Sales specifically any more.
 */
export function PluginsScreen() {
  const contentWidth = useContentWidth();
  const { data: plugins, isLoading: pluginsLoading } = useGetPlugins();
  const setPlugin = useSetPlugin();

  const { data: requireApproval = false, isLoading: approvalLoading } =
    useGetCompanySettingBoolean(REQUIRE_MERCHANT_APPROVAL_KEY);
  const setRequireApproval = useSetCompanySettingBoolean(
    REQUIRE_MERCHANT_APPROVAL_KEY,
  );

  const { data: connection, isLoading: calendarLoading } =
    useGoogleCalendarConnection();
  const connectMutation = useConnectGoogleCalendar();
  const setCalendarEnabled = useSetGoogleCalendarEnabled();
  const disconnectMutation = useDisconnectGoogleCalendar();
  const [connecting, setConnecting] = useState(false);

  const calendarConnected = !!connection?.id;
  const calendarEnabled = connection?.isActive ?? false;

  const handleConnect = async () => {
    setConnecting(true);
    try {
      await connectMutation.mutateAsync();
    } catch (e: any) {
      if (e?.message !== "Connection cancelled") {
        Alert.alert("Error", e?.message ?? "Failed to connect Google Calendar");
      }
    } finally {
      setConnecting(false);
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

  const isLoading = pluginsLoading || approvalLoading || calendarLoading;

  return (
    <SafeAreaView style={styles.safe} edges={["top"]}>
      <HeaderWash />
      <View style={[styles.contentColumn, contentWidth]}>
        <WashHeader title="Plugins & Integrations" />

        {isLoading ? (
          <SkeletonList
            count={4}
            RowComponent={() => <SkeletonListRow lines={2} />}
          />
        ) : (
          <KeyboardAwareScrollView
            contentContainerStyle={styles.content}
            showsVerticalScrollIndicator={false}
          >
            <Text style={styles.intro}>
              Every plugin starts off, so your admin only shows what you
              actually use — switch one on and it appears where it&apos;s
              needed. Turning one off is only blocked while a customer
              still depends on it.
            </Text>

            {/* A plugin newer than this build (the backend adds them
                before the app catches up) has no icon here: skip it
                rather than crash the screen. */}
            {(plugins ?? [])
              .filter((plugin) => plugin.key in PLUGIN_DISPLAY)
              .map((plugin) => (
                <PluginCard
                  key={plugin.key}
                  plugin={plugin}
                  isPending={
                    setPlugin.isPending &&
                    setPlugin.variables?.key === plugin.key
                  }
                  onToggle={(enabled) =>
                    setPlugin.mutate(
                      { key: plugin.key, enabled },
                      {
                        onError: (e: any) =>
                          Alert.alert(
                            "Error",
                            e?.message ??
                              `Could not turn ${plugin.label} ${enabled ? "on" : "off"}`,
                          ),
                      },
                    )
                  }
                />
              ))}

            <SectionHeader title="Integrations" />

            <View style={styles.card}>
              <View style={styles.cardTop}>
                <View style={styles.cardIconWrap}>
                  <Feather
                    name="check-square"
                    size={26}
                    color={Colors.primary}
                  />
                </View>

                <View style={styles.cardInfo}>
                  <Text style={styles.cardName}>Booking approval</Text>
                  <Text style={styles.cardDescription}>
                    New bookings confirm automatically once a slot is
                    available. Turn this on to review and accept or
                    decline each request yourself before the guest is
                    asked to pay.
                  </Text>
                </View>

                <Toggle
                  value={requireApproval}
                  onValueChange={(v) => setRequireApproval.mutate(v)}
                  disabled={approvalLoading || setRequireApproval.isPending}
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
                          calendarConnected
                            ? styles.statusBadgeTextConnected
                            : styles.statusBadgeTextMuted,
                        ]}
                      >
                        {calendarConnected ? "Connected" : "Not connected"}
                      </Text>
                    </View>
                  </View>
                  <Text style={styles.cardDescription} numberOfLines={3}>
                    New bookings, changes, and cancellations sync to your
                    calendar automatically.
                  </Text>
                  {calendarConnected && connection?.googleAccountEmail && (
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

                {calendarConnected && (
                  <Toggle
                    value={calendarEnabled}
                    onValueChange={(v) => setCalendarEnabled.mutate(v)}
                    disabled={setCalendarEnabled.isPending}
                  />
                )}
              </View>

              <View style={styles.actionsRow}>
                <Pressable
                  style={styles.actionBtn}
                  onPress={handleConnect}
                  disabled={connecting || connectMutation.isPending}
                >
                  <Text style={styles.actionBtnText}>
                    {connecting || connectMutation.isPending
                      ? "Connecting…"
                      : calendarConnected
                        ? "Reconnect"
                        : "Connect"}
                  </Text>
                </Pressable>

                {calendarConnected && (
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
  content: { padding: 16, gap: 10 },

  sectionHeader: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    marginTop: 8,
    marginBottom: 2,
  },
  sectionRule: { flex: 1, height: 1, backgroundColor: Colors.border },
  sectionTitle: {
    fontSize: 12,
    fontWeight: "600",
    color: Colors.foregroundMuted,
    textTransform: "uppercase",
    letterSpacing: 0.5,
  },

  intro: {
    fontSize: 13,
    color: Colors.foregroundMuted,
    lineHeight: 18,
    marginBottom: 4,
  },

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
  actionBtnTextDestructive: {
    fontSize: 12,
    fontWeight: "600",
    color: Colors.error,
  },
});
