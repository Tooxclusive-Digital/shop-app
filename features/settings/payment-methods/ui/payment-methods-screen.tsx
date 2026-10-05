import { useCallback, useState } from "react";
import {
  View,
  Text,
  Image,
  Pressable,
  StyleSheet,
  RefreshControl,
  Alert,
  Platform,
  Linking,
} from "react-native";
import { Toggle } from "@/shared/ui/toggle";
import { SafeAreaView } from "react-native-safe-area-context";
import { Feather, FontAwesome } from "@expo/vector-icons";
import { HeaderWash } from "@/shared/ui/header-wash";
import { useAuthPermissions } from "@/shared/hooks/use-auth-permissions";
import { usePaymentMethodPermissions } from "@/features/billing/hooks/use-payment-method-permissions";
import { useContentWidth } from "@/shared/ui/content-container";
import { WashHeader } from "@/shared/ui/wash-header";
import { Colors } from "@/shared/constants/colors";
import { SkeletonList, SkeletonListRow } from "@/shared/ui/skeleton";
import { useStoreScope } from "@/shared/providers/store-scope-provider";
import {
  PAYMENT_METHODS,
  type PaymentMethodConfigDef,
} from "../config/payment-methods.config";
import { PaymentMethodType } from "../types/payment-method.type";
import type { StorePaymentMethodRow } from "../types/payment-method.type";
import {
  useGetPaymentMethods,
  useTogglePaymentMethod,
  useUpsertGatewayConfig,
  useUpsertBankTransferConfig,
  useUpsertWhatsAppConfig,
  getPaymentMethodErrorMessage,
} from "../hooks/use-payment-methods";
import { SegmentedTabs, type SegmentedTab } from "@/shared/ui/segmented-tabs";
import { PaymentMethodConfigSheet } from "./payment-method-config-sheet";
import { InternationalPaymentsCard } from "./international-payments-card";
import { PaystackCard } from "./paystack-card";
import { KeyboardAwareScrollView } from "@/shared/ui/keyboard-aware-scroll-view";

type MethodTab = "manual" | "online" | "international";

// Mirrors the config's own `category` split, so a method lands on the
// right tab purely from its definition — no second list to keep in sync.
const TABS: SegmentedTab<MethodTab>[] = [
  { label: "Manual", value: "manual" },
  { label: "Online", value: "online" },
  { label: "International", value: "international" },
];

// ── Card ──────────────────────────────────────────────────────────────────────

function MethodCard({
  def,
  row,
  onToggle,
  onOpenSettings,
  toggling,
  canWrite,
}: {
  def: PaymentMethodConfigDef;
  row?: StorePaymentMethodRow;
  onToggle: (value: boolean) => void;
  onOpenSettings: () => void;
  toggling?: boolean;
  canWrite: boolean;
}) {
  const comingSoon = !!def.comingSoon;
  const isEnabled = comingSoon ? false : (row?.isEnabled ?? false);
  const isConnected = row?.status === "connected";
  const whatsappPhone =
    def.method === PaymentMethodType.whatsapp
      ? (row?.config?.phoneNumber ?? "")
      : "";
  const canTestWhatsApp = !!whatsappPhone;
  // WhatsApp can't be turned on until a number has been saved — but Settings
  // must stay open regardless, otherwise there'd be no way to save one.
  const isWhatsApp = def.method === PaymentMethodType.whatsapp;
  const canToggle = !comingSoon && canWrite && (isWhatsApp ? !!whatsappPhone : true);
  const settingsLocked = isWhatsApp ? false : !isEnabled;
  const hasSettings = !comingSoon && def.hasSettings;

  return (
    <View
      style={[
        styles.card,
        isConnected && styles.cardConnected,
        comingSoon && styles.cardComingSoon,
      ]}
    >
      <View style={styles.cardTop}>
        <View style={styles.cardIconWrap}>
          {def.iconUrl ? (
            <Image
              source={{ uri: def.iconUrl }}
              style={styles.cardIconImage}
              resizeMode="contain"
            />
          ) : def.brandIcon ? (
            <FontAwesome
              name={def.brandIcon.name as any}
              size={28}
              color={def.brandIcon.color}
            />
          ) : (
            <Feather name={def.icon as any} size={26} color={Colors.primary} />
          )}
        </View>

        <View style={styles.cardInfo}>
          <Text style={styles.cardName} numberOfLines={1}>
            {def.label}
          </Text>

          {/* A dot rather than a pill: three states read faster as a
              colour than as three different words, and the label no
              longer has to share its line with a badge that wrapped. */}
          <View style={styles.statusRow}>
            <View
              style={[
                styles.statusDot,
                comingSoon
                  ? styles.statusDotMuted
                  : isConnected
                    ? styles.statusDotConnected
                    : isEnabled
                      ? styles.statusDotPending
                      : styles.statusDotMuted,
              ]}
            />
            <Text style={styles.statusText}>
              {comingSoon
                ? "Coming soon"
                : isConnected
                  ? "Connected"
                  : isEnabled
                    ? "Needs setup"
                    : "Off"}
            </Text>
          </View>
          {def.description && (
            <Text style={styles.cardDescription} numberOfLines={2}>
              {def.description}
            </Text>
          )}
          {row?.lastError && (
            <Text style={styles.cardError} numberOfLines={2}>
              {row.lastError}
            </Text>
          )}
        </View>

        <Toggle
          value={isEnabled}
          onValueChange={onToggle}
          disabled={toggling || !canToggle}
          thumbColor={
            Platform.OS === "android"
              ? isEnabled
                ? Colors.primary
                : "#f4f3f4"
              : undefined
          }
          ios_backgroundColor={Colors.border}
        />
      </View>

      {comingSoon ? (
        <View style={styles.actionsRow}>
          <Text style={styles.settingsBtnTextDisabled}>Not available yet</Text>
        </View>
      ) : (
        (hasSettings || canTestWhatsApp) && (
          <View style={styles.actionsRow}>
            {hasSettings && (
              <Pressable
                style={[
                  styles.settingsBtn,
                  settingsLocked && styles.settingsBtnDisabled,
                ]}
                onPress={onOpenSettings}
                disabled={settingsLocked}
              >
                <Feather
                  name="settings"
                  size={14}
                  color={settingsLocked ? Colors.placeholder : Colors.foreground}
                />
                <Text
                  style={[
                    styles.settingsBtnText,
                    settingsLocked && styles.settingsBtnTextDisabled,
                  ]}
                >
                  Settings
                </Text>
              </Pressable>
            )}
            {canTestWhatsApp && (
              <Pressable
                style={styles.settingsBtn}
                onPress={() =>
                  Linking.openURL(
                    `https://wa.me/${whatsappPhone.replace(/[^0-9]/g, "")}`,
                  )
                }
              >
                <FontAwesome name="whatsapp" size={14} color="#25d366" />
                <Text style={styles.settingsBtnText}>Test number</Text>
              </Pressable>
            )}
          </View>
        )
      )}
    </View>
  );
}

