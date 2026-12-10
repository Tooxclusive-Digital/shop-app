import {
  View,
  Text,
  StyleSheet,
  Pressable,
  RefreshControl,
  Alert,
} from "react-native";
import { KeyboardAwareScrollView } from "@/shared/ui/keyboard-aware-scroll-view";
import { useState, useCallback } from "react";
import { router } from "expo-router";
import { format } from "date-fns";
import { Feather } from "@expo/vector-icons";
import { SafeAreaView } from "react-native-safe-area-context";
import {
  useGetOrder,
  useCancelOrderWithRefund,
  useDeleteManualOrder,
  useRequestDispatch,
  useCancelDispatch,
  useConvertToLayBuy,
  useFulfillOrder,
  useRefundFulfilledOrder,
  useFulfilmentOptions,
  useHoldOrderStock,
  useReleaseOrderStock,
} from "../hooks/use-orders";
import { getApiErrorMessage } from "@/shared/api/get-api-error-message";
import { useGetOrderRefunds, useGetReturns } from "../hooks/use-returns";
import { isOpenReturn } from "../constants/return-status";
import { OrderReturnsCard } from "./order-returns-card";
import { useMySubscription } from "@/features/subscriptions/hooks/use-my-subscription";
import { isEnterprisePlan } from "@/features/subscriptions/config/plan-features.map";
import { useManualOrders } from "../hooks/use-manual-orders";
import { useAuthPermissions } from "@/shared/hooks/use-auth-permissions";
import { useOrderPermissions } from "../hooks/use-order-permissions";
import { useStoreScope } from "@/shared/providers/store-scope-provider";
import { Colors } from "@/shared/constants/colors";
import { useContentWidth } from "@/shared/ui/content-container";
import { BackBar } from "@/shared/ui/back-bar";
import { BottomActionBar } from "@/shared/ui/bottom-action-bar";
import { useOneLocation } from "@/shared/hooks/use-one-location";
import { SectionHeading } from "@/shared/ui/section-heading";
import {
  OrderSummaryCard,
  OrderTotals,
  OrderDetails,
} from "./order-summary-card";
import { describeDelivery } from "../lib/order-delivery";
import type { OrderAddress, OrderCustomer } from "../types/order.type";
import { OrderAddressCard } from "./order-address-card";
import { OrderCustomerCard } from "./order-customer-card";
import { useCustomerPermissions } from "@/features/customers/hooks/use-customer-permissions";
import { OrderItemsList } from "./order-items-list";
import { OrderAuditList } from "./order-audit-list";
import { StockWarning } from "./stock-warning";
import { AddOrderItemSheet } from "./add-order-item-sheet";
import { OrderCustomItemSheet } from "./order-custom-item-sheet";
import { ApplyDiscountSheet } from "./apply-discount-sheet";
import { EditShippingSheet } from "./edit-shipping-sheet";
import { EditDeliverySheet } from "./edit-delivery-sheet";
import { EditOriginLocationSheet } from "./edit-origin-location-sheet";
import { EditCustomerSheet } from "./edit-customer-sheet";
import { RecordPaymentSheet } from "./record-payment-sheet";
import { useGetPayments } from "@/features/billing/payments/hooks/use-payments";
import {
  keptAsCreditMinor,
  useStoreCredit,
} from "@/features/customers/store-credit/use-store-credit";
import { LoyaltyRedemptionSheet } from "./loyalty-redemption-sheet";
import { useGetLoyaltySettings } from "@/features/loyalty/hooks/use-loyalty";
import { ConfirmActionSheet } from "./confirm-action-sheet";
import { OrderGatherNote } from "./order-gather-note";
import { OptionSheet } from "@/shared/ui/option-sheet";
import { CHANNEL_OPTIONS } from "../config/channel-options";
import { useSetOrderChannel } from "../hooks/use-update-order-customer-shipping";
import { useOrderDelivered } from "../hooks/use-order-delivered";
import {
  ActionMenuSheet,
  type ActionMenuItem,
} from "@/shared/ui/action-menu-sheet";
import {
  SkeletonBox,
  SkeletonDetailCard,
  SkeletonList,
  SkeletonListRow,
} from "@/shared/ui/skeleton";

