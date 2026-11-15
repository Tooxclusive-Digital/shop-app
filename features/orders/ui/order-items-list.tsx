import {
  View,
  Text,
  Pressable,
  StyleSheet,
  Alert,
  ActivityIndicator,
  TextInput,
  Platform,
} from "react-native";
import { useState } from "react";
import { Feather } from "@expo/vector-icons";
import {
  useUpdateOrderItem,
  useRemoveOrderItem,
  useUpdateOrderCustomItem,
  useRemoveOrderCustomItem,
} from "../hooks/use-orders";
import { useFormatMoney } from "@/shared/hooks/use-format-money";
import { EditItemPriceSheet } from "./edit-item-price-sheet";
import { OrderCustomItemSheet } from "./order-custom-item-sheet";
import type { OrderItem } from "../types/order.type";
import { Colors } from "@/shared/constants/colors";
import { getApiErrorMessage } from "@/shared/api/get-api-error-message";
import { Thumb } from "@/shared/ui/thumb";
import { askToOwe, OrderWillOweError } from "../lib/order-will-owe";

type Props = {
  orderId: string;
  items: OrderItem[];
  currency?: string;
  isLocked?: boolean;
  /** A paid order: items can be added to or raised (asked first, since it
   * goes back to awaiting payment), not lowered, removed or repriced. */
  growOnly?: boolean;
};

