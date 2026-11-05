import {
  View,
  Text,
  Pressable,
  StyleSheet,
  TextInput,
  Image,
} from "react-native";
import { useMemo, useState } from "react";
import { router } from "expo-router";
import { SafeAreaView } from "react-native-safe-area-context";
import { Feather } from "@expo/vector-icons";
import { useQuery } from "@tanstack/react-query";
import { Colors } from "@/shared/constants/colors";
import { Button } from "@/shared/ui/button";
import { HeaderWash } from "@/shared/ui/header-wash";
import { WashHeader } from "@/shared/ui/wash-header";
import { useContentWidth } from "@/shared/ui/content-container";
import { KeyboardAwareScrollView } from "@/shared/ui/keyboard-aware-scroll-view";
import { useStoreScope } from "@/shared/providers/store-scope-provider";
import { useAuthStore } from "@/shared/store/auth-store";
import useAxiosAuth from "@/shared/hooks/use-axios-auth";
import { useFormatMoney } from "@/shared/hooks/use-format-money";
import { getApiErrorMessage } from "@/shared/api/get-api-error-message";
import { useMySubscription } from "@/features/subscriptions/hooks/use-my-subscription";
import { isEnterprisePlan } from "@/features/subscriptions/config/plan-features.map";
import { useGetCustomerDetail } from "@/features/customers/hooks/use-customers";
import { useManualOrders } from "../hooks/use-manual-orders";
import type { CustomerSearchRow } from "../hooks/use-customer-search";
import { customerOrderAddresses } from "../lib/customer-order-addresses";
import {
  CHANNEL_OPTIONS,
  ChannelIconView,
  type ChannelValue,
} from "../config/channel-options";
import { AddOrderItemSheet, type PickedVariant } from "./add-order-item-sheet";
import { OrderCustomItemSheet } from "./order-custom-item-sheet";
import { EditCustomerSheet } from "./edit-customer-sheet";

type ProductLine = {
  variantId: string;
  productName: string | null;
  title: string;
  sku: string | null;
  imageUrl: string | null;
  /** Stock at the location when picked; dropped if the location changes. */
  available?: number;
  quantity: number;
  /** As typed; the product's price to start with. */
  price: string;
  /** The product's own price, so an untouched line lets the backend price it. */
  listPrice: string;
};

type CustomLine = {
  key: string;
  name: string;
  quantity: number;
  price: string;
};

const variantLabel = (title?: string | null) =>
  title && title !== "Default Title" ? title : null;

function QtyStepper({
  value,
  onChange,
  name,
}: {
  value: number;
  onChange: (q: number) => void;
  name: string;
}) {
  return (
    <View style={styles.stepper}>
      <Pressable
        style={[styles.stepBtn, value <= 1 && styles.stepBtnDisabled]}
        disabled={value <= 1}
        onPress={() => onChange(value - 1)}
        accessibilityLabel={`One fewer ${name}`}
        hitSlop={4}
      >
        <Feather name="minus" size={14} color={Colors.foreground} />
      </Pressable>
      <Text style={styles.stepValue}>{value}</Text>
      <Pressable
        style={styles.stepBtn}
        onPress={() => onChange(value + 1)}
        accessibilityLabel={`One more ${name}`}
        hitSlop={4}
      >
        <Feather name="plus" size={14} color={Colors.foreground} />
      </Pressable>
    </View>
  );
}