export function OrderDetailScreen({ orderId }: { orderId: string }) {
  const contentWidth = useContentWidth();
  const { activeStoreId } = useStoreScope();
  const { permissions } = useAuthPermissions();
  const { canUpdate, canCancel, canEditManual, canDeleteManual, canRefund } =
    useOrderPermissions(permissions);
  const { canRead: canReadCustomers } = useCustomerPermissions(permissions);

  const { data: order, isLoading, refetch } = useGetOrder(orderId);
  const { data: loyaltySettings } = useGetLoyaltySettings();
  const loyaltyEnabled = !!loyaltySettings?.enabled;

  // Order total on its own doesn't reflect partial payments — mirrors
  // admin's order-payments-card.tsx, which sums succeeded payments
  // against the order rather than trusting order.status alone. Without
  // this, a 40-of-80 partial payment showed as if nothing were paid.
  const { data: orderPayments = [] } = useGetPayments(
    { orderId: order?.id, limit: 50, offset: 0 },
    { enabled: !!order?.id },
  );
  const alreadyPaid = orderPayments
    .filter((p) => p.status === "succeeded")
    .reduce((sum, p) => sum + (p.amountMinor ?? 0), 0) / 100;
  // Paid on this order but since kept as the customer's store credit (an
  // item dropped, the order cut below what was paid, a payment for too
  // much): it no longer counts toward the order, as on the admin.
  const { data: customerCredit } = useStoreCredit(order?.customerId);
  const keptAsCredit = order
    ? keptAsCreditMinor(customerCredit?.entries, order.id) / 100
    : 0;

  // Returns and refunds, as admin's order page: fetched only with the
  // refund permission. One returns list feeds both the Returns card and
  // whether Return/Refund are blocked by a return still in progress.
  const { data: returns = [] } = useGetReturns(
    canRefund ? order?.id : undefined,
  );
  const hasOpenReturn = returns.some((r) => isOpenReturn(r.status));
  // order.total never changes on a refund (Refunds/ReturnsService only
  // move status), so what's been refunded comes from the refund records.
  const { data: refunds = [] } = useGetOrderRefunds(
    canRefund ? order?.id : undefined,
  );
  const totalRefunded =
    refunds.reduce((sum, r) => sum + (r.amountMinor ?? 0), 0) / 100;

  const canCheckStock =
    !!order &&
    order.channel !== "online" &&
    !["fulfilled", "cancelled"].includes(order.status);

  const { submitForPayment, stockCheck } = useManualOrders(
    orderId,
    canCheckStock,
  );

  const cancelMut = useCancelOrderWithRefund();
  const deleteMut = useDeleteManualOrder();
  const requestDispatchMut = useRequestDispatch();
  const cancelDispatchMut = useCancelDispatch();
  const layBuyMut = useConvertToLayBuy();
  const fulfillMut = useFulfillOrder();
  const refundMut = useRefundFulfilledOrder();

  const { data: mySubscription } = useMySubscription();
  const isCustomPlan = isEnterprisePlan(mySubscription?.plan?.name);

  const [addItemOpen, setAddItemOpen] = useState(false);
  const [addCustomItemOpen, setAddCustomItemOpen] = useState(false);
  const [discountOpen, setDiscountOpen] = useState(false);
  const [shippingOpen, setShippingOpen] = useState(false);
  const [channelOpen, setChannelOpen] = useState(false);
  const setChannel = useSetOrderChannel();
  const [originLocationOpen, setOriginLocationOpen] = useState(false);
  const [deliveryOpen, setDeliveryOpen] = useState(false);
  const [editCustomerOpen, setEditCustomerOpen] = useState(false);
  const [moreMenuOpen, setMoreMenuOpen] = useState(false);
  const [recordPaymentOpen, setRecordPaymentOpen] = useState(false);
  const [loyaltyOpen, setLoyaltyOpen] = useState(false);
  const [confirmAction, setConfirmAction] = useState<{
    title: string;
    description: string;
    confirmLabel: string;
    destructive?: boolean;
    requireText?: string;
    onConfirm: () => Promise<void>;
  } | null>(null);

  const onRefresh = useCallback(() => {
    refetch();
  }, [refetch]);

  // partially_refunded is locked for editing like fulfilled (a return
  // has been processed), but keeps Return for what's left — see below.
  const isLocked = order
    ? ["fulfilled", "cancelled", "refunded", "partially_refunded"].includes(
        order.status,
      )
    : false;
  const isFulfilled = order?.status === "fulfilled";
  const isPartiallyRefunded = order?.status === "partially_refunded";
  const isPaid = order
    ? order.status === "paid" || order.status === "awaiting_dispatch"
    : false;
  const isAwaitingDispatch = order?.status === "awaiting_dispatch";
  const isLayBuy = order?.status === "lay_buy";
  const isPendingPayment = order?.status === "pending_payment";
  const isDraft = order?.status === "draft";
  const isManual = order ? order.channel !== "online" : false;
  // Dispatch pending confirmation at the current location — changing it
  // now would desync the dispatch record from where goods are picked.
  const canChangeOriginLocation = !isLocked && !isAwaitingDispatch;
  // Paid in full or with the warehouse: the backend refuses item, discount
  // and shipping-fee changes then (admin #132).
  const totalsLocked = isLocked || isPaid || isAwaitingDispatch;
  // Until it's sent for dispatch, a paid order can still change: more of
  // an item or a new one sends it back to awaiting payment for the
  // difference; less of one keeps the difference as the customer's store
  // credit. Both are asked first (backend #232/#234, admin #185/#189).
  const canGrowPaid = order?.status === "paid";
  // A paid order entered by hand can still change its discount, shipping
  // and delivery fee too: what comes off is kept as store credit, what
  // goes on is owed, either asked first (admin #277).
  const canChangePaidTotals =
    order?.status === "paid" &&
    (order.sourceType === "manual" || order.sourceType === "quote");
  const canChangeTotals = !totalsLocked || canChangePaidTotals;
  // Delivery, Pickup or In store can still be put right after the sale;
  // only its fee follows canChangeTotals (as admin).
  const canEditDelivery = canUpdate && order?.status !== "cancelled";
  // Only an order entered by hand changes channel: a website order, a
  // WhatsApp checkout or a till sale says where it really happened (the
  // backend refuses those), as admin #224.
  const canEditChannel =
    canUpdate &&
    !!order &&
    order.status !== "cancelled" &&
    !order.checkoutId &&
    order.channel !== "online" &&
    order.channel !== "pos";
  // Fulfilled and handed over (deliveries run on the web).
  const delivered = useOrderDelivered(
    order?.id,
    order?.status === "fulfilled" && permissions.includes("deliveries.read"),
  );

  // Enterprise sends orders to the warehouse; a store can also allow
  // fulfilling directly when the origin has the stock (admin #151).
  const { data: fulfilmentOptions } = useFulfilmentOptions(
    order?.id,
    (isPaid || isLayBuy) && !isAwaitingDispatch && isCustomPlan,
  );
  const canFulfilDirectly =
    !isCustomPlan ||
    (fulfilmentOptions?.directAllowed === true &&
      fulfilmentOptions.stockAtOrigin === true);
  const directShortReason =
    isCustomPlan && fulfilmentOptions?.directAllowed
      ? fulfilmentOptions.reason
      : null;

  // Payment First holds nothing until dispatch unless someone holds it,
  // typically once a deposit is in (admin #165).
  const holdMut = useHoldOrderStock();
  const releaseMut = useReleaseOrderStock();
  // An order of bookings only takes no stock: no hold, no stock warning,
  // no fulfilment location (bookings stores see no stock, 2026-11-06).
  const bookingsOnly =
    !!order?.items?.length && order.items.every((i) => !!i.serviceId);
  // One location in the business: where the order ships from goes without
  // saying (docs/simple-by-default).
  const oneLocation = useOneLocation();
  const atLocation = (fallback: string) =>
    oneLocation ? "" : ` at ${order?.originLocationName ?? fallback}`;
  const canHoldStock =
    !!order &&
    !bookingsOnly &&
    order.fulfillmentModel === "payment_first" &&
    !!order.originInventoryLocationId &&
    !isLocked;
  const stockHeld = canHoldStock && order?.stockHeld === true;
  const holdStock = async () => {
    if (!order) return;
    try {
      const res = await holdMut.mutateAsync(order.id);
      const short = res?.shortfalls ?? [];
      if (short.length) {
        Alert.alert(
          `Stock held, but ${short.length === 1 ? "one item is" : `${short.length} items are`} short${atLocation("this location")}`,
          short.map((x) => `${x.name ?? "Item"}: ${x.quantity} short`).join("\n"),
        );
      }
    } catch (e: any) {
      Alert.alert(
        "Stock not held",
        getApiErrorMessage(e) ?? "Please try again.",
      );
    }
  };

  const insufficientItems =
    stockCheck.data?.items.filter((i) => !i.sufficient) ?? [];

  // Where each action goes (redesign, 2026-11-06): the lowest-ranked one
  // that applies is the bottom bar's blue button, the next its plain
  // second button; unranked and destructive ones go in the ⋯ menu.
  const statusActions: {
    label: string;
    icon: keyof typeof Feather.glyphMap;
    onPress: () => void;
    rank?: number;
    destructive?: boolean;
    disabled?: boolean;
  }[] = [];

  if (order) {
    // ── Actions for all channels (online store + manual) ──
    if (!isLocked) {
      if (isAwaitingDispatch && canUpdate) {
        statusActions.push({
          label: "Cancel dispatch",
          icon: "x-circle",
          onPress: () =>
            setConfirmAction({
              title: "Cancel dispatch request?",
              description: "The warehouse will no longer process this order.",
              confirmLabel: "Yes, cancel dispatch",
              onConfirm: async () => {
                await cancelDispatchMut.mutateAsync({ id: order.id });
              },
            }),
        });
      }

      if (
        (isPaid || isLayBuy) &&
        !isAwaitingDispatch &&
        canUpdate &&
        isCustomPlan
      ) {
        statusActions.push({
          label: "Request dispatch",
          icon: "send",
          rank: 2,
          onPress: () =>
            setConfirmAction({
              title: "Send to warehouse?",
              description:
                "The warehouse team will be notified to pack and dispatch this order.",
              confirmLabel: "Send",
              onConfirm: async () => {
                await requestDispatchMut.mutateAsync({
                  id: order.id,
                  storeId: activeStoreId!,
                });
              },
            }),
        });
      }

      if (
        (isPaid || isLayBuy) &&
        !isAwaitingDispatch &&
        canUpdate &&
        canFulfilDirectly
      ) {
        statusActions.push({
          label: "Fulfill order",
          icon: "check-circle",
          rank: 3,
          onPress: () =>
            setConfirmAction({
              title: "Fulfill this order?",
              description:
                "Stock will be deducted from inventory and the order will be marked as fulfilled.",
              confirmLabel: "Yes, fulfill order",
              onConfirm: async () => {
                await fulfillMut.mutateAsync(order.id);
              },
            }),
        });
      }

      if (canHoldStock && canUpdate) {
        statusActions.push(
          stockHeld
            ? {
                label: "Release stock",
                icon: "unlock",
                rank: 5,
                onPress: () =>
                  setConfirmAction({
                    title: "Release held stock?",
                    description:
                      "The stock held for this order goes back on sale and can be sold to other orders. It's checked again at dispatch.",
                    confirmLabel: "Yes, release stock",
                    onConfirm: async () => {
                      await releaseMut.mutateAsync(order.id);
                    },
                  }),
              }
            : {
                label: holdMut.isPending ? "Holding stock…" : "Hold stock",
                icon: "lock",
                rank: 5,
                disabled: holdMut.isPending,
                onPress: holdStock,
              },
        );
      }

      if (
        (isPendingPayment || isLayBuy || isPaid || isAwaitingDispatch) &&
        canCancel
      ) {
        statusActions.push({
          label: isPaid ? "Cancel and refund" : "Cancel order",
          icon: "x-circle",
          destructive: true,
          onPress: () =>
            setConfirmAction({
              title: isPaid ? "Cancel & process refund?" : "Cancel this order?",
              description: isPaid
                ? "This order has been paid. Cancelling will mark it as refunded."
                : "This will cancel the order and release reserved stock.",
              confirmLabel: isPaid
                ? "Yes, cancel & refund"
                : "Yes, cancel order",
              destructive: true,
              requireText: order.orderNumber,
              onConfirm: async () => {
                await cancelMut.mutateAsync({
                  orderId: order.id,
                  forceRefund: isPaid,
                  refundNote: isPaid ? "Cancelled by admin" : undefined,
                });
              },
            }),
        });
      }
    }

    // ── Return / Refund (fulfilled or partially refunded, as admin) ──
    // Return stays available on a partially refunded order: it still has
    // un-returned lines. Refund — the whole-order shortcut — only works on
    // a plain fulfilled order (the backend's refundFulfilledOrder has no
    // idea what's already been refunded line by line). Both are disabled,
    // not hidden, while a return is in progress. Both sit together in ⋯,
    // with no rank: a finished order has nothing it needs doing next, so
    // it gets no bottom button (Tyler, 2026-11-16).
    if ((isFulfilled || isPartiallyRefunded) && canRefund) {
      statusActions.push({
        label: "Return",
        icon: "corner-up-left",
        disabled: hasOpenReturn,
        onPress: () =>
          router.push(`/(screens)/orders/${order.id}/returns/new` as any),
      });
      statusActions.push({
        label: "Refund",
        icon: "rotate-ccw",
        destructive: true,
        disabled: hasOpenReturn || !isFulfilled,
        onPress: () =>
          setConfirmAction({
            title: "Refund the whole order?",
            description:
              "Use this only when every item is coming back with no line-by-line detail needed. It tags the order as refunded and returns everything to inventory at the original fulfillment location. It does not move any money — you'll need to refund the customer manually outside the system. For anything partial, or to exchange an item, use Return instead.",
            confirmLabel: "Yes, refund the whole order",
            destructive: true,
            requireText: order.orderNumber,
            onConfirm: async () => {
              await refundMut.mutateAsync({ orderId: order.id });
            },
          }),
      });
    }

    // ── Manual-order-only actions ──
    if (isManual && !isLocked) {
      if ((isPendingPayment || isDraft) && canUpdate && !isCustomPlan) {
        statusActions.push({
          label: "Record payment",
          icon: "credit-card",
          rank: 1,
          onPress: () => setRecordPaymentOpen(true),
        });
      }

      if (
        (isPendingPayment || isDraft) &&
        canUpdate &&
        order.customerId &&
        loyaltyEnabled
      ) {
        statusActions.push({
          label: "Apply loyalty discount",
          icon: "gift",
          onPress: () => setLoyaltyOpen(true),
        });
      }

      if ((isPendingPayment || isDraft) && canUpdate && isCustomPlan) {
        statusActions.push({
          label: "Convert to lay-buy",
          icon: "calendar",
          onPress: () =>
            setConfirmAction({
              title: "Convert to lay-buy?",
              description: "The customer will receive items now and pay later.",
              confirmLabel: "Yes, convert",
              onConfirm: async () => {
                await layBuyMut.mutateAsync(order.id);
              },
            }),
        });
      }

      if (isDraft && canDeleteManual) {
        statusActions.push({
          label: "Delete order",
          icon: "trash-2",
          destructive: true,
          onPress: () =>
            setConfirmAction({
              title: "Delete this order?",
              description: "This draft order will be permanently deleted.",
              confirmLabel: "Yes, delete order",
              destructive: true,
              requireText: order.orderNumber,
              onConfirm: async () => {
                await deleteMut.mutateAsync(order.id);
                router.back();
              },
            }),
        });
      }
    }
  }

  // Items, discount and shipping only while the totals can change: the
  // backend refuses them once paid or with the warehouse (admin #132).
  // Items can still be added to a paid order (canGrowPaid).
  const canAddItems =
    !!order &&
    (order.sourceType === "manual" || order.sourceType === "quote") &&
    canEditManual &&
    (!totalsLocked || canGrowPaid);
  const moreMenuItems: ActionMenuItem[] = [];
  if (order) {
    if (canAddItems) {
      moreMenuItems.push({
        label: "Add custom item",
        icon: "edit-3",
        onPress: () => setAddCustomItemOpen(true),
      });
    }
    if (canUpdate && canChangeTotals) {
      moreMenuItems.push({
        label: "Apply discount",
        icon: "percent",
        onPress: () => setDiscountOpen(true),
      });
      moreMenuItems.push({
        label: "Edit shipping fee",
        icon: "truck",
        onPress: () => setShippingOpen(true),
      });
    }
    if (isPendingPayment && canUpdate) {
      moreMenuItems.push({
        label: "Sync invoice",
        icon: "refresh-cw",
        onPress: () => submitForPayment.mutate(),
      });
    }
  }

  const ranked = statusActions
    .filter((a) => !a.destructive && a.rank != null)
    .sort((a, b) => a.rank! - b.rank!);
  const primaryAction = ranked[0];
  const secondaryAction = ranked[1];
  const menuItems: ActionMenuItem[] = [
    ...statusActions
      .filter((a) => a !== primaryAction && a !== secondaryAction)
      .map(({ label, icon, onPress, destructive, disabled }) => ({
        label,
        icon,
        onPress,
        destructive,
        disabled,
      })),
    ...moreMenuItems,
  ];

  const actionNote = !order
    ? undefined
    : canRefund && hasOpenReturn && (isFulfilled || isPartiallyRefunded)
      ? "A return is already in progress. Process it below before starting another."
      : canRefund && isPartiallyRefunded
        ? "This order has already been partly refunded. Use Return for what's left."
        : (isPaid || isLayBuy) && !isAwaitingDispatch && directShortReason
          ? `${directShortReason} Send it to the warehouse instead.`
          : stockHeld
            ? oneLocation
              ? "Stock is held for this order."
              : `Stock is held at ${order.originLocationName ?? "this order's location"}.`
            : undefined;

  // A guest checkout has no customer record; who it was is on the
  // order's own address.
  const guestAddress = (order?.shippingAddress ?? order?.billingAddress) as
    | OrderAddress
    | null
    | undefined;
  const guestName = [guestAddress?.firstName, guestAddress?.lastName]
    .filter(Boolean)
    .join(" ")
    .trim();
  // Only "Guest" when the order has no customer at all: a linked one
  // whose details didn't come back (a backend from before #207) shows
  // the address's contact without the label.
  const isGuest = !order?.customerId;
  const guestCustomer: OrderCustomer | null =
    order && !order.customer && (guestName || guestAddress?.email)
      ? {
          id: "",
          firstName: guestAddress?.firstName ?? null,
          lastName: guestAddress?.lastName ?? null,
          email: guestAddress?.email ?? null,
          phone: guestAddress?.phone ?? null,
        }
      : null;

  const delivery = order ? describeDelivery(order) : null;
  const subtitle = order
    ? [
        order.createdAt ? format(new Date(order.createdAt), "d MMM yyyy") : null,
        delivery?.kind,
        bookingsOnly || oneLocation ? null : order.originLocationName,
      ]
        .filter(Boolean)
        .join(" · ")
    : "";

  return (
    <SafeAreaView style={styles.safe} edges={["top"]}>
      <View style={styles.container}>
        <View style={[styles.contentColumn, contentWidth]}>
          <BackBar
            onMore={
              order && menuItems.length ? () => setMoreMenuOpen(true) : undefined
            }
          />

          {isLoading ? (
            <KeyboardAwareScrollView
              contentContainerStyle={styles.scrollContent}
              showsVerticalScrollIndicator={false}
            >
              <SkeletonDetailCard rows={5} />

              <View style={styles.card}>
                <SkeletonBox height={15} width="35%" style={styles.mb8} />
                <SkeletonList
                  count={3}
                  RowComponent={() => <SkeletonListRow hasAvatar lines={2} />}
                />
              </View>

              <SkeletonDetailCard rows={4} />
              <SkeletonDetailCard rows={3} />
            </KeyboardAwareScrollView>
          ) : !order ? (
            <View style={styles.loadingBox}>
              <Feather name="file-text" size={48} color={Colors.border} />
              <Text style={styles.errorTitle}>Order not found</Text>
              <Text style={styles.errorText}>
                This order may have been deleted.
              </Text>
              <Pressable style={styles.backBtn2} onPress={() => router.back()}>
                <Text style={styles.backBtn2Text}>Go back</Text>
              </Pressable>
            </View>
          ) : (
            <KeyboardAwareScrollView
              style={styles.scroll}
              contentContainerStyle={styles.scrollContent}
              showsVerticalScrollIndicator={false}
              refreshControl={
                <RefreshControl
                  refreshing={false}
                  onRefresh={onRefresh}
                  tintColor={Colors.primary}
                />
              }
            >
              <View style={styles.titleBlock}>
                <Text style={styles.title} accessibilityRole="header">
                  #{order.orderNumber}
                </Text>
                {!!subtitle && <Text style={styles.subtitle}>{subtitle}</Text>}
              </View>

              {!bookingsOnly && (
                <StockWarning
                  insufficientItems={insufficientItems}
                  fulfillmentModel={stockCheck.data?.fulfillmentModel}
                />
              )}

              <View style={styles.summary}>
                <OrderSummaryCard
                  order={order}
                  paid={alreadyPaid}
                  keptAsCredit={keptAsCredit}
                  refunded={totalRefunded}
                  delivered={delivered}
                />
                {actionNote ? (
                  <View style={styles.note}>
                    <Feather
                      name="info"
                      size={15}
                      color={Colors.foregroundMuted}
                    />
                    <Text style={styles.noteText}>{actionNote}</Text>
                  </View>
                ) : null}
              </View>

              {/* Who it's for, always shown: the linked customer; else a
                  guest checkout's name and contact from the address;
                  else "No customer" (till and walk-in sales), with Add
                  on the heading. */}
              <View style={styles.section}>
                <SectionHeading
                  title="Customer"
                  action={
                    canUpdate
                      ? {
                          label: order.customer ? "Change" : "Add",
                          onPress: () => setEditCustomerOpen(true),
                        }
                      : undefined
                  }
                />
                {order.customer ? (
                  <OrderCustomerCard
                    customer={order.customer}
                    canOpenCustomer={canReadCustomers}
                  />
                ) : guestCustomer ? (
                  <OrderCustomerCard
                    customer={guestCustomer}
                    canOpenCustomer={false}
                    guest={isGuest}
                  />
                ) : (
                  <Text style={styles.noCustomer}>No customer</Text>
                )}
              </View>

              {/* An open return waiting to be processed is the most
                  actionable thing here, as admin. */}
              {canRefund && (
                <OrderReturnsCard orderId={order.id} returns={returns} />
              )}

              <OrderGatherNote
                gather={order.gather}
                shipsFrom={order.originLocationName}
              />

              <View style={styles.section}>
                <SectionHeading
                  title={`Items (${order.items?.length ?? 0})`}
                  action={
                    canAddItems
                      ? { label: "Add", onPress: () => setAddItemOpen(true) }
                      : undefined
                  }
                />
                <OrderItemsList
                  orderId={order.id}
                  items={order.items ?? []}
                  currency={order.currency}
                  isLocked={totalsLocked && !canGrowPaid}
                  paid={canGrowPaid}
                  hasCustomer={!!order.customerId}
                />
                <View style={styles.totals}>
                  <OrderTotals order={order} />
                </View>
              </View>

              <OrderDetails
                order={order}
                showLocation={!bookingsOnly && !oneLocation}
                canEditDelivery={canEditDelivery}
                onEditDelivery={() => setDeliveryOpen(true)}
                canEditOrigin={canUpdate && canChangeOriginLocation}
                onEditOrigin={() => setOriginLocationOpen(true)}
                canEditChannel={canEditChannel}
                onEditChannel={() => setChannelOpen(true)}
              />

              <OrderAddressCard order={order} />

              {(order.events?.length ?? 0) > 0 && (
                <View style={styles.section}>
                  <SectionHeading title="Activity" />
                  <OrderAuditList events={order.events ?? []} />
                </View>
              )}

              <View style={{ height: 16 }} />
            </KeyboardAwareScrollView>
          )}

          {order && (
            <BottomActionBar
              primary={
                primaryAction && {
                  label: primaryAction.label,
                  onPress: primaryAction.onPress,
                  disabled: primaryAction.disabled,
                }
              }
              secondary={
                secondaryAction && {
                  label: secondaryAction.label,
                  onPress: secondaryAction.onPress,
                  disabled: secondaryAction.disabled,
                }
              }
            />
          )}

          {order && (
            <>
              <ActionMenuSheet
                open={moreMenuOpen}
                onClose={() => setMoreMenuOpen(false)}
                title={`#${order.orderNumber}`}
                items={menuItems}
              />
              <AddOrderItemSheet
                open={addItemOpen}
                onClose={() => setAddItemOpen(false)}
                orderId={order.id}
                currency={order.currency}
                locationId={order.originInventoryLocationId}
                locationName={order.originLocationName}
                paid={canGrowPaid}
              />
              <OrderCustomItemSheet
                open={addCustomItemOpen}
                onClose={() => setAddCustomItemOpen(false)}
                orderId={order.id}
                currency={order.currency}
              />
              <ApplyDiscountSheet
                open={discountOpen}
                onClose={() => setDiscountOpen(false)}
                orderId={order.id}
                currency={order.currency}
                currentDiscount={order.discountTotal}
                hasCustomer={!!order.customerId}
              />
              <EditShippingSheet
                open={shippingOpen}
                onClose={() => setShippingOpen(false)}
                orderId={order.id}
                currentShipping={order.shippingTotal}
                currency={order.currency}
                hasCustomer={!!order.customerId}
              />
              <EditOriginLocationSheet
                open={originLocationOpen}
                onClose={() => setOriginLocationOpen(false)}
                orderId={order.id}
                currentLocationId={order.originInventoryLocationId}
                currentLocationName={order.originLocationName}
              />
              <OptionSheet
                open={channelOpen}
                title="Sales channel"
                options={CHANNEL_OPTIONS.map((o) => ({
                  label: o.label,
                  value: o.value as string,
                }))}
                value={order.channel}
                onSelect={(channel) => {
                  setChannelOpen(false);
                  if (channel === order.channel) return;
                  setChannel.mutate(
                    { orderId: order.id, channel },
                    {
                      onError: (e) =>
                        Alert.alert("Couldn't change the channel", e.message),
                    },
                  );
                }}
                onClose={() => setChannelOpen(false)}
              />
              {deliveryOpen && (
                <EditDeliverySheet
                  onClose={() => setDeliveryOpen(false)}
                  order={order}
                  feeLocked={!canChangeTotals}
                  hasCustomer={!!order.customerId}
                />
              )}
              {editCustomerOpen && (
                <EditCustomerSheet
                  open
                  onClose={() => setEditCustomerOpen(false)}
                  orderId={order.id}
                  storeId={order.storeId ?? null}
                />
              )}
              <RecordPaymentSheet
                open={recordPaymentOpen}
                onClose={() => setRecordPaymentOpen(false)}
                orderId={order.id}
                orderTotal={Number(order.total ?? 0)}
                alreadyPaid={alreadyPaid - keptAsCredit}
                currency={order.currency}
                customerId={order.customerId}
                storeId={order.storeId ?? null}
              />
              {!!order.customerId && (
                <LoyaltyRedemptionSheet
                  open={loyaltyOpen}
                  onClose={() => setLoyaltyOpen(false)}
                  orderId={order.id}
                  customerId={order.customerId}
                  currency={order.currency}
                />
              )}
            </>
          )}
          {confirmAction && (
            <ConfirmActionSheet
              open={!!confirmAction}
              title={confirmAction.title}
              description={confirmAction.description}
              confirmLabel={confirmAction.confirmLabel}
              destructive={confirmAction.destructive}
              requireText={confirmAction.requireText}
              onConfirm={confirmAction.onConfirm}
              onClose={() => setConfirmAction(null)}
            />
          )}
        </View>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  contentColumn: { flex: 1 },
  safe: { flex: 1, backgroundColor: Colors.background },
  container: { flex: 1 },
  loadingBox: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    gap: 12,
  },
  errorText: { fontSize: 14, color: Colors.placeholder },
  errorTitle: {
    fontSize: 16,
    fontWeight: "600",
    color: Colors.foreground,
    marginTop: 12,
  },
  scroll: { flex: 1 },
  scrollContent: { paddingHorizontal: 16, paddingTop: 4, gap: 28 },
  titleBlock: { gap: 2 },
  title: {
    fontSize: 20,
    fontWeight: "600",
    letterSpacing: -0.2,
    color: Colors.foreground,
  },
  subtitle: { fontSize: 13, color: Colors.foregroundMuted },
  summary: { gap: 12 },
  note: { flexDirection: "row", gap: 8, alignItems: "flex-start" },
  noteText: {
    flex: 1,
    fontSize: 13,
    lineHeight: 18,
    color: Colors.foregroundMuted,
  },
  section: { gap: 4 },
  noCustomer: { fontSize: 15, color: Colors.foregroundMuted, paddingVertical: 6 },
  totals: { marginTop: 4 },
  card: { gap: 10 },
  cardTitle: { fontSize: 15, fontWeight: "600", color: Colors.foreground },
  backBtn2: {
    marginTop: 16,
    paddingHorizontal: 20,
    paddingVertical: 10,
    backgroundColor: Colors.primary,
    borderRadius: 12,
  },
  backBtn2Text: { fontSize: 14, fontWeight: "600", color: "#fff" },
  mb8: { marginBottom: 8 },
});
