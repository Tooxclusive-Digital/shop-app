import { usePersonLocations } from "@/shared/hooks/use-person-locations";
import { useOneLocation } from "@/shared/hooks/use-one-location";
import {
  View,
  Text,
  Pressable,
  StyleSheet,
  ScrollView,
  TextInput,
  ActivityIndicator,
} from "react-native";
import { useState } from "react";
import { Feather } from "@expo/vector-icons";
import { useQuery } from "@tanstack/react-query";
import useAxiosAuth from "@/shared/hooks/use-axios-auth";
import { useAuthStore } from "@/shared/store/auth-store";
import { useStoreScope } from "@/shared/providers/store-scope-provider";
import { Colors } from "@/shared/constants/colors";
import { SafeAreaView } from "react-native-safe-area-context";
import { router } from "expo-router";
import { useContentWidth } from "@/shared/ui/content-container";
import { WashHeader } from "@/shared/ui/wash-header";
import { BottomActionBar } from "@/shared/ui/bottom-action-bar";
import { useGetQuote, useConvertQuoteToOrder } from "../hooks/use-quotes";import { getApiErrorMessage } from "@/shared/api/get-api-error-message";
import { useCustomerSearch } from "../../orders/hooks/use-customer-search";
import { useMySubscription } from "@/features/subscriptions/hooks/use-my-subscription";
import { isEnterprisePlan } from "@/features/subscriptions/config/plan-features.map";
import { useGetCustomerDetail } from "@/features/customers/hooks/use-customers";
import { customerOrderAddresses } from "@/features/orders/lib/customer-order-addresses";
import {
  DeliveryMethodChoices,
  PickupLocationChoices,
} from "@/features/orders/ui/delivery-method-choices";
import type { OrderDeliveryMethod } from "@/features/orders/lib/order-delivery";
import { useFormatMoney } from "@/shared/hooks/use-format-money";
import {
  CHANNEL_OPTIONS,
  ChannelIconView,
  type ChannelValue,
} from "@/features/orders/config/channel-options";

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

/**
 * Create an order from a quote, on its own page (it was a tall sheet):
 * where it ships from, the channel, Stock First or Payment First on
 * Enterprise, the customer (the quote's own to start) and whether to
 * invoice straight away. Creating it opens the new order.
 */