export function OrderItemsList({
  orderId,
  items,
  currency,
  isLocked,
  growOnly = false,
}: Props) {
  const { money } = useFormatMoney();
  const updateItem = useUpdateOrderItem();
  const removeItem = useRemoveOrderItem();
  const updateCustomItem = useUpdateOrderCustomItem();
  const removeCustomItem = useRemoveOrderCustomItem();
  const [pendingId, setPendingId] = useState<string | null>(null);
  const [editPriceItem, setEditPriceItem] = useState<OrderItem | null>(null);
  const [customItemSheet, setCustomItemSheet] = useState<
    | {
        itemId: string;
        name: string;
        unitPrice: string | number;
        quantity: number;
      }
    | null
    | "new"
  >(null);
  const [editingQty, setEditingQty] = useState<{
    id: string;
    value: string;
  } | null>(null);

  const setQty = (item: OrderItem, quantity: number, acceptOwing?: boolean) =>
    item.isCustom
      ? updateCustomItem.mutateAsync({
          orderId,
          itemId: item.id,
          quantity,
          acceptOwing,
        })
      : updateItem.mutateAsync({
          orderId,
          itemId: item.id,
          quantity,
          acceptOwing,
        });

  const handleQty = async (item: OrderItem, newQty: number) => {
    if (newQty <= 0) return;
    if (growOnly && newQty < item.quantity) {
      Alert.alert(
        "This order is paid",
        "Items can be added to it, but not taken off. To give money back, refund it.",
      );
      return;
    }
    setPendingId(item.id);
    try {
      try {
        await setQty(item, newQty);
      } catch (e) {
        // A paid order: ask before it goes back to awaiting payment.
        if (!(e instanceof OrderWillOweError)) throw e;
        const what = `${newQty - item.quantity} × ${item.name}`;
        if (!(await askToOwe(e, what, (n) => money(n, currency)))) return;
        await setQty(item, newQty, true);
      }
    } catch (e: any) {
      Alert.alert("Error", e.message);
    } finally {
      setPendingId(null);
    }
  };

  const commitQty = async (item: OrderItem) => {
    if (!editingQty || editingQty.id !== item.id) return;
    const parsed = parseInt(editingQty.value, 10);
    setEditingQty(null);
    if (isNaN(parsed) || parsed <= 0 || parsed === item.quantity) return;
    await handleQty(item, parsed);
  };

  const handleRemove = (item: OrderItem) => {
    const removeMutation = item.isCustom ? removeCustomItem : removeItem;

    if (Platform.OS === "web") {
      const confirmed = window.confirm(
        `Remove "${item.name}" from this order?`,
      );
      if (!confirmed) return;
      setPendingId(item.id);
      removeMutation
        .mutateAsync({ orderId, itemId: item.id })
        .catch((e: any) => window.alert(getApiErrorMessage(e) ?? "Could not remove item — please try again."))
        .finally(() => setPendingId(null));
      return;
    }

    Alert.alert(
      "Remove item?",
      `Remove "${item.name}" from this order?`,
      [
        { text: "Cancel", style: "cancel" },
        {
          text: "Remove",
          style: "destructive",
          onPress: async () => {
            setPendingId(item.id);
            try {
              await removeMutation.mutateAsync({ orderId, itemId: item.id });
            } catch (e: any) {
              Alert.alert("Error", e.message);
            } finally {
              setPendingId(null);
            }
          },
        },
      ],
      { cancelable: true },
    );
  };

  if (!items.length) {
    return <Text style={styles.empty}>No items on this order.</Text>;
  }

  return (
    <View style={styles.list}>
      {items.map((item, index) => {
        const isBusy = pendingId === item.id;
        const isEditingThisQty = editingQty?.id === item.id;

        return (
          <View
            key={item.id}
            style={[styles.item, index < items.length - 1 && styles.divider]}
          >
            {/* The photo when there is one; no grey placeholder box. */}
            <Thumb uri={item.imageUrl} />

            {/* Info */}
            <View style={styles.info}>
              <View style={styles.nameRow}>
                <Text style={styles.itemName} numberOfLines={2}>
                  {item.name}
                  {item.isCustom && (
                    <Text style={styles.customBadge}> · Custom</Text>
                  )}
                </Text>
                <Text style={styles.lineTotal}>
                  {money(Number(item.lineTotal ?? 0), currency)}
                </Text>
              </View>

              <View style={styles.priceRow}>
                <Pressable
                  onPress={() => {
                    if (isLocked || growOnly) return;
                    if (item.isCustom) {
                      setCustomItemSheet({
                        itemId: item.id,
                        name: item.name,
                        unitPrice: item.unitPrice ?? 0,
                        quantity: item.quantity,
                      });
                    } else {
                      setEditPriceItem(item);
                    }
                  }}
                  disabled={isLocked || growOnly}
                >
                  <Text style={styles.sub}>
                    {item.quantity} ×{" "}
                    <Text
                      style={!isLocked && !growOnly && styles.unitPriceEditable}
                    >
                      {money(Number(item.unitPrice ?? 0), currency)}
                    </Text>
                    {item.sku ? ` · ${item.sku}` : ""}
                  </Text>
                </Pressable>
              </View>

              {/* Qty controls */}
              {isLocked ? null : (
                <View style={styles.qtyRow}>
                  {!growOnly && (
                    <Pressable
                      style={[
                        styles.qtyBtn,
                        (isBusy || item.quantity <= 1) &&
                          styles.qtyBtnDisabled,
                      ]}
                      onPress={() => handleQty(item, item.quantity - 1)}
                      disabled={isBusy || item.quantity <= 1}
                    >
                      <Feather
                        name="minus"
                        size={16}
                        color={Colors.foreground}
                      />
                    </Pressable>
                  )}

                  {isEditingThisQty ? (
                    <TextInput
                      style={styles.qtyInput}
                      value={editingQty.value}
                      onChangeText={(v) =>
                        setEditingQty({ id: item.id, value: v })
                      }
                      onBlur={() => commitQty(item)}
                      onSubmitEditing={() => commitQty(item)}
                      keyboardType="number-pad"
                      autoFocus
                      selectTextOnFocus
                    />
                  ) : (
                    <Pressable
                      onPress={() =>
                        setEditingQty({
                          id: item.id,
                          value: String(item.quantity),
                        })
                      }
                      style={styles.qtyDisplay}
                    >
                      <Text style={styles.qty}>{item.quantity}</Text>
                    </Pressable>
                  )}

                  <Pressable
                    style={[styles.qtyBtn, isBusy && styles.qtyBtnDisabled]}
                    onPress={() => handleQty(item, item.quantity + 1)}
                    disabled={isBusy}
                  >
                    <Feather name="plus" size={16} color={Colors.foreground} />
                  </Pressable>

                  {growOnly ? (
                    isBusy && (
                      <ActivityIndicator
                        size="small"
                        color={Colors.foregroundMuted}
                        style={styles.remove}
                      />
                    )
                  ) : (
                    <Pressable
                      onPress={() => handleRemove(item)}
                      disabled={isBusy}
                      hitSlop={8}
                      style={styles.remove}
                      accessibilityLabel={`Remove ${item.name}`}
                    >
                      {isBusy ? (
                        <ActivityIndicator size="small" color={Colors.error} />
                      ) : (
                        <Text style={styles.removeText}>Remove</Text>
                      )}
                    </Pressable>
                  )}
                </View>
              )}
            </View>
          </View>
        );
      })}

      {editPriceItem && (
        <EditItemPriceSheet
          open={!!editPriceItem}
          onClose={() => setEditPriceItem(null)}
          orderId={orderId}
          item={editPriceItem}
          currency={currency}
        />
      )}

      {customItemSheet && (
        <OrderCustomItemSheet
          open={!!customItemSheet}
          onClose={() => setCustomItemSheet(null)}
          orderId={orderId}
          currency={currency}
          editing={customItemSheet === "new" ? null : customItemSheet}
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  list: {},
  empty: { fontSize: 14, color: Colors.foregroundMuted, paddingVertical: 8 },
  item: { flexDirection: "row", gap: 12, paddingVertical: 12 },
  divider: { borderBottomWidth: 1, borderBottomColor: Colors.borderLight },
  image: {
    width: 44,
    height: 44,
    borderRadius: 8,
    backgroundColor: Colors.muted,
  },
  info: { flex: 1, gap: 3 },
  nameRow: {
    flexDirection: "row",
    alignItems: "flex-start",
    justifyContent: "space-between",
    gap: 12,
  },
  itemName: {
    flex: 1,
    fontSize: 15,
    fontWeight: "500",
    color: Colors.foreground,
  },
  customBadge: {
    fontSize: 13,
    fontWeight: "400",
    color: Colors.foregroundMuted,
  },
  priceRow: { flexDirection: "row", alignItems: "center" },
  sub: {
    fontSize: 13,
    color: Colors.foregroundMuted,
    fontVariant: ["tabular-nums"],
  },
  unitPriceEditable: { color: Colors.primary },
  lineTotal: {
    fontSize: 15,
    fontWeight: "500",
    color: Colors.foreground,
    fontVariant: ["tabular-nums"],
  },
  qtyRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    marginTop: 6,
  },
  qtyBtn: {
    width: 32,
    height: 32,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: Colors.border,
    alignItems: "center",
    justifyContent: "center",
  },
  qtyBtnDisabled: { opacity: 0.4 },
  remove: { marginLeft: "auto" },
  removeText: { fontSize: 14, fontWeight: "500", color: Colors.error },
  qtyDisplay: {
    minWidth: 32,
    height: 30,
    alignItems: "center",
    justifyContent: "center",
  },
  qty: {
    fontSize: 14,
    fontWeight: "600",
    color: Colors.foreground,
    textAlign: "center",
  },
  qtyInput: {
    width: 48,
    height: 32,
    borderWidth: 1,
    borderColor: Colors.primary,
    borderRadius: 8,
    textAlign: "center",
    fontSize: 14,
    fontWeight: "600",
    color: Colors.foreground,
    paddingHorizontal: 4,
  },
});
