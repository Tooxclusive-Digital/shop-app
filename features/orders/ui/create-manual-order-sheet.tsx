import {
  View,
  Text,
  Pressable,
  ScrollView,
  StyleSheet,
  Image,
} from "react-native";
import { useState } from "react";
import { router } from "expo-router";
import { Feather, FontAwesome5 } from "@expo/vector-icons";
import { useStoreScope } from "@/shared/providers/store-scope-provider";
import { useManualOrders } from "../hooks/use-manual-orders";
import { useAuthStore } from "@/shared/store/auth-store";
import useAxiosAuth from "@/shared/hooks/use-axios-auth";
import { useQuery } from "@tanstack/react-query";
import { Button } from "@/shared/ui/button";
import { Colors } from "@/shared/constants/colors";
import { useMySubscription } from "@/features/subscriptions/hooks/use-my-subscription";
import { isEnterprisePlan } from "@/features/subscriptions/config/plan-features.map";
import { SheetModal } from "@/shared/ui/sheet-modal";
import { getApiErrorMessage } from "@/shared/api/get-api-error-message";

type ChannelValue =
  | "manual"
  | "whatsapp"
  | "instagram"
  | "facebook"
  | "tiktok"
  | "chowdeck"
  | "glovo"
  | "jumia"
  | "konga"
  | "amazon";

type ChannelIcon =
  | { type: "ionicon"; name: string; color: string }
  | { type: "fa5"; name: string; color: string }
  | { type: "image"; uri: string }
  | { type: "badge"; letter: string; bg: string };

type ChannelOption = {
  value: ChannelValue;
  label: string;
  icon: ChannelIcon;
};

const CHANNEL_OPTIONS: ChannelOption[] = [
  {
    value: "manual",
    label: "Walk-in",
    icon: { type: "ionicon", name: "shopping-bag", color: "#6366f1" },
  },
  {
    value: "whatsapp",
    label: "WhatsApp",
    icon: { type: "fa5", name: "whatsapp", color: "#25d366" },
  },
  {
    value: "instagram",
    label: "Instagram",
    icon: { type: "fa5", name: "instagram", color: "#e1306c" },
  },
  {
    value: "facebook",
    label: "Facebook",
    icon: { type: "fa5", name: "facebook", color: "#1877f2" },
  },
  {
    value: "tiktok",
    label: "TikTok",
    icon: {
      type: "image",
      uri: "https://centa-hr.s3.eu-west-3.amazonaws.com/companies/019b40f4-a8f1-7b26-84d0-45069767fa8c/stores/019b40f5-7fce-7d21-b580-8724aa347d2b/media/files/tmp/019f1edf-5275-7010-b00c-c1a2c8e8ae8d-tiktok_3621450.png",
    },
  },
  {
    value: "chowdeck",
    label: "Chowdeck",
    icon: {
      type: "image",
      uri: "https://centa-hr.s3.eu-west-3.amazonaws.com/companies/019b40f4-a8f1-7b26-84d0-45069767fa8c/stores/019b40f5-7fce-7d21-b580-8724aa347d2b/media/files/tmp/019f1edf-f372-70b0-9589-593ac589e774-PMuBVFDy_400x400-removebg-preview.png",
    },
  },
  {
    value: "glovo",
    label: "Glovo",
    icon: {
      type: "image",
      uri: "https://centa-hr.s3.eu-west-3.amazonaws.com/companies/019b40f4-a8f1-7b26-84d0-45069767fa8c/stores/019b40f5-7fce-7d21-b580-8724aa347d2b/media/files/tmp/019f1ee1-1c01-77a3-bf28-ad7e2b3d8718-79e17f236280471.Y3JvcCwxMjczLDk5NSwyNzQsMA-removebg-preview.png",
    },
  },
  {
    value: "jumia",
    label: "Jumia",
    icon: {
      type: "image",
      uri: "https://centa-hr.s3.eu-west-3.amazonaws.com/companies/019b40f4-a8f1-7b26-84d0-45069767fa8c/stores/019b40f5-7fce-7d21-b580-8724aa347d2b/media/files/tmp/019f1ee0-1a58-7105-842c-c45a1b0e3a87-Jumia_Group-Logo.png",
    },
  },
  {
    value: "konga",
    label: "Konga",
    icon: {
      type: "image",
      uri: "https://centa-hr.s3.eu-west-3.amazonaws.com/companies/019b40f4-a8f1-7b26-84d0-45069767fa8c/stores/019b40f5-7fce-7d21-b580-8724aa347d2b/media/files/tmp/019f1ee0-794d-7810-8c6a-52738dd9c9ca-Konga-Logo-1000-x-700-removebg-preview.png",
    },
  },
  {
    value: "amazon",
    label: "Amazon",
    icon: { type: "fa5", name: "amazon", color: "#ff9900" },
  },
];