function LineRow({
  name,
  detail,
  imageUrl,
  quantity,
  onQuantityChange,
  price,
  onPriceChange,
  currency,
  warning,
  onRemove,
}: {
  name: string;
  detail?: string | null;
  imageUrl?: string | null;
  quantity: number;
  onQuantityChange: (q: number) => void;
  price: string;
  onPriceChange: (p: string) => void;
  currency: string;
  warning?: string | null;
  onRemove: () => void;
}) {
  const { money } = useFormatMoney();
  return (
    <View style={styles.line}>
      <View style={styles.lineTop}>
        <View style={styles.thumb}>
          {imageUrl ? (
            <Image source={{ uri: imageUrl }} style={styles.thumbImage} />
          ) : (
            <Feather name="package" size={16} color={Colors.placeholder} />
          )}
        </View>
        <View style={styles.lineText}>
          <Text style={styles.lineName} numberOfLines={2}>
            {name}
          </Text>
          {!!detail && (
            <Text style={styles.lineDetail} numberOfLines={1}>
              {detail}
            </Text>
          )}
          {!!warning && <Text style={styles.lineWarning}>{warning}</Text>}
        </View>
        <Text style={styles.lineTotal}>
          {money((Number(price) || 0) * quantity, currency)}
        </Text>
      </View>
      <View style={styles.lineControls}>
        <QtyStepper value={quantity} onChange={onQuantityChange} name={name} />
        <View style={styles.priceBox}>
          <Text style={styles.priceCurrency}>{currency}</Text>
          <TextInput
            style={styles.priceInput}
            value={price}
            onChangeText={onPriceChange}
            keyboardType="decimal-pad"
            accessibilityLabel={`Price of ${name}`}
          />
        </View>
        <Pressable
          onPress={onRemove}
          hitSlop={8}
          accessibilityLabel={`Remove ${name}`}
          style={styles.removeBtn}
        >
          <Feather name="trash-2" size={16} color={Colors.error} />
        </Pressable>
      </View>
    </View>
  );
}

/**
 * Create a manual order with its items, as admin's New order page (#167,
 * #168): products picked with stock at the fulfilment location, custom
 * lines, the customer and the order's details, saved in one call
 * (POST /orders/manual with items, backend #208). It replaces a sheet that
 * made an empty order and left the items for later.
 */
