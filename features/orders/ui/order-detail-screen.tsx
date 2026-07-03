import {
  View,
  Text,
  ScrollView,
  StyleSheet,
  Pressable,
  Alert,
  RefreshControl,
} from "react-native";
import { useState, useCallback } from "react";
import { router } from "expo-router";
import { Ionicons } from "@expo/vector-icons";
import { SafeAreaView } from "react-native-safe-area-context";
import {
  useGetOrder,
  useCancelOrderWithRefund,
  useDeleteManualOrder,
  useRequestDispatch,
  useCancelDispatch,
  useConvertToLayBuy,
  useFulfillOrder,
} from "../hooks/use-orders";
import { useBillingSummary } from "@/features/subscriptions/hooks/use-billing-summary";
import { useManualOrders } from "../hooks/use-manual-orders";
import { useAuthPermissions } from "@/shared/hooks/use-auth-permissions";
import { useOrderPermissions } from "../hooks/use-order-permissions";
import { useStoreScope } from "@/shared/providers/store-scope-provider";
import { Colors } from "@/shared/constants/colors";
import { OrderSummaryCard } from "./order-summary-card";
import { OrderActionsCard } from "./order-actions-card";
import { OrderAddressCard } from "./order-address-card";
import { OrderItemsList } from "./order-items-list";
import { OrderAuditList } from "./order-audit-list";
import { StockWarning } from "./stock-warning";
import { AddOrderItemSheet } from "./add-order-item-sheet";
import { ApplyDiscountSheet } from "./apply-discount-sheet";
import { EditShippingSheet } from "./edit-shipping-sheet";
import { EditCustomerSheet } from "./edit-customer-sheet";
import { RecordPaymentSheet } from "./record-payment-sheet";
import { LoyaltyRedemptionSheet } from "./loyalty-redemption-sheet";
import { ConfirmActionSheet } from "./confirm-action-sheet";
import { ORDER_STATUS_CONFIG } from "../constants/order-tabs";
import {
  SkeletonBox,
  SkeletonDetailCard,
  SkeletonList,
  SkeletonListRow,
} from "@/shared/ui/skeleton";

function StatusBadge({ status }: { status: string }) {
  const cfg = ORDER_STATUS_CONFIG[status] ?? {
    label: status,
    bg: Colors.cancelledBg,
    color: Colors.cancelledText,
  };
  return (
    <View style={[styles.badge, { backgroundColor: cfg.bg }]}>
      <Text style={[styles.badgeText, { color: cfg.color }]}>{cfg.label}</Text>
    </View>
  );
}

