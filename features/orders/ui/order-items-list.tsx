import {
  View,
  Text,
  Image,
  Pressable,
  StyleSheet,
  Alert,
  ActivityIndicator,
  TextInput,
  Platform,
} from "react-native";
import { useState } from "react";
import { Feather } from "@expo/vector-icons";
import { useUpdateOrderItem, useRemoveOrderItem } from "../hooks/use-orders";
import { formatMoneyNGN } from "@/shared/utils/format-naira";
import { EditItemPriceSheet } from "./edit-item-price-sheet";
import type { OrderItem } from "../types/order.type";
import { Colors } from "@/shared/constants/colors";
import { getApiErrorMessage } from "@/shared/api/get-api-error-message";

type Props = {
  orderId: string;
  items: OrderItem[];
  currency?: string;
  isLocked?: boolean;
};

export function OrderItemsList({ orderId, items, currency, isLocked }: Props) {
  const updateItem = useUpdateOrderItem();
  const removeItem = useRemoveOrderItem();
  const [pendingId, setPendingId] = useState<string | null>(null);
  const [editPriceItem, setEditPriceItem] = useState<OrderItem | null>(null);
  const [editingQty, setEditingQty] = useState<{
    id: string;
    value: string;
  } | null>(null);

  const handleQty = async (item: OrderItem, newQty: number) => {
    if (newQty <= 0) return;
    setPendingId(item.id);
    try {
      await updateItem.mutateAsync({
        orderId,
        itemId: item.id,
        quantity: newQty,
      });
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
    if (Platform.OS === "web") {
      const confirmed = window.confirm(
        `Remove "${item.name}" from this order?`,
      );
      if (!confirmed) return;
      setPendingId(item.id);
      removeItem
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
              await removeItem.mutateAsync({ orderId, itemId: item.id });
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
      {items.map((item) => {
        const isBusy = pendingId === item.id;
        const isEditingThisQty = editingQty?.id === item.id;

        return (
          <View key={item.id} style={styles.item}>
            {/* Image */}
            {item.imageUrl ? (
              <Image source={{ uri: item.imageUrl }} style={styles.image} />
            ) : (
              <View style={styles.imagePlaceholder}>
                <Feather name="box" size={20} color={Colors.border} />
              </View>
            )}

            {/* Info */}
            <View style={styles.info}>
              <View style={styles.nameRow}>
                <Text style={styles.itemName} numberOfLines={2}>
                  {item.name}
                </Text>
              </View>

              {item.sku && <Text style={styles.itemSku}>SKU: {item.sku}</Text>}

              <View style={styles.priceRow}>
                <Pressable
                  onPress={() => !isLocked && setEditPriceItem(item)}
                  disabled={isLocked}
                >
                  <Text style={styles.unitPrice}>
                    {formatMoneyNGN(Number(item.unitPrice ?? 0))}
                    {!isLocked && <Text style={styles.editHint}> · edit</Text>}
                  </Text>
                </Pressable>
                <Text style={styles.lineTotal}>
                  {formatMoneyNGN(Number(item.lineTotal ?? 0))}
                </Text>
              </View>

              {/* Qty controls */}
              {isLocked ? (
                <View style={styles.qtyRow}>
                  <Text style={styles.qtyLabel}>Qty:</Text>
                  <Text style={styles.qty}>{item.quantity}</Text>
                </View>
              ) : (
                <View style={styles.qtyRow}>
                  <Pressable
                    style={[
                      styles.qtyBtn,
                      (isBusy || item.quantity <= 1) && styles.qtyBtnDisabled,
                    ]}
                    onPress={() => handleQty(item, item.quantity - 1)}
                    disabled={isBusy || item.quantity <= 1}
                  >
                    <Feather name="minus" size={14} color={Colors.primary} />
                  </Pressable>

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
                    <Feather name="plus" size={14} color={Colors.primary} />
                  </Pressable>

                  <Pressable
                    onPress={() => handleRemove(item)}
                    disabled={isBusy}
                    hitSlop={8}
                  >
                    {isBusy ? (
                      <ActivityIndicator
                        size="small"
                        color={Colors.primary}
                        style={{ marginLeft: 4 }}
                      />
                    ) : (
                      <Feather
                        name="trash-2"
                        size={16}
                        color={Colors.error}
                      />
                    )}
                  </Pressable>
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
    </View>
  );
}

const styles = StyleSheet.create({
  list: { gap: 16 },
  empty: { fontSize: 13, color: Colors.placeholder },
  item: {
    flexDirection: "row",
    gap: 12,
    paddingVertical: 8,
    borderBottomWidth: 1,
    borderBottomColor: Colors.borderFaint,
  },
  image: {
    width: 56,
    height: 56,
    borderRadius: 10,
    backgroundColor: Colors.muted,
  },
  imagePlaceholder: {
    width: 56,
    height: 56,
    borderRadius: 10,
    backgroundColor: Colors.muted,
    alignItems: "center",
    justifyContent: "center",
  },
  info: { flex: 1, gap: 4 },
  nameRow: {
    flexDirection: "row",
    alignItems: "flex-start",
    justifyContent: "space-between",
    gap: 8,
  },
  itemName: {
    flex: 1,
    fontSize: 13,
    fontWeight: "600",
    color: Colors.foreground,
  },
  itemSku: { fontSize: 11, color: Colors.placeholder },
  priceRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  unitPrice: { fontSize: 12, color: Colors.primary },
  editHint: { fontSize: 10, color: Colors.placeholder },
  lineTotal: { fontSize: 13, fontWeight: "700", color: Colors.foreground },
  qtyRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    marginTop: 4,
  },
  qtyBtn: {
    width: 30,
    height: 30,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: Colors.border,
    backgroundColor: Colors.muted,
    alignItems: "center",
    justifyContent: "center",
  },
  qtyBtnDisabled: { opacity: 0.4 },
  qtyDisplay: {
    minWidth: 32,
    height: 30,
    alignItems: "center",
    justifyContent: "center",
  },
  qty: {
    fontSize: 14,
    fontWeight: "700",
    color: Colors.foreground,
    textAlign: "center",
  },
  qtyInput: {
    width: 48,
    height: 30,
    borderWidth: 1,
    borderColor: Colors.primary,
    borderRadius: 8,
    textAlign: "center",
    fontSize: 14,
    fontWeight: "700",
    color: Colors.foreground,
    backgroundColor: Colors.primaryLight,
    paddingHorizontal: 4,
  },
  qtyLabel: { fontSize: 12, color: Colors.placeholder },
});