export function ConvertQuoteScreen({ quoteId }: { quoteId: string }) {
  const contentWidth = useContentWidth();
  const { data: quote } = useGetQuote(quoteId);
  const convertMut = useConvertQuoteToOrder();
  // A page has nothing to open or close; the queries below ran only
  // while the sheet was open.
  const open = true;
  const onConvert = async (values: any) => {
    const res = await convertMut.mutateAsync({ quoteId, payload: values });
    router.replace(`/(screens)/orders/${res.orderId}` as any);
  };
  const { activeStoreId, activeStoreCurrency } = useStoreScope();
  // One location in the business: it's picked for them and goes unsaid
  // (docs/simple-by-default).
  const oneLocation = useOneLocation();
  const axios = useAxiosAuth();
  const { session } = useAuthStore();

  // The same channels as New order and admin's convert modal; Walk-in
  // ("manual") to start.
  const [channel, setChannel] = useState<ChannelValue>("manual");
  const [fulfillmentModel, setFulfillmentModel] = useState<
    "payment_first" | "stock_first"
  >("payment_first");
  // Null until picked: the order starts where the person is working.
  const [pickedLocationId, setLocationId] = useState<string | null>(null);
  const [skipDraft, setSkipDraft] = useState(false);
  // Undefined until someone picks: the quote's own customer to start.
  const [pickedCustomerId, setCustomerId] = useState<
    string | null | undefined
  >(undefined);
  const customerId =
    pickedCustomerId === undefined
      ? (quote?.customerId ?? null)
      : pickedCustomerId;
  const [customerPickerOpen, setCustomerPickerOpen] = useState(false);
  // How it reaches the customer (admin #256). Until someone picks, a
  // delivery fee or a customer with a saved address suggests Delivery.
  const [pickedDelivery, setPickedDelivery] =
    useState<OrderDeliveryMethod | null>(null);
  const [pickupLocationId, setPickupLocationId] = useState<string | null>(
    null,
  );
  const { money } = useFormatMoney();
  const [moreOpen, setMoreOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const {
    data: customers = [],
    isLoading: customersLoading,
    search: customerSearch,
    setSearch: setCustomerSearch,
  } = useCustomerSearch(open ? activeStoreId : null);

  const { data: storeLocationList = [] } = useQuery({
    queryKey: ["store-locations", activeStoreId],
    enabled: !!session?.backendTokens?.accessToken && !!activeStoreId && open,
    queryFn: async () => {
      const res = await axios.get(`/api/inventory/locations`, {
        params: { storeId: activeStoreId },
      });
      const raw = (res.data.data ?? res.data) as {
        id: string;
        name: string;
        isActive: boolean;
      }[];
      return raw
        .filter((l) => l.isActive)
        .map((l) => ({ locationId: l.id, name: l.name }));
    },
  });

  // Only where this person works (docs/location-access).
  const {
    mine: locations,
    preferredId,
    showPicker: pickLocation,
  } = usePersonLocations(storeLocationList, (l) => l.locationId, {
    // Shops only where the store has them (admin #242).
    selling: true,
  });
  const locationId = locations.some((l) => l.locationId === pickedLocationId)
    ? pickedLocationId
    : preferredId;


  // Payment First runs through dispatch, which only Enterprise has. Every
  // other plan converts to Stock First, as admin's convert modal; the
  // choice below shows only on Enterprise.
  const { data: subscription } = useMySubscription();
  const isCustomPlan = isEnterprisePlan(subscription?.plan?.name);
  const orderModel = isCustomPlan ? fulfillmentModel : "stock_first";

  // The customer's saved addresses go on the order, as admin's convert
  // and New order do: without them the order had a customer but no
  // address to deliver or bill to.
  const { data: customerDetail } = useGetCustomerDetail(
    open ? (customerId ?? null) : null,
  );

  // The quote's delivery fee (whole units, despite the name) makes it a
  // delivery.
  const deliveryFee = Number(quote?.shippingMinor ?? 0);
  const hasFee = deliveryFee > 0;
  const hasAddress = !!(customerId && customerDetail?.addresses?.length);
  const deliveryMethodType: OrderDeliveryMethod | null = hasFee
    ? "shipping"
    : (pickedDelivery ?? (hasAddress ? "shipping" : null));

  const handleConvert = async () => {
    if (!locationId) {
      setError("Please select a location");
      return;
    }
    if (!deliveryMethodType) {
      setError("Choose how the order reaches the customer");
      return;
    }
    if (deliveryMethodType === "pickup" && !pickupLocationId) {
      setError("Choose a pickup location");
      return;
    }
    setError(null);
    setLoading(true);
    try {
      await onConvert({
        channel,
        currency: activeStoreCurrency,
        originInventoryLocationId: locationId,
        fulfillmentModel: orderModel,
        skipDraft,
        customerId,
        ...customerOrderAddresses(customerId ? customerDetail : null),
        deliveryMethodType,
        pickupLocationId:
          deliveryMethodType === "pickup" ? pickupLocationId : null,
      });
    } catch (e: any) {
      setError(getApiErrorMessage(e) ?? "Could not convert quote — please try again.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <SafeAreaView style={styles.safe} edges={["top"]}>
      <View style={[styles.column, contentWidth]}>
        <WashHeader title="Create order" />
        <ScrollView style={styles.body} showsVerticalScrollIndicator={false}>
          {/* Customer (optional) */}
          <Text style={styles.label}>Customer (optional)</Text>
          <Pressable
            style={styles.moreToggle}
            onPress={() => setCustomerPickerOpen((v) => !v)}
          >
            <Text style={styles.moreToggleText} numberOfLines={1}>
              {customerId
                ? (() => {
                    const c = customers.find((x) => x.id === customerId);
                    if (!c) return "Selected customer";
                    const name = [c.firstName, c.lastName]
                      .filter(Boolean)
                      .join(" ");
                    return name || c.email;
                  })()
                : "No customer selected"}
            </Text>
            <Feather
              name={customerPickerOpen ? "chevron-up" : "chevron-down"}
              size={18}
              color={Colors.placeholder}
            />
          </Pressable>

          {customerPickerOpen && (
            <View style={styles.customerPicker}>
              <View style={styles.searchBox}>
                <Feather name="search" size={16} color={Colors.placeholder} />
                <TextInput
                  style={styles.searchInput}
                  placeholder="Search by name or email..."
                  placeholderTextColor={Colors.placeholder}
                  value={customerSearch}
                  onChangeText={setCustomerSearch}
                  autoCapitalize="none"
                  autoCorrect={false}
                />
                {customersLoading && (
                  <ActivityIndicator size="small" color={Colors.primary} />
                )}
              </View>

              {!!customerId && (
                <Pressable
                  style={styles.clearCustomerRow}
                  onPress={() => setCustomerId(null)}
                >
                  <Feather name="x-circle" size={14} color={Colors.error} />
                  <Text style={styles.clearCustomerText}>
                    Clear selected customer
                  </Text>
                </Pressable>
              )}

              <View style={styles.modelGroup}>
                {customers.map((c) => {
                  const isSelected = customerId === c.id;
                  const name =
                    [c.firstName, c.lastName].filter(Boolean).join(" ") ||
                    "—";
                  return (
                    <Pressable
                      key={c.id}
                      style={[
                        styles.modelOption,
                        isSelected && styles.modelOptionActive,
                      ]}
                      onPress={() => {
                        setCustomerId(c.id);
                        setCustomerPickerOpen(false);
                      }}
                    >
                      <View style={styles.modelRow}>
                        <View>
                          <Text
                            style={[
                              styles.modelLabel,
                              isSelected && styles.modelLabelActive,
                            ]}
                          >
                            {name}
                          </Text>
                          <Text style={styles.modelDesc}>{c.email}</Text>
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
                })}
                {!customersLoading && customers.length === 0 && (
                  <Text style={styles.emptyText}>No customers found.</Text>
                )}
              </View>
            </View>
          )}

          {/* How it reaches the customer, right after who it's for, as
              admin's convert (#256). */}
          <Text style={styles.label}>Delivery</Text>
          <DeliveryMethodChoices
            value={deliveryMethodType}
            onChange={(v) => {
              setPickedDelivery(v);
              setError(null);
            }}
            onlyDelivery={hasFee}
          />
          {hasFee ? (
            <Text style={styles.deliveryNote}>
              This quote&apos;s {money(deliveryFee)} delivery fee makes it a
              delivery.
            </Text>
          ) : null}
          {deliveryMethodType === "pickup" ? (
            <>
              <Text style={styles.label}>Pickup location</Text>
              <PickupLocationChoices
                value={pickupLocationId}
                onChange={(id) => {
                  setPickupLocationId(id);
                  setError(null);
                }}
              />
            </>
          ) : null}

          {/* Sales channel: the grid New order and admin's convert use */}
          <Text style={styles.label}>Sales channel</Text>
          <View style={styles.optionRow}>
            {CHANNEL_OPTIONS.map((opt) => {
              const selected = channel === opt.value;
              return (
                <Pressable
                  key={opt.value}
                  style={[styles.chip, selected && styles.chipActive]}
                  onPress={() => setChannel(opt.value)}
                >
                  <ChannelIconView icon={opt.icon} size={14} />
                  <Text
                    style={[styles.chipText, selected && styles.chipTextActive]}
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
              {oneLocation
                ? ""
                : (locations.find((l) => l.locationId === locationId)?.name ??
                  "")}
            </Text>
            <Feather
              name={moreOpen ? "chevron-up" : "chevron-down"}
              size={18}
              color={Colors.placeholder}
            />
          </Pressable>

          {moreOpen && (
          <>
          {/* Fulfillment model: Enterprise only (dispatch) */}
          {isCustomPlan && (
          <>
          <Text style={styles.label}>How the order is fulfilled</Text>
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
                      fulfillmentModel === m.value && styles.modelLabelActive,
                    ]}
                  >
                    {m.label}
                  </Text>
                  {fulfillmentModel === m.value && (
                    <Feather name="check-circle"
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

          {/* Location; with one, only a problem is worth saying */}
          {(!oneLocation || locations.length === 0) && (
            <Text style={styles.label}>Fulfil from location</Text>
          )}
          <View style={styles.modelGroup}>
            {locations.length === 0 ? (
              <Text style={styles.emptyText}>
                {storeLocationList.length === 0
                  ? "No locations found."
                  : "You don't work at any location in this store."}
              </Text>
            ) : oneLocation ? null : !pickLocation ? (
              <Text style={styles.emptyText}>{locations[0].name}</Text>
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
                      <Text
                        style={[
                          styles.modelLabel,
                          isSelected && styles.modelLabelActive,
                        ]}
                      >
                        {loc.name}
                      </Text>
                      {isSelected && (
                        <Feather name="check-circle"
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

          <View style={{ height: 20 }} />
        </ScrollView>

        <BottomActionBar
          primary={{
            label: "Create order",
            onPress: handleConvert,
            loading,
          }}
        />
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: Colors.background },
  column: { flex: 1 },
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
  },
  header: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    padding: 16,
    borderBottomWidth: 1,
    borderBottomColor: Colors.borderFaint,
  },
  title: { fontSize: 17, fontWeight: "600", color: Colors.foreground },
  body: { flex: 1, paddingHorizontal: 16, paddingTop: 4 },
  label: {
    fontSize: 12,
    fontWeight: "600",
    color: Colors.placeholder,
    marginBottom: 8,
    marginTop: 16,
  },
  optionRow: { flexDirection: "row", flexWrap: "wrap", gap: 6 },
  deliveryNote: { fontSize: 12, color: Colors.placeholder, marginTop: 8 },
  chip: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    paddingHorizontal: 10,
    height: 32,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  chipActive: {
    borderColor: Colors.primary,
    backgroundColor: Colors.primaryLight,
  },
  chipText: { fontSize: 12.5, color: Colors.foreground },
  chipTextActive: { color: Colors.primary, fontWeight: "600" },
  modelGroup: { gap: 8 },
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
  modelLabel: {
    fontSize: 14,
    fontWeight: "600",
    color: Colors.foregroundMuted,
  },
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
  emptyText: { fontSize: 13, color: Colors.placeholder, padding: 8 },
  customerPicker: { marginTop: 10, gap: 10 },
  searchBox: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: Colors.muted,
    borderRadius: 12,
    paddingHorizontal: 12,
    height: 44,
    gap: 8,
  },
  searchInput: { flex: 1, fontSize: 14, color: Colors.foreground },
  clearCustomerRow: { flexDirection: "row", alignItems: "center", gap: 6 },
  clearCustomerText: { fontSize: 12, color: Colors.error, fontWeight: "600" },
});
