import {
  View,
  Text,
  Pressable,
  StyleSheet,
  Alert,
  ActivityIndicator,
  TextInput,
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
import { bundlePickLabel, bundlePicksOf } from "../lib/bundle-picks";
import { Colors } from "@/shared/constants/colors";
import { Thumb } from "@/shared/ui/thumb";
import { shownSku } from "@/features/products/lib/generated-sku";
import {
  askToKeepDifference,
  askToOwe,
  askToTakeOff,
  BelowPaidError,
  confirm,
  NEEDS_CUSTOMER,
  OrderWillOweError,
  type PaidEditFlags,
} from "../lib/paid-order-edits";

type Props = {
  orderId: string;
  items: OrderItem[];
  currency?: string;
  isLocked?: boolean;
  /** A paid order: what comes off (or down) is kept as the customer's
   * store credit, what goes on is owed, both asked first. Prices stay as
   * they were paid. */
  paid?: boolean;
  /** Someone to hold store credit: needed to take anything off a paid
   * order, or to take a part-paid one below what's been paid. */
  hasCustomer?: boolean;
};

type EditCall = (flags: PaidEditFlags) => Promise<unknown>;

export function OrderItemsList({
  orderId,
  items,
  currency,
  isLocked,
  paid = false,
  hasCustomer = false,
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

  const fmt = (major: number) => money(major, currency);

  const setQty =
    (item: OrderItem, quantity: number): EditCall =>
    (flags) =>
      item.isCustom
        ? updateCustomItem.mutateAsync({
            orderId,
            itemId: item.id,
            quantity,
            ...flags,
          })
        : updateItem.mutateAsync({
            orderId,
            itemId: item.id,
            quantity,
            ...flags,
          });

  /** Runs an edit on one line, with the line busy meanwhile. */
  const run = async (item: OrderItem, edit: () => Promise<unknown>) => {
    setPendingId(item.id);
    try {
      await edit();
    } catch (e: any) {
      Alert.alert("Error", e.message);
    } finally {
      setPendingId(null);
    }
  };

  /**
   * An edit that lowers the order. On a paid order it asks first, since
   * what comes off is kept as the customer's store credit. Otherwise it
   * goes ahead, and asks only if it would take the order below what's been
   * paid. `value` is what comes off, in major units.
   */
  const lower = async (
    item: OrderItem,
    what: string,
    value: number,
    call: EditCall,
  ) => {
    if (paid) {
      if (!hasCustomer) {
        Alert.alert("This order is paid", NEEDS_CUSTOMER);
        return;
      }
      if (!(await askToTakeOff(what, fmt(value)))) return;
      return run(item, () => call({ keepExtraAsCredit: true }));
    }
    return run(item, async () => {
      try {
        await call({});
      } catch (e) {
        if (!(e instanceof BelowPaidError)) throw e;
        if (!(await askToKeepDifference(e, fmt, { hasCustomer }))) return;
        await call({ keepExtraAsCredit: true });
      }
    });
  };

  /** An edit that raises the order. On a paid order the server refuses it
   * with what would be owed, and it's asked before going ahead. */
  const raise = (item: OrderItem, what: string, call: EditCall) =>
    run(item, async () => {
      try {
        await call({});
      } catch (e) {
        if (!(e instanceof OrderWillOweError)) throw e;
        if (!(await askToOwe(e, what, fmt))) return;
        await call({ acceptOwing: true });
      }
    });

  const handleQty = async (item: OrderItem, newQty: number) => {
    if (newQty <= 0 || newQty === item.quantity) return;
    const unit = Number(item.unitPrice ?? 0);
    const diff = Math.abs(newQty - item.quantity);
    const what = `${diff} × ${item.name}`;
    return newQty < item.quantity
      ? lower(item, what, unit * diff, setQty(item, newQty))
      : raise(item, what, setQty(item, newQty));
  };

  const commitQty = async (item: OrderItem) => {
    if (!editingQty || editingQty.id !== item.id) return;
    const parsed = parseInt(editingQty.value, 10);
    setEditingQty(null);
    if (isNaN(parsed) || parsed <= 0 || parsed === item.quantity) return;
    await handleQty(item, parsed);
  };

  const handleRemove = async (item: OrderItem) => {
    const removeMutation = item.isCustom ? removeCustomItem : removeItem;
    const call: EditCall = (flags) =>
      removeMutation.mutateAsync({
        orderId,
        itemId: item.id,
        keepExtraAsCredit: flags.keepExtraAsCredit,
      });
    // A paid order asks once, about the credit; otherwise confirm first.
    if (
      !paid &&
      !(await confirm(
        "Remove item?",
        `Remove "${item.name}" from this order?`,
        "Remove",
      ))
    ) {
      return;
    }
    return lower(item, item.name, Number(item.lineTotal ?? 0), call);
  };

  if (!items.length) {
    return <Text style={styles.empty}>No items on this order.</Text>;
  }

  return (
    <View style={styles.list}>
      {items.map((item, index) => {
        const isBusy = pendingId === item.id;
        const isEditingThisQty = editingQty?.id === item.id;
        // What's inside a bundle line. Its quantity is changed by removing
        // and adding it again, so it has no quantity buttons.
        const picks = bundlePicksOf(item.metadata);
        // What came back on a return, and what was refunded (money or
        // store credit), as admin #261. A line back in full is faded.
        const returned = Number(item.returnedQuantity ?? 0);
        const refunded = Number(item.refundedQuantity ?? 0);
        const allBack =
          Number(item.quantity) > 0 &&
          Math.max(returned, refunded) >= Number(item.quantity);

        return (
          <View
            key={item.id}
            style={[
              styles.item,
              index < items.length - 1 && styles.divider,
              allBack && styles.allBack,
            ]}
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

              {picks.map((pick, i) => (
                <Text key={i} style={styles.pick} numberOfLines={1}>
                  {bundlePickLabel(pick)}
                </Text>
              ))}

              {returned > 0 || refunded > 0 ? (
                <Text style={styles.pick} numberOfLines={1}>
                  ↶{" "}
                  {[
                    returned > 0 ? `${returned} returned` : null,
                    refunded > 0 ? `${refunded} refunded` : null,
                  ]
                    .filter(Boolean)
                    .join(" · ")}
                </Text>
              ) : null}

              <View style={styles.priceRow}>
                <Pressable
                  onPress={() => {
                    if (isLocked || paid) return;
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
                  disabled={isLocked || paid}
                >
                  <Text style={styles.sub}>
                    {item.quantity} ×{" "}
                    <Text
                      style={!isLocked && !paid && styles.unitPriceEditable}
                    >
                      {money(Number(item.unitPrice ?? 0), currency)}
                    </Text>
                    {shownSku(item.sku, item.productId, item.variantId)
                      ? ` · ${item.sku}`
                      : ""}
                  </Text>
                </Pressable>
              </View>

              {/* Qty controls */}
              {isLocked ? null : (
                <View style={styles.qtyRow}>
                  {picks.length === 0 && (
                    <>
                      <Pressable
                        style={[
                          styles.qtyBtn,
                          (isBusy || item.quantity <= 1) &&
                            styles.qtyBtnDisabled,
                        ]}
                        onPress={() => handleQty(item, item.quantity - 1)}
                        disabled={isBusy || item.quantity <= 1}
                        accessibilityLabel={`One fewer ${item.name}`}
                      >
                        <Feather
                          name="minus"
                          size={16}
                          color={Colors.foreground}
                        />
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
                        <Feather
                          name="plus"
                          size={16}
                          color={Colors.foreground}
                        />
                      </Pressable>
                    </>
                  )}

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
          hasCustomer={hasCustomer}
        />
      )}

      {customItemSheet && (
        <OrderCustomItemSheet
          open={!!customItemSheet}
          onClose={() => setCustomItemSheet(null)}
          orderId={orderId}
          currency={currency}
          editing={customItemSheet === "new" ? null : customItemSheet}
          hasCustomer={hasCustomer}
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
  pick: {
    fontSize: 12,
    color: Colors.foregroundMuted,
  },
  allBack: { opacity: 0.6 },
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
