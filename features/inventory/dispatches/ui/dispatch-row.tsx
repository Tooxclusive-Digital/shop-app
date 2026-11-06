import { View, Text, Pressable, StyleSheet, Alert } from "react-native";
import { useState } from "react";
import { Feather } from "@expo/vector-icons";
import { Colors } from "@/shared/constants/colors";
import { useFormatMoney } from "@/shared/hooks/use-format-money";
import { useConfirmDispatch } from "../hooks/use-dispatches";
import { DispatchItemsSheet } from "./dispatch-items-sheet";
import type { DispatchListItem } from "../types/dispatch.type";
import { getApiErrorMessage } from "@/shared/api/get-api-error-message";

const STATUS_CONFIG = {
  pending: { label: "Pending", bg: "transparent", color: Colors.warning },
  dispatched: {
    label: "Dispatched",
    bg: "transparent",
    color: Colors.paidText,
  },
  cancelled: {
    label: "Cancelled",
    bg: "transparent",
    color: Colors.cancelledText,
  },
};

function StatusBadge({ status }: { status: string }) {
  const cfg = STATUS_CONFIG[status as keyof typeof STATUS_CONFIG] ?? {
    label: status,
    bg: "transparent",
    color: Colors.placeholder,
  };
  return (
    <View style={[styles.badge, { backgroundColor: cfg.bg }]}>
      <Text style={[styles.badgeText, { color: cfg.color }]}>{cfg.label}</Text>
    </View>
  );
}

type Props = {
  dispatch: DispatchListItem;
};

export function DispatchRow({ dispatch: d }: Props) {
  const { money } = useFormatMoney();
  const confirmMut = useConfirmDispatch();
  const [itemsOpen, setItemsOpen] = useState(false);

  const location = [d.shippingAddress?.city, d.shippingAddress?.state]
    .filter(Boolean)
    .join(", ");

  const date = d.createdAt ? new Date(d.createdAt).toLocaleString() : "—";

  const handleConfirm = () => {
    Alert.alert(
      "Confirm Dispatch?",
      "Confirm this order has been packed and is leaving the warehouse. Stock will be deducted.",
      [
        { text: "Cancel", style: "cancel" },
        {
          text: "Yes, Confirm",
          onPress: async () => {
            try {
              await confirmMut.mutateAsync({
                orderId: d.orderId,
                storeId: d.storeId,
              });
            } catch (e: any) {
              Alert.alert(
                "Error",
                getApiErrorMessage(e) ??
                  "Could not confirm dispatch — please try again.",
              );
            }
          },
        },
      ],
    );
  };

  return (
    <>
      <View style={styles.row}>
        <View style={styles.info}>
          {/* Top row */}
          <View style={styles.topRow}>
            <Text style={styles.orderNumber} numberOfLines={1}>
              {d.orderNumber ? `#${d.orderNumber}` : d.orderId}
            </Text>
            <StatusBadge status={d.status} />
          </View>

          {/* Customer + location */}
          {(d.customerName || location) && (
            <Text style={styles.meta} numberOfLines={1}>
              {[d.customerName, location].filter(Boolean).join(" · ")}
            </Text>
          )}

          {/* Date */}
          <Text style={styles.date}>{date}</Text>

          {/* Bottom row */}
          <View style={styles.bottomRow}>
            {/* Items button */}
            <Pressable
              style={styles.itemsBtn}
              onPress={() => setItemsOpen(true)}
            >
              <Feather name="box" size={13} color={Colors.primary} />
              <Text style={styles.itemsBtnText}>
                {d.itemCount ?? 0} item{(d.itemCount ?? 0) !== 1 ? "s" : ""}
              </Text>
            </Pressable>

            {/* Total */}
            {!!d.total && (
              <Text style={styles.total}>
                {money(Number(d.total), d.currency)}
              </Text>
            )}

            {/* Confirm button */}
            {d.status === "pending" && (
              <Pressable
                style={[
                  styles.confirmBtn,
                  confirmMut.isPending && styles.confirmBtnDisabled,
                ]}
                onPress={handleConfirm}
                disabled={confirmMut.isPending}
              >
                <Text style={styles.confirmBtnText}>
                  {confirmMut.isPending ? "Confirming..." : "Confirm Dispatch"}
                </Text>
              </Pressable>
            )}
          </View>

          {!!d.note && (
            <Text style={styles.note} numberOfLines={1}>
              Note: {d.note}
            </Text>
          )}

          {!!d.dispatchedAt && (
            <Text style={styles.dispatchedAt}>
              Dispatched: {new Date(d.dispatchedAt).toLocaleString()}
            </Text>
          )}
        </View>
      </View>

      <DispatchItemsSheet
        open={itemsOpen}
        onClose={() => setItemsOpen(false)}
        orderId={d.orderId}
        orderNumber={d.orderNumber}
        currency={d.currency}
      />
    </>
  );
}

const styles = StyleSheet.create({
  row: {
    paddingHorizontal: 14,
    paddingVertical: 14,
  },
  info: { gap: 4 },
  topRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 8,
  },
  orderNumber: {
    flex: 1,
    fontSize: 14,
    fontWeight: "500",
    color: Colors.foreground,
  },
  meta: { fontSize: 12, color: Colors.placeholder },
  date: { fontSize: 11, color: Colors.subtle },
  bottomRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    marginTop: 6,
    flexWrap: "wrap",
  },
  itemsBtn: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    paddingHorizontal: 10,
    paddingVertical: 5,
    backgroundColor: Colors.primaryLight,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  itemsBtnText: { fontSize: 12, fontWeight: "600", color: Colors.primary },
  total: { fontSize: 14, fontWeight: "600", color: Colors.foreground },
  confirmBtn: {
    marginLeft: "auto" as any,
    paddingHorizontal: 12,
    paddingVertical: 7,
    backgroundColor: Colors.primary,
    borderRadius: 10,
  },
  confirmBtnDisabled: { opacity: 0.6 },
  confirmBtnText: { fontSize: 12, fontWeight: "600", color: "#fff" },
  note: { fontSize: 11, color: Colors.placeholder, fontStyle: "italic" },
  dispatchedAt: { fontSize: 11, color: Colors.subtle },
  badge: { paddingHorizontal: 8, paddingVertical: 3, borderRadius: 6 },
  badgeText: { fontSize: 11, fontWeight: "600" },
});