export function NewOrderScreen() {
  const contentWidth = useContentWidth();
  const { activeStoreId, activeStoreCurrency } = useStoreScope();
  const { session } = useAuthStore();
  const axios = useAxiosAuth();
  const { money } = useFormatMoney();
  const { createManualOrder } = useManualOrders();
  const { data: mySubscription } = useMySubscription();
  const isCustomPlan = isEnterprisePlan(mySubscription?.plan?.name);
  const currency = activeStoreCurrency ?? "NGN";

  const [channel, setChannel] = useState<ChannelValue>("manual");
  const [fulfillmentModel, setFulfillmentModel] = useState<
    "payment_first" | "stock_first" | null
  >(null);
  const [locationId, setLocationId] = useState<string | null>(null);
  const [customer, setCustomer] = useState<CustomerSearchRow | null>(null);
  const [lines, setLines] = useState<ProductLine[]>([]);
  const [customLines, setCustomLines] = useState<CustomLine[]>([]);
  const [itemSheetOpen, setItemSheetOpen] = useState(false);
  const [customSheetOpen, setCustomSheetOpen] = useState(false);
  const [customerSheetOpen, setCustomerSheetOpen] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Enterprise starts on Payment First, as admin; everyone else is Stock
  // First.
  const model = isCustomPlan
    ? (fulfillmentModel ?? "payment_first")
    : "stock_first";

  const { data: locations = [] } = useQuery({
    queryKey: ["store-locations", activeStoreId],
    enabled: !!session?.backendTokens?.accessToken && !!activeStoreId,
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
  const origin =
    locations.find((l) => l.locationId === locationId) ?? locations[0];

  // Its saved addresses go on the order, as admin does.
  const { data: customerDetail } = useGetCustomerDetail(customer?.id ?? null);

  const subtotal = useMemo(
    () =>
      lines.reduce((s, l) => s + (Number(l.price) || 0) * l.quantity, 0) +
      customLines.reduce((s, l) => s + (Number(l.price) || 0) * l.quantity, 0),
    [lines, customLines],
  );
  const itemCount = lines.length + customLines.length;

  // Any change to the items clears the last error: it was about them.
  const updateLines = (fn: (prev: ProductLine[]) => ProductLine[]) => {
    setError(null);
    setLines(fn);
  };
  const updateCustom = (fn: (prev: CustomLine[]) => CustomLine[]) => {
    setError(null);
    setCustomLines(fn);
  };

  const addPicked = (p: PickedVariant) =>
    updateLines((prev) => {
      const i = prev.findIndex((l) => l.variantId === p.variantId);
      if (i >= 0) {
        const next = [...prev];
        next[i] = { ...next[i], quantity: next[i].quantity + p.quantity };
        return next;
      }
      const price = p.unitPrice != null ? String(p.unitPrice) : "";
      return [
        ...prev,
        {
          variantId: p.variantId,
          productName: p.productName,
          title: p.title,
          sku: p.sku ?? null,
          imageUrl: p.imageUrl ?? null,
          available: p.available,
          quantity: p.quantity,
          price,
          listPrice: price,
        },
      ];
    });

  const changeLocation = (id: string) => {
    setLocationId(id);
    // Stock was read at the old location.
    updateLines((prev) => prev.map((l) => ({ ...l, available: undefined })));
  };

  const handleCreate = async () => {
    if (!activeStoreId || !origin) {
      setError("Choose where the order is fulfilled from.");
      return;
    }
    setError(null);
    try {
      const result = await createManualOrder.mutateAsync({
        storeId: activeStoreId,
        currency,
        channel,
        fulfillmentModel: model,
        originInventoryLocationId: origin.locationId,
        customerId: customer?.id ?? null,
        ...customerOrderAddresses(customer ? customerDetail : null),
        items: lines.map((l) => ({
          variantId: l.variantId,
          quantity: l.quantity,
          // A changed price is sent; an untouched one is the backend's own.
          ...(l.price !== l.listPrice && l.price !== ""
            ? { unitPrice: Number(l.price) }
            : {}),
        })),
        customItems: customLines.map((c) => ({
          name: c.name,
          quantity: c.quantity,
          unitPrice: Number(c.price) || 0,
        })),
      });
      const orderId = result?.id ?? result?.data?.id;
      router.replace(`/(screens)/orders/${orderId}` as any);
    } catch (e: any) {
      setError(
        getApiErrorMessage(e) ?? "Could not create order — please try again.",
      );
    }
  };

  const customerName = customer
    ? [customer.firstName, customer.lastName].filter(Boolean).join(" ") ||
      customer.email
    : null;

  return (
    <SafeAreaView style={styles.safe} edges={["top"]}>
      <HeaderWash />
      <View style={[styles.contentColumn, contentWidth]}>
        <WashHeader title="New order" onBack={() => router.back()} />
        <KeyboardAwareScrollView
          style={styles.body}
          keyboardShouldPersistTaps="handled"
          contentContainerStyle={styles.bodyContent}
        >
          {/* Items, as on the order screen it creates */}
          <View style={styles.card}>
            <View style={styles.cardHead}>
              <View style={styles.flex}>
                <Text style={styles.cardTitle}>
                  Items{itemCount > 0 ? ` (${itemCount})` : ""}
                </Text>
                {!!origin && (
                  <Text style={styles.cardHint}>Stock at {origin.name}</Text>
                )}
              </View>
            </View>

            {lines.map((l) => (
              <LineRow
                key={l.variantId}
                name={l.productName ?? l.title ?? "Product"}
                detail={[variantLabel(l.title), l.sku ? `SKU ${l.sku}` : null]
                  .filter(Boolean)
                  .join(" · ")}
                imageUrl={l.imageUrl}
                quantity={l.quantity}
                onQuantityChange={(quantity) =>
                  updateLines((prev) =>
                    prev.map((x) =>
                      x.variantId === l.variantId ? { ...x, quantity } : x,
                    ),
                  )
                }
                price={l.price}
                onPriceChange={(price) =>
                  updateLines((prev) =>
                    prev.map((x) =>
                      x.variantId === l.variantId ? { ...x, price } : x,
                    ),
                  )
                }
                currency={currency}
                warning={
                  model === "stock_first" &&
                  l.available != null &&
                  l.quantity > l.available
                    ? `Only ${l.available} at ${origin?.name ?? "this location"}`
                    : null
                }
                onRemove={() =>
                  updateLines((prev) =>
                    prev.filter((x) => x.variantId !== l.variantId),
                  )
                }
              />
            ))}
            {customLines.map((c) => (
              <LineRow
                key={c.key}
                name={c.name}
                detail="Custom item"
                quantity={c.quantity}
                onQuantityChange={(quantity) =>
                  updateCustom((prev) =>
                    prev.map((x) => (x.key === c.key ? { ...x, quantity } : x)),
                  )
                }
                price={c.price}
                onPriceChange={(price) =>
                  updateCustom((prev) =>
                    prev.map((x) => (x.key === c.key ? { ...x, price } : x)),
                  )
                }
                currency={currency}
                onRemove={() =>
                  updateCustom((prev) => prev.filter((x) => x.key !== c.key))
                }
              />
            ))}

            {itemCount === 0 && (
              <Text style={styles.empty}>Add what the customer is buying.</Text>
            )}

            <View style={styles.addRow}>
              <Pressable
                style={[styles.addBtn, styles.addBtnPrimary]}
                onPress={() => setItemSheetOpen(true)}
                disabled={!origin}
              >
                <Feather name="plus" size={15} color="#fff" />
                <Text style={styles.addBtnPrimaryText}>Add product</Text>
              </Pressable>
              <Pressable
                style={styles.addBtn}
                onPress={() => setCustomSheetOpen(true)}
              >
                <Feather name="edit-3" size={14} color={Colors.foreground} />
                <Text style={styles.addBtnText}>Custom item</Text>
              </Pressable>
            </View>
          </View>

          {/* Summary */}
          <View style={styles.card}>
            <Text style={styles.cardTitle}>Summary</Text>
            <View style={styles.sumRow}>
              <Text style={styles.sumLabel}>
                Subtotal · {itemCount} item{itemCount !== 1 ? "s" : ""}
              </Text>
              <Text style={styles.sumValue}>{money(subtotal, currency)}</Text>
            </View>
            <View style={[styles.sumRow, styles.sumTotal]}>
              <Text style={styles.totalLabel}>Total</Text>
              <Text style={styles.totalValue}>{money(subtotal, currency)}</Text>
            </View>
            <Text style={styles.cardHint}>
              Discount, shipping and tax are added on the order once it&apos;s
              created.
            </Text>
          </View>

          {/* Customer */}
          <View style={styles.card}>
            <Text style={styles.cardTitle}>Customer</Text>
            {customer ? (
              <View style={styles.customerRow}>
                <View style={styles.flex}>
                  <Text style={styles.customerName}>{customerName}</Text>
                  {!!customer.email && customer.email !== customerName && (
                    <Text style={styles.cardHint}>{customer.email}</Text>
                  )}
                  {!!customer.phone && (
                    <Text style={styles.cardHint}>{customer.phone}</Text>
                  )}
                  <Text style={styles.cardHint}>
                    {customerDetail?.addresses?.length
                      ? "Their saved address goes on the order."
                      : "No saved address."}
                  </Text>
                </View>
                <Pressable
                  onPress={() => setCustomerSheetOpen(true)}
                  hitSlop={8}
                >
                  <Text style={styles.link}>Change</Text>
                </Pressable>
              </View>
            ) : (
              <Pressable
                style={styles.pickRow}
                onPress={() => setCustomerSheetOpen(true)}
              >
                <Feather name="user-plus" size={16} color={Colors.primary} />
                <Text style={styles.pickRowText}>Find a customer</Text>
                <Text style={styles.optional}>Optional</Text>
              </Pressable>
            )}
          </View>

          {/* Order details */}
          <View style={styles.card}>
            <Text style={styles.cardTitle}>Order details</Text>

            <Text style={styles.label}>Sales channel</Text>
            <View style={styles.chips}>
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
                      style={[
                        styles.chipText,
                        selected && styles.chipTextActive,
                      ]}
                    >
                      {opt.label}
                    </Text>
                  </Pressable>
                );
              })}
            </View>

            <Text style={styles.label}>Fulfilment location</Text>
            <View style={styles.options}>
              {locations.length === 0 ? (
                <Text style={styles.cardHint}>
                  No locations found for this store.
                </Text>
              ) : (
                locations.map((loc) => {
                  const selected = origin?.locationId === loc.locationId;
                  return (
                    <Pressable
                      key={loc.locationId}
                      style={[styles.option, selected && styles.optionActive]}
                      onPress={() => changeLocation(loc.locationId)}
                    >
                      <Text
                        style={[
                          styles.optionLabel,
                          selected && styles.optionLabelActive,
                        ]}
                      >
                        {loc.name}
                      </Text>
                      {selected && (
                        <Feather
                          name="check-circle"
                          size={16}
                          color={Colors.primary}
                        />
                      )}
                    </Pressable>
                  );
                })
              )}
            </View>

            {isCustomPlan && (
              <>
                <Text style={styles.label}>Order type</Text>
                <View style={styles.options}>
                  {(
                    [
                      {
                        value: "payment_first",
                        label: "Payment First",
                        desc: "The customer pays first; stock is checked at dispatch.",
                      },
                      {
                        value: "stock_first",
                        label: "Stock First",
                        desc: "Stock is reserved now and must be there before payment.",
                      },
                    ] as const
                  ).map((m) => {
                    const selected = model === m.value;
                    return (
                      <Pressable
                        key={m.value}
                        style={[styles.option, selected && styles.optionActive]}
                        onPress={() => setFulfillmentModel(m.value)}
                      >
                        <View style={styles.flex}>
                          <Text
                            style={[
                              styles.optionLabel,
                              selected && styles.optionLabelActive,
                            ]}
                          >
                            {m.label}
                          </Text>
                          <Text style={styles.cardHint}>{m.desc}</Text>
                        </View>
                        {selected && (
                          <Feather
                            name="check-circle"
                            size={16}
                            color={Colors.primary}
                          />
                        )}
                      </Pressable>
                    );
                  })}
                </View>
              </>
            )}

            <View style={styles.currencyRow}>
              <Text style={styles.sumLabel}>Currency</Text>
              <Text style={styles.sumValue}>{currency}</Text>
            </View>
          </View>

          {error && (
            <View style={styles.errorBox}>
              <Text style={styles.errorText}>{error}</Text>
            </View>
          )}

          <Button
            onPress={handleCreate}
            loading={createManualOrder.isPending}
            disabled={!origin}
          >
            {itemCount > 0
              ? `Create order · ${money(subtotal, currency)}`
              : "Create order"}
          </Button>
        </KeyboardAwareScrollView>
      </View>

      <AddOrderItemSheet
        open={itemSheetOpen}
        onClose={() => setItemSheetOpen(false)}
        currency={currency}
        locationId={origin?.locationId ?? null}
        locationName={origin?.name ?? null}
        onPick={addPicked}
        title="Add product"
        submitLabel="Add to order"
      />
      <OrderCustomItemSheet
        open={customSheetOpen}
        onClose={() => setCustomSheetOpen(false)}
        currency={currency}
        onPick={(item) =>
          updateCustom((prev) => [
            ...prev,
            {
              key: `${Date.now()}-${prev.length}`,
              name: item.name,
              quantity: item.quantity,
              price: String(item.unitPrice),
            },
          ])
        }
      />
      {customerSheetOpen && (
        <EditCustomerSheet
          open
          onClose={() => setCustomerSheetOpen(false)}
          storeId={activeStoreId ?? null}
          initialCustomerId={customer?.id}
          onPick={setCustomer}
        />
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: Colors.background },
  contentColumn: { flex: 1 },
  flex: { flex: 1 },
  body: { flex: 1 },
  bodyContent: { padding: 12, gap: 12, paddingBottom: 48 },
  card: {
    backgroundColor: Colors.card,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: Colors.border,
    padding: 12,
    gap: 10,
  },
  cardHead: { flexDirection: "row", alignItems: "center" },
  cardTitle: { fontSize: 15, fontWeight: "600", color: Colors.foreground },
  cardHint: { fontSize: 12, color: Colors.foregroundMuted },
  empty: {
    fontSize: 13,
    color: Colors.foregroundMuted,
    textAlign: "center",
    paddingVertical: 12,
  },
  line: {
    gap: 8,
    paddingTop: 10,
    borderTopWidth: 1,
    borderTopColor: Colors.border,
  },
  lineTop: { flexDirection: "row", alignItems: "flex-start", gap: 10 },
  thumb: {
    width: 44,
    height: 44,
    borderRadius: 6,
    borderWidth: 1,
    borderColor: Colors.border,
    backgroundColor: Colors.muted,
    alignItems: "center",
    justifyContent: "center",
    overflow: "hidden",
  },
  thumbImage: { width: 44, height: 44 },
  lineText: { flex: 1, gap: 2 },
  lineName: {
    fontSize: 13.5,
    fontWeight: "600",
    color: Colors.foreground,
    textTransform: "capitalize",
  },
  lineDetail: { fontSize: 12, color: Colors.foregroundMuted },
  lineWarning: { fontSize: 12, color: Colors.error },
  lineTotal: { fontSize: 13.5, fontWeight: "600", color: Colors.foreground },
  lineControls: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    paddingLeft: 54,
  },
  stepper: { flexDirection: "row", alignItems: "center", gap: 6 },
  stepBtn: {
    width: 26,
    height: 26,
    borderRadius: 6,
    borderWidth: 1,
    borderColor: Colors.border,
    alignItems: "center",
    justifyContent: "center",
  },
  stepBtnDisabled: { opacity: 0.4 },
  stepValue: {
    minWidth: 22,
    textAlign: "center",
    fontSize: 13.5,
    fontWeight: "600",
    color: Colors.foreground,
  },
  priceBox: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    borderWidth: 1,
    borderColor: Colors.border,
    borderRadius: 6,
    paddingHorizontal: 8,
    height: 32,
    gap: 4,
  },
  priceCurrency: { fontSize: 11, color: Colors.foregroundMuted },
  priceInput: {
    flex: 1,
    fontSize: 13.5,
    color: Colors.foreground,
    textAlign: "right",
    padding: 0,
  },
  removeBtn: { padding: 4 },
  addRow: { flexDirection: "row", gap: 8, marginTop: 2 },
  addBtn: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    paddingHorizontal: 12,
    height: 36,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  addBtnPrimary: {
    backgroundColor: Colors.primary,
    borderColor: Colors.primary,
  },
  addBtnText: { fontSize: 13, fontWeight: "600", color: Colors.foreground },
  addBtnPrimaryText: { fontSize: 13, fontWeight: "600", color: "#fff" },
  sumRow: { flexDirection: "row", justifyContent: "space-between" },
  sumTotal: {
    paddingTop: 8,
    borderTopWidth: 1,
    borderTopColor: Colors.border,
  },
  sumLabel: { fontSize: 13, color: Colors.foregroundMuted },
  sumValue: { fontSize: 13, color: Colors.foreground },
  totalLabel: { fontSize: 14, fontWeight: "600", color: Colors.foreground },
  totalValue: { fontSize: 16, fontWeight: "600", color: Colors.foreground },
  customerRow: { flexDirection: "row", alignItems: "flex-start", gap: 12 },
  customerName: { fontSize: 14, fontWeight: "600", color: Colors.foreground },
  link: { fontSize: 13, fontWeight: "600", color: Colors.primary },
  pickRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    height: 44,
    paddingHorizontal: 12,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: Colors.border,
    borderStyle: "dashed",
  },
  pickRowText: {
    flex: 1,
    fontSize: 14,
    fontWeight: "600",
    color: Colors.primary,
  },
  optional: { fontSize: 12, color: Colors.placeholder },
  label: {
    fontSize: 12,
    fontWeight: "600",
    color: Colors.foregroundMuted,
    marginTop: 4,
  },
  chips: { flexDirection: "row", flexWrap: "wrap", gap: 6 },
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
  options: { gap: 8 },
  option: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    padding: 12,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: Colors.border,
    backgroundColor: Colors.muted,
  },
  optionActive: {
    borderColor: Colors.primary,
    backgroundColor: Colors.primaryLight,
  },
  optionLabel: {
    flex: 1,
    fontSize: 14,
    fontWeight: "600",
    color: Colors.foreground,
  },
  optionLabelActive: { color: Colors.primary },
  currencyRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    paddingTop: 8,
    borderTopWidth: 1,
    borderTopColor: Colors.border,
  },
  errorBox: {
    backgroundColor: Colors.errorLight,
    borderRadius: 10,
    padding: 12,
    borderWidth: 1,
    borderColor: "#fecaca",
  },
  errorText: { fontSize: 13, color: Colors.error },
});