export function OrderDetailScreen({ orderId }: { orderId: string }) {
  const { activeStoreId } = useStoreScope();
  const { permissions } = useAuthPermissions();
  const { canUpdate, canCancel, canEditManual, canDeleteManual } =
    useOrderPermissions(permissions);

  const { data: order, isLoading, refetch } = useGetOrder(orderId);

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

  const { data: billingSummary } = useBillingSummary();
  const isCustomPlan = billingSummary?.subscription?.plan.name === "Custom";

  const [addItemOpen, setAddItemOpen] = useState(false);
  const [discountOpen, setDiscountOpen] = useState(false);
  const [shippingOpen, setShippingOpen] = useState(false);
  const [editCustomerOpen, setEditCustomerOpen] = useState(false);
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

  // ── Skeleton loading state ──
  if (isLoading) {
    return (
      <SafeAreaView
        style={{ flex: 1, backgroundColor: Colors.background }}
        edges={["top"]}
      >
        {/* Skeleton header */}
        <View style={styles.header}>
          <View style={styles.backBtn} />
          <View style={styles.headerCenter}>
            <SkeletonBox height={18} width={120} borderRadius={6} />
            <SkeletonBox height={22} width={64} borderRadius={6} />
          </View>
        </View>

        <ScrollView
          contentContainerStyle={styles.scrollContent}
          showsVerticalScrollIndicator={false}
        >
          {/* Summary card */}
          <SkeletonDetailCard rows={5} />

          {/* Items card */}
          <View style={styles.card}>
            <SkeletonBox height={15} width="35%" style={styles.mb8} />
            <SkeletonList
              count={3}
              RowComponent={() => <SkeletonListRow hasAvatar lines={2} />}
            />
          </View>

          {/* Address card */}
          <SkeletonDetailCard rows={4} />

          {/* Audit card */}
          <SkeletonDetailCard rows={3} />
        </ScrollView>
      </SafeAreaView>
    );
  }

  if (!order) {
    return (
      <SafeAreaView
        style={{ flex: 1, backgroundColor: Colors.background }}
        edges={["top"]}
      >
        <View style={styles.header}>
          <Pressable
            onPress={() => router.back()}
            hitSlop={8}
            style={styles.backBtn}
          >
            <Ionicons name="arrow-back" size={22} color={Colors.foreground} />
          </Pressable>
        </View>
        <View style={styles.loadingBox}>
          <Ionicons name="receipt-outline" size={48} color={Colors.border} />
          <Text style={styles.errorTitle}>Order not found</Text>
          <Text style={styles.errorText}>
            This order may have been deleted.
          </Text>
          <Pressable style={styles.backBtn2} onPress={() => router.back()}>
            <Text style={styles.backBtn2Text}>Go back</Text>
          </Pressable>
        </View>
      </SafeAreaView>
    );
  }

  const isLocked = ["fulfilled", "cancelled", "refunded"].includes(
    order.status,
  );
  const isPaid =
    order.status === "paid" || order.status === "awaiting_dispatch";
  const isAwaitingDispatch = order.status === "awaiting_dispatch";
  const isLayBuy = order.status === "lay_buy";
  const isPendingPayment = order.status === "pending_payment";
  const isDraft = order.status === "draft";
  const isManual = order.channel !== "online";

  const insufficientItems =
    stockCheck.data?.items.filter((i) => !i.sufficient) ?? [];

  const statusActions: {
    label: string;
    onPress: () => void;
    destructive?: boolean;
  }[] = [];

  // ── Actions for all channels (online store + manual) ──
  if (!isLocked) {
    if (isAwaitingDispatch && canUpdate) {
      statusActions.push({
        label: "Cancel Dispatch",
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

    if ((isPaid || isLayBuy) && !isAwaitingDispatch && canUpdate && isCustomPlan) {
      statusActions.push({
        label: "Request Dispatch",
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

    if ((isPaid || isLayBuy) && !isAwaitingDispatch && canUpdate && !isCustomPlan) {
      statusActions.push({
        label: "Fulfill Order",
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

    if (
      (isPendingPayment || isLayBuy || isPaid || isAwaitingDispatch) &&
      canCancel
    ) {
      statusActions.push({
        label: isPaid ? "Cancel & Refund" : "Cancel Order",
        destructive: true,
        onPress: () =>
          setConfirmAction({
            title: isPaid ? "Cancel & process refund?" : "Cancel this order?",
            description: isPaid
              ? "This order has been paid. Cancelling will mark it as refunded."
              : "This will cancel the order and release reserved stock.",
            confirmLabel: isPaid ? "Yes, cancel & refund" : "Yes, cancel order",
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

  // ── Manual-order-only actions ──
  if (isManual && !isLocked) {
    if ((isPendingPayment || isDraft) && canUpdate && !isCustomPlan) {
      statusActions.push({
        label: "Record Payment",
        onPress: () => setRecordPaymentOpen(true),
      });
    }

    if ((isPendingPayment || isDraft) && canUpdate && order.customerId) {
      statusActions.push({
        label: "Apply Loyalty Discount",
        onPress: () => setLoyaltyOpen(true),
      });
    }

    if ((isPendingPayment || isDraft) && canUpdate && isCustomPlan) {
      statusActions.push({
        label: "Convert to Lay-buy",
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
        label: "Delete Order",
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

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: Colors.background }}>
      <View style={styles.container}>
        {/* Header */}
        <View style={styles.header}>
          <Pressable
            onPress={() => router.back()}
            hitSlop={8}
            style={styles.backBtn}
          >
            <Ionicons name="arrow-back" size={22} color={Colors.foreground} />
          </Pressable>

          <View style={styles.headerCenter}>
            <Text style={styles.headerTitle}>#{order.orderNumber}</Text>
            <StatusBadge status={order.status} />
          </View>

          {isManual && !isLocked && (
            <Pressable
              style={styles.moreBtn}
              hitSlop={8}
              onPress={() => {
                const opts: string[] = [];
                if (
                  (order.sourceType === "manual" ||
                    order.sourceType === "quote") &&
                  canEditManual
                )
                  opts.push("Add Item");
                if (canUpdate) {
                  opts.push("Apply Discount");
                  opts.push("Edit Shipping");
                  opts.push("Edit Customer");
                }
                if (isPendingPayment && canUpdate) opts.push("Sync Invoice");

                Alert.alert(`#${order.orderNumber}`, "Choose an action", [
                  ...opts.map((label) => ({
                    text: label,
                    onPress: () => {
                      if (label === "Add Item") setAddItemOpen(true);
                      if (label === "Apply Discount") setDiscountOpen(true);
                      if (label === "Edit Shipping") setShippingOpen(true);
                      if (label === "Edit Customer") setEditCustomerOpen(true);
                      if (label === "Sync Invoice") submitForPayment.mutate();
                    },
                  })),
                  { text: "Cancel", style: "cancel" },
                ]);
              }}
            >
              <Ionicons
                name="ellipsis-horizontal"
                size={20}
                color={Colors.foreground}
              />
            </Pressable>
          )}
        </View>

        <ScrollView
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
          <StockWarning
            insufficientItems={insufficientItems}
            fulfillmentModel={stockCheck.data?.fulfillmentModel}
          />
          <OrderSummaryCard order={order} />
          <OrderActionsCard statusActions={statusActions} />

          <View style={styles.card}>
            <Text style={styles.cardTitle}>
              Items ({order.items?.length ?? 0})
            </Text>
            <OrderItemsList
              orderId={order.id}
              items={order.items ?? []}
              currency={order.currency}
              isLocked={isLocked}
            />
          </View>

          <OrderAddressCard
            shippingAddress={order.shippingAddress}
            billingAddress={order.billingAddress}
          />

          {(order.events?.length ?? 0) > 0 && (
            <View style={styles.card}>
              <Text style={styles.cardTitle}>Audit Trail</Text>
              <OrderAuditList events={order.events ?? []} />
            </View>
          )}

          <View style={{ height: 40 }} />
        </ScrollView>

        <AddOrderItemSheet
          open={addItemOpen}
          onClose={() => setAddItemOpen(false)}
          orderId={order.id}
          currency={order.currency}
        />
        <ApplyDiscountSheet
          open={discountOpen}
          onClose={() => setDiscountOpen(false)}
          orderId={order.id}
          currency={order.currency}
          currentDiscount={order.discountTotal}
        />
        <EditShippingSheet
          open={shippingOpen}
          onClose={() => setShippingOpen(false)}
          orderId={order.id}
          currentShipping={order.shippingTotal}
          currency={order.currency}
        />
        <EditCustomerSheet
          open={editCustomerOpen}
          onClose={() => setEditCustomerOpen(false)}
          orderId={order.id}
          storeId={order.storeId ?? null}
        />
        <RecordPaymentSheet
          open={recordPaymentOpen}
          onClose={() => setRecordPaymentOpen(false)}
          orderId={order.id}
          orderTotal={Number(order.total ?? 0)}
          alreadyPaid={0}
          currency={order.currency}
        />
        {order.customerId && (
          <LoyaltyRedemptionSheet
            open={loyaltyOpen}
            onClose={() => setLoyaltyOpen(false)}
            orderId={order.id}
            customerId={order.customerId}
            currency={order.currency}
          />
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
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: Colors.background },
  loadingBox: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    gap: 12,
  },
  errorText: { fontSize: 14, color: Colors.placeholder },
  errorTitle: {
    fontSize: 16,
    fontWeight: "700",
    color: Colors.foreground,
    marginTop: 12,
  },
  header: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 12,
    paddingVertical: 12,
    backgroundColor: Colors.card,
    borderBottomWidth: 1,
    borderBottomColor: Colors.border,
    gap: 12,
  },
  backBtn: { padding: 4 },
  headerCenter: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
  },
  headerTitle: { fontSize: 17, fontWeight: "700", color: Colors.foreground },
  moreBtn: { padding: 4 },
  scroll: { flex: 1 },
  scrollContent: { padding: 12, gap: 12 },
  badge: { paddingHorizontal: 8, paddingVertical: 3, borderRadius: 6 },
  badgeText: { fontSize: 11, fontWeight: "600" },
  card: {
    backgroundColor: Colors.card,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: Colors.border,
    padding: 12,
    gap: 10,
  },
  cardTitle: { fontSize: 15, fontWeight: "700", color: Colors.foreground },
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