function ChannelIconView({
  icon,
  selected,
}: {
  icon: ChannelIcon;
  selected: boolean;
}) {
  if (icon.type === "ionicon") {
    return <Feather name={icon.name as any} size={26} color={icon.color} />;
  }
  if (icon.type === "fa5") {
    return <FontAwesome5 name={icon.name} size={24} color={icon.color} />;
  }
  if (icon.type === "image") {
    return (
      <Image
        source={{ uri: icon.uri }}
        style={styles.channelImage}
        resizeMode="contain"
      />
    );
  }
  return (
    <View style={[styles.badge, { backgroundColor: icon.bg }]}>
      <Text style={styles.badgeLetter}>{icon.letter}</Text>
    </View>
  );
}

const FULFILLMENT_MODELS = [
  {
    label: "Payment First",
    value: "payment_first",
    desc: "Client pays first, then you fulfil.",
  },
  {
    label: "Stock First",
    value: "stock_first",
    desc: "Stock must be available before payment.",
  },
];

export function CreateManualOrderSheet({
  open,
  onClose,
}: {
  open: boolean;
  onClose: () => void;
}) {
  const { activeStoreId, activeStoreCurrency } = useStoreScope();
  const { session } = useAuthStore();
  const axios = useAxiosAuth();
  const { createManualOrder } = useManualOrders();
  const { data: mySubscription } = useMySubscription();
  const isCustomPlan = isEnterprisePlan(mySubscription?.plan?.name);

  const [channel, setChannel] = useState<ChannelValue>("manual");
  const [fulfillmentModel, setFulfillmentModel] = useState<
    "payment_first" | "stock_first"
  >("stock_first");
  const [locationId, setLocationId] = useState<string | null>(null);
  // Sensible defaults are pre-picked — most merchants never need these.
  const [moreOpen, setMoreOpen] = useState(false);
  const [skipDraft, setSkipDraft] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [locationSet, setLocationSet] = useState(false);

  const { data: locations = [] } = useQuery({
    queryKey: ["store-locations", activeStoreId],
    enabled: !!session?.backendTokens?.accessToken && !!activeStoreId && open,
    queryFn: async () => {
      const res = await axios.get(`/api/inventory/locations`, {
        params: { storeId: activeStoreId },
      });
      const raw = (res.data.data ?? res.data) as {
        id: string;
        name: string;
        type: string;
        isActive: boolean;
      }[];
      return raw
        .filter((l) => l.isActive)
        .map((l) => ({ locationId: l.id, name: l.name, type: l.type }));
    },
  });

  // Default to the first location once the list arrives. A render-time
  // set rather than an effect: it seeds one empty field from data that is
  // still loading, and the guard means it can never overwrite a choice
  // the merchant has already made.
  //
  // The reset-on-close effect this replaces is gone too — orders-screen
  // only mounts this while it is open, so React discards the state and
  // the next open starts clean.
  if (!locationSet && !locationId && locations.length > 0) {
    setLocationSet(true);
    setLocationId(locations[0].locationId);
  }

  const handleCreate = async () => {
    if (!locationId) {
      setError("Please select a location");
      return;
    }
    setError(null);
    try {
      const result = await createManualOrder.mutateAsync({
        storeId: activeStoreId,
        currency: activeStoreCurrency,
        channel,
        fulfillmentModel: isCustomPlan ? fulfillmentModel : "stock_first",
        originInventoryLocationId: locationId,
        skipDraft,
      });
      const orderId = result?.id ?? result?.data?.id;
      onClose();
      router.push(`/orders/${orderId}` as any);
    } catch (e: any) {
      setError(getApiErrorMessage(e) ?? "Could not create order — please try again.");
    }
  };

  return (
    <SheetModal
      visible={open}
      onClose={onClose}
      padded={false}
      showHandle={true}
      sheetStyle={{ maxHeight: "90%" }}
    >
<View style={styles.sheetHeader}>
          <Text style={styles.sheetTitle}>Create Order</Text>
          <Pressable onPress={onClose} hitSlop={8}>
            <Feather name="x" size={22} color={Colors.placeholder} />
          </Pressable>
        </View>

        <ScrollView showsVerticalScrollIndicator={false} style={styles.body}>
          {/* Sales Channel */}
          <Text style={styles.label}>Sales Channel</Text>
          <View style={styles.channelGrid}>
            {CHANNEL_OPTIONS.map((opt) => {
              const selected = channel === opt.value;
              return (
                <Pressable
                  key={opt.value}
                  style={[
                    styles.channelCell,
                    selected && styles.channelCellActive,
                  ]}
                  onPress={() => setChannel(opt.value)}
                >
                  <ChannelIconView icon={opt.icon} selected={selected} />
                  <Text
                    style={[
                      styles.channelLabel,
                      selected && styles.channelLabelActive,
                    ]}
                    numberOfLines={1}
                  >
                    {opt.label}
                  </Text>
                </Pressable>
              );
            })}
          </View>

          {/* More options: pre-defaulted plumbing most merchants never touch */}
          <Pressable
            style={styles.moreToggle}
            onPress={() => setMoreOpen((v) => !v)}
          >
            <Text style={styles.moreToggleText}>More options</Text>
            <Text style={styles.moreToggleSummary} numberOfLines={1}>
              {locations.find((l) => l.locationId === locationId)?.name ?? ""}
            </Text>
            <Feather
              name={moreOpen ? "chevron-up" : "chevron-down"}
              size={18}
              color={Colors.placeholder}
            />
          </Pressable>

          {moreOpen && (
          <>
          {/* Fulfillment model — Custom plan only */}
          {isCustomPlan && (
            <>
              <Text style={styles.label}>How orders are fulfilled</Text>
              <View style={styles.modelGroup}>
                {FULFILLMENT_MODELS.map((m) => (
                  <Pressable
                    key={m.value}
                    style={[
                      styles.modelOption,
                      fulfillmentModel === m.value && styles.modelOptionActive,
                    ]}
                    onPress={() => setFulfillmentModel(m.value as any)}
                  >
                    <View style={styles.modelRow}>
                      <Text
                        style={[
                          styles.modelLabel,
                          fulfillmentModel === m.value &&
                            styles.modelLabelActive,
                        ]}
                      >
                        {m.label}
                      </Text>
                      {fulfillmentModel === m.value && (
                        <Feather
                          name="check-circle"
                          size={16}
                          color={Colors.primary}
                        />
                      )}
                    </View>
                    <Text style={styles.modelDesc}>{m.desc}</Text>
                  </Pressable>
                ))}
              </View>
            </>
          )}

          {/* Location */}
          <Text style={styles.label}>Fulfil from location</Text>
          <View style={styles.locationGroup}>
            {locations.length === 0 ? (
              <Text style={styles.noLocations}>
                No locations found for this store.
              </Text>
            ) : (
              locations.map((loc) => {
                const isSelected = locationId === loc.locationId;
                return (
                  <Pressable
                    key={loc.locationId}
                    style={[
                      styles.modelOption,
                      isSelected && styles.modelOptionActive,
                    ]}
                    onPress={() => setLocationId(loc.locationId)}
                  >
                    <View style={styles.modelRow}>
                      <View>
                        <Text
                          style={[
                            styles.modelLabel,
                            isSelected && styles.modelLabelActive,
                          ]}
                        >
                          {loc.name}
                        </Text>
                        <Text style={styles.modelDesc}>{loc.type}</Text>
                      </View>
                      {isSelected && (
                        <Feather
                          name="check-circle"
                          size={16}
                          color={Colors.primary}
                        />
                      )}
                    </View>
                  </Pressable>
                );
              })
            )}
          </View>

          {/* Skip draft */}
          <Pressable
            style={styles.checkRow}
            onPress={() => setSkipDraft(!skipDraft)}
          >
            <View style={[styles.checkbox, skipDraft && styles.checkboxActive]}>
              {skipDraft && (
                <Feather name="check" size={12} color="#fff" />
              )}
            </View>
            <View style={styles.checkContent}>
              <Text style={styles.checkLabel}>Invoice straight away</Text>
              <Text style={styles.checkDesc}>
                Skip the draft stage and create the invoice immediately.
              </Text>
            </View>
          </Pressable>
          </>
          )}

          {error && (
            <View style={styles.errorBox}>
              <Text style={styles.errorText}>{error}</Text>
            </View>
          )}

          <Button
            onPress={handleCreate}
            loading={createManualOrder.isPending}
            style={styles.submitBtn}
          >
            Create Order
          </Button>

          <View style={{ height: 20 }} />
        </ScrollView>
      </SheetModal>
  );
}