// ── Screen ────────────────────────────────────────────────────────────────────

export function PaymentMethodsScreen() {
  const contentWidth = useContentWidth();
  const { permissions } = useAuthPermissions();
  const { canWrite } = usePaymentMethodPermissions(permissions);
  const { activeStoreId } = useStoreScope();
  const {
    data: rows = [],
    isLoading,
    refetch,
  } = useGetPaymentMethods(activeStoreId);
  const { mutateAsync: toggle } = useTogglePaymentMethod();
  const [togglingKey, setTogglingKey] = useState<string | null>(null);
  const { mutateAsync: upsertGateway, isPending: savingGateway } =
    useUpsertGatewayConfig();
  const { mutateAsync: upsertBankTransfer, isPending: savingBankTransfer } =
    useUpsertBankTransferConfig();
  const { mutateAsync: upsertWhatsApp, isPending: savingWhatsApp } =
    useUpsertWhatsAppConfig();

  const [refreshing, setRefreshing] = useState(false);
  const [sheetDef, setSheetDef] = useState<PaymentMethodConfigDef | null>(null);
  const [tab, setTab] = useState<MethodTab>("manual");

  const findRow = (def: PaymentMethodConfigDef) =>
    rows.find(
      (r) =>
        r.method === def.method &&
        (r.provider ?? null) === (def.provider ?? null),
    );

  const onRefresh = useCallback(async () => {
    setRefreshing(true);
    await refetch();
    setRefreshing(false);
  }, [refetch]);

  const handleToggle = async (def: PaymentMethodConfigDef, value: boolean) => {
    setTogglingKey(def.key);
    try {
      await toggle({
        method: def.method,
        provider: def.provider ?? undefined,
        enabled: value,
      });
    } catch (e: any) {
      Alert.alert("Error", getPaymentMethodErrorMessage(e));
    } finally {
      setTogglingKey(null);
    }
  };

  const handleSaveConfig = async (
    def: PaymentMethodConfigDef,
    config: Record<string, any>,
  ) => {
    try {
      if (def.method === "bank_transfer") {
        await upsertBankTransfer({ enabled: true, config });
      } else if (def.method === PaymentMethodType.whatsapp) {
        await upsertWhatsApp({ enabled: true, config });
      } else if (def.provider) {
        await upsertGateway({ provider: def.provider, enabled: true, config });
      }
    } catch (e: any) {
      throw new Error(getPaymentMethodErrorMessage(e));
    }
  };

  const visibleMethods = PAYMENT_METHODS.filter((m) => m.category === tab);

  const sheetRow = sheetDef ? findRow(sheetDef) : null;

  return (
    <SafeAreaView style={styles.safe} edges={["top"]}>
      <HeaderWash />
      {/* Capped column: title bar + content share one width; wash stays full-bleed */}
      <View style={[styles.contentColumn, contentWidth]}>
        <WashHeader title="Payment Methods" />

        <View style={styles.tabsWrapper}>
          <SegmentedTabs tabs={TABS} value={tab} onChange={setTab} />
        </View>

        {isLoading ? (
          <SkeletonList
            count={5}
            RowComponent={() => <SkeletonListRow lines={2} />}
          />
        ) : (
          <KeyboardAwareScrollView
            contentContainerStyle={styles.content}
            showsVerticalScrollIndicator={false}
            refreshControl={
              <RefreshControl
                refreshing={refreshing}
                onRefresh={onRefresh}
                tintColor={Colors.primary}
              />
            }
          >
            <View style={styles.cardsGroup}>
              {visibleMethods.map((def) => {
                const methodCard = (
                  <MethodCard
                    key={def.key}
                    def={def}
                    row={findRow(def)}
                    toggling={togglingKey === def.key}
                    onToggle={(v) => handleToggle(def, v)}
                    onOpenSettings={() => setSheetDef(def)}
                    canWrite={canWrite}
                  />
                );

                // SalesCenta's international payments: nothing to connect or
                // toggle, so a status card instead of the usual toggle.
                if (def.international) {
                  return <InternationalPaymentsCard key={def.key} def={def} />;
                }

                // Paystack shows one of two cards depending on plan:
                // Enterprise pastes its own keys, everyone else picks a
                // payout account and settles through our integration.
                if (def.planDependent) {
                  return (
                    <PaystackCard
                      key={def.key}
                      def={def}
                      row={findRow(def)}
                      toggling={togglingKey === def.key}
                      onToggle={(v) => handleToggle(def, v)}
                      onOpenSettings={() => setSheetDef(def)}
                      canWrite={canWrite}
                      renderKeysCard={() => methodCard}
                    />
                  );
                }

                return methodCard;
              })}
            </View>

            <View style={{ height: 40 }} />
          </KeyboardAwareScrollView>
        )}

        <PaymentMethodConfigSheet
          open={!!sheetDef}
          onClose={() => setSheetDef(null)}
          methodDef={sheetDef}
          row={sheetRow ?? null}
          isSubmitting={savingGateway || savingBankTransfer || savingWhatsApp}
          onSubmit={(config) => {
            if (!sheetDef) return Promise.resolve();
            return handleSaveConfig(sheetDef, config);
          }}
        />
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  contentColumn: { flex: 1 },
  safe: { flex: 1, backgroundColor: Colors.background },
  content: { padding: 16, gap: 8 },
  tabsWrapper: { paddingTop: 10, paddingBottom: 10, paddingHorizontal: 16 },
  cardsGroup: { gap: 10, marginBottom: 12 },

  card: {
    backgroundColor: Colors.card,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: Colors.border,
    padding: 14,
  },
  // A connected method is the one a merchant is looking for in a list of
  // eight, so it carries a border rather than sitting identical to the
  // rest.
  cardConnected: { borderColor: Colors.success },
  cardComingSoon: { opacity: 0.7 },
  cardTop: { flexDirection: "row", alignItems: "flex-start", gap: 12 },
  // A tile rather than a bare logo: the brand marks vary wildly in
  // shape and weight, and a consistent container is what makes a column
  // of them read as one list.
  cardIconWrap: {
    width: 44,
    height: 44,
    borderRadius: 12,
    backgroundColor: Colors.muted,
    borderWidth: 1,
    borderColor: Colors.borderFaint,
    alignItems: "center",
    justifyContent: "center",
    overflow: "hidden",
  },
  cardIconImage: { width: 30, height: 30 },
  cardInfo: { flex: 1, minWidth: 0, gap: 4 },
  cardName: { fontSize: 15, fontWeight: "700", color: Colors.foreground },
  cardDescription: {
    fontSize: 12,
    color: Colors.placeholder,
    lineHeight: 17,
    marginTop: 2,
  },
  cardError: { fontSize: 11, color: Colors.error, lineHeight: 15 },

  statusRow: { flexDirection: "row", alignItems: "center", gap: 6 },
  statusDot: { width: 7, height: 7, borderRadius: 4 },
  statusDotConnected: { backgroundColor: Colors.success },
  // Enabled but not connected: the merchant has switched it on and still
  // owes it credentials, which is worth distinguishing from simply off.
  statusDotPending: { backgroundColor: Colors.warning },
  statusDotMuted: { backgroundColor: Colors.border },
  statusText: { fontSize: 11, fontWeight: "600", color: Colors.foregroundMuted },

  actionsRow: {
    flexDirection: "row",
    gap: 8,
    marginTop: 12,
    paddingTop: 12,
    borderTopWidth: 1,
    borderTopColor: Colors.borderFaint,
  },
  settingsBtn: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    alignSelf: "flex-start",
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: Colors.border,
    backgroundColor: Colors.muted,
  },
  settingsBtnDisabled: { opacity: 0.5 },
  settingsBtnText: {
    fontSize: 14,
    fontWeight: "600",
    color: Colors.foreground,
  },
  settingsBtnTextDisabled: { color: Colors.placeholder },
});