const styles = StyleSheet.create({
  moreToggle: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    marginTop: 18,
    paddingVertical: 10,
    paddingHorizontal: 12,
    borderRadius: 10,
    backgroundColor: Colors.muted,
    borderWidth: 1,
    borderColor: Colors.borderFaint,
  },
  moreToggleText: {
    fontSize: 14,
    fontWeight: "600",
    color: Colors.foreground,
  },
  moreToggleSummary: {
    flex: 1,
    textAlign: "right",
    fontSize: 12,
    color: Colors.placeholder,
  },
  backdrop: { flex: 1, backgroundColor: Colors.black40 },
  sheet: {
    backgroundColor: Colors.card,
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    maxHeight: "90%",
  },
  handle: {
    width: 40,
    height: 4,
    backgroundColor: Colors.border,
    borderRadius: 2,
    alignSelf: "center",
    marginTop: 12,
    marginBottom: 4,
  },
  sheetHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 20,
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: Colors.borderFaint,
  },
  sheetTitle: { fontSize: 17, fontWeight: "600", color: Colors.foreground },
  body: { padding: 20 },
  label: {
    fontSize: 12,
    fontWeight: "600",
    color: Colors.placeholder,
    textTransform: "uppercase",
    marginBottom: 8,
    marginTop: 16,
  },
  channelGrid: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 8,
  },
  channelCell: {
    width: "23%",
    aspectRatio: 1,
    alignItems: "center",
    justifyContent: "center",
    borderRadius: 12,
    backgroundColor: Colors.card,
    gap: 6,
    padding: 10,
    borderWidth: 1,
    borderColor: Colors.border,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.06,
    shadowRadius: 3,
    elevation: 2,
  },
  channelCellActive: {
    backgroundColor: Colors.primaryLight,
    borderColor: Colors.primary,
    shadowOpacity: 0,
    elevation: 0,
  },
  channelLabel: {
    fontSize: 9,
    fontWeight: "600",
    color: Colors.placeholder,
    textAlign: "center",
  },
  channelLabelActive: { color: Colors.primary },
  channelImage: {
    width: 32,
    height: 32,
  },
  badge: {
    width: 32,
    height: 32,
    borderRadius: 8,
    alignItems: "center",
    justifyContent: "center",
  },
  badgeLetter: {
    fontSize: 11,
    fontWeight: "600",
    color: "#fff",
  },
  modelGroup: { gap: 8 },
  locationGroup: { gap: 8 },
  modelOption: {
    padding: 12,
    borderRadius: 12,
    backgroundColor: Colors.muted,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  modelOptionActive: {
    backgroundColor: Colors.primaryLight,
    borderColor: Colors.primary,
  },
  modelRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  modelLabel: { fontSize: 14, fontWeight: "600", color: Colors.foreground },
  modelLabelActive: { color: Colors.primary },
  modelDesc: { fontSize: 12, color: Colors.placeholder, marginTop: 4 },
  checkRow: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: 12,
    marginTop: 16,
    padding: 14,
    backgroundColor: Colors.muted,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  checkbox: {
    width: 20,
    height: 20,
    borderRadius: 6,
    borderWidth: 2,
    borderColor: Colors.border,
    alignItems: "center",
    justifyContent: "center",
  },
  checkboxActive: {
    backgroundColor: Colors.primary,
    borderColor: Colors.primary,
  },
  checkContent: { flex: 1 },
  checkLabel: { fontSize: 14, fontWeight: "600", color: Colors.foreground },
  checkDesc: { fontSize: 12, color: Colors.placeholder, marginTop: 2 },
  errorBox: {
    marginTop: 12,
    backgroundColor: Colors.errorLight,
    borderRadius: 10,
    padding: 12,
    borderWidth: 1,
    borderColor: "#fecaca",
  },
  errorText: { fontSize: 13, color: Colors.error },
  submitBtn: { marginTop: 20 },
  noLocations: { fontSize: 13, color: Colors.placeholder, padding: 12 },
});
