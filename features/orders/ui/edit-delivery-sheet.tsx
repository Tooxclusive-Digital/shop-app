import { View, Text, Pressable, StyleSheet, TextInput } from "react-native";
import { useState } from "react";
import { Feather } from "@expo/vector-icons";
import { Button } from "@/shared/ui/button";
import { SheetModal } from "@/shared/ui/sheet-modal";
import { useFormatMoney } from "@/shared/hooks/use-format-money";
import { getApiErrorMessage } from "@/shared/api/get-api-error-message";
import { useSetOrderDelivery } from "../hooks/use-update-order-customer-shipping";
import { attemptPaidEdit } from "../lib/paid-order-edits";
import {
  DeliveryMethodChoices,
  PickupLocationChoices,
} from "./delivery-method-choices";
import type { OrderDeliveryMethod } from "../lib/order-delivery";
import type { Order } from "../types/order.type";


type Props = {
  onClose: () => void;
  order: Pick<
    Order,
    | "id"
    | "currency"
    | "deliveryMethodType"
    | "shippingMethodLabel"
    | "pickupLocationId"
    | "shippingTotal"
  >;
  /** Sent for dispatch, closed, or paid and not entered by hand: the
   * delivery fee can't change. */
  feeLocked: boolean;
  /** Someone to hold store credit, should a paid order's fee come down. */
  hasCustomer?: boolean;
};

/**
 * How the order reaches the customer: Delivery (with its method and fee),
 * Pickup (from which location) or In store. As admin's delivery editor
 * (#146). Mounted only while open, so it starts from the order as it is.
 */
export function EditDeliverySheet({
  onClose,
  order,
  feeLocked,
  hasCustomer = false,
}: Props) {
  const { money } = useFormatMoney();
  const setDelivery = useSetOrderDelivery();

  const currentFee = Number(order.shippingTotal ?? 0);
  // Pickup and in-store orders carry no delivery fee, so a fee that can't
  // be removed rules them out.
  const keepsFee = feeLocked && currentFee > 0;

  const [type, setType] = useState<OrderDeliveryMethod>(
    order.deliveryMethodType ?? "shipping",
  );
  const [methodLabel, setMethodLabel] = useState(
    order.deliveryMethodType === "shipping"
      ? (order.shippingMethodLabel ?? "")
      : "",
  );
  const [fee, setFee] = useState(currentFee > 0 ? String(currentFee) : "");
  const [pickupLocationId, setPickupLocationId] = useState(
    order.pickupLocationId ?? "",
  );
  const [error, setError] = useState<string | null>(null);

  const handleSave = async () => {
    let feeValue: number | undefined;
    if (type === "shipping" && !feeLocked) {
      feeValue = fee.trim() === "" ? 0 : Number(fee);
      if (Number.isNaN(feeValue) || feeValue < 0) {
        setError("Enter a valid delivery fee");
        return;
      }
    }
    if (type === "pickup" && !pickupLocationId) {
      setError("Choose a pickup location");
      return;
    }
    setError(null);
    try {
      // A paid order's fee change asks first: down keeps the difference
      // as store credit, up leaves the order owing (admin #277).
      const saved = await attemptPaidEdit(
        (flags) =>
          setDelivery.mutateAsync({
            orderId: order.id,
            type,
            methodLabel: type === "shipping" ? methodLabel.trim() || null : null,
            pickupLocationId: type === "pickup" ? pickupLocationId : null,
            fee: feeValue,
            ...flags,
          }),
        {
          money: (n) => money(n, order.currency),
          hasCustomer,
          edit: "That delivery change",
        },
      );
      if (!saved) return;
      onClose();
    } catch (e: any) {
      setError(getApiErrorMessage(e) ?? "Could not update delivery.");
    }
  };

  return (
    <SheetModal
      visible
      onClose={onClose}
      keyboardAvoiding
      padded={false}
      showHandle
    >
      <View style={styles.header}>
        <Text style={styles.title}>Delivery</Text>
        <Pressable onPress={onClose} hitSlop={8}>
          <Feather name="x" size={22} color="#8888a0" />
        </Pressable>
      </View>

      <View style={styles.body}>
        <DeliveryMethodChoices
          value={type}
          onChange={(v) => {
            setType(v);
            setError(null);
          }}
          onlyDelivery={keepsFee}
        />

        {keepsFee && (
          <Text style={styles.hint}>
            This order&apos;s {money(currentFee, order.currency)} delivery fee
            can&apos;t be removed now, so it stays a delivery.
          </Text>
        )}

        {type === "shipping" && (
          <>
            <Text style={styles.label}>Method (optional)</Text>
            <TextInput
              style={styles.input}
              value={methodLabel}
              maxLength={120}
              onChangeText={setMethodLabel}
              placeholder="e.g. GIG Logistics, dispatch rider"
              placeholderTextColor="#8888a0"
            />
            <Text style={styles.label}>
              Delivery fee ({order.currency ?? "NGN"})
            </Text>
            <TextInput
              style={[styles.input, feeLocked && styles.inputDisabled]}
              value={fee}
              editable={!feeLocked}
              onChangeText={(v) => {
                setFee(v);
                setError(null);
              }}
              keyboardType="decimal-pad"
              placeholder="0"
              placeholderTextColor="#8888a0"
            />
            {feeLocked && (
              <Text style={styles.hint}>
                The fee can&apos;t change at this stage of the order.
              </Text>
            )}
          </>
        )}

        {type === "pickup" && (
          <>
            <Text style={styles.label}>Pickup location</Text>
            <PickupLocationChoices
              value={pickupLocationId || null}
              onChange={(id) => {
                setPickupLocationId(id);
                setError(null);
              }}
            />
          </>
        )}

        {error && (
          <View style={styles.errorBox}>
            <Text style={styles.errorText}>{error}</Text>
          </View>
        )}

        <Button onPress={handleSave} loading={setDelivery.isPending}>
          Save
        </Button>
      </View>
    </SheetModal>
  );
}

const styles = StyleSheet.create({
  header: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    padding: 16,
    borderBottomWidth: 1,
    borderBottomColor: "#f4f4f8",
  },
  title: { fontSize: 17, fontWeight: "600", color: "#1a1a2e" },
  body: { padding: 20, gap: 12 },
  hint: { fontSize: 12, color: "#8888a0" },
  label: { fontSize: 12, fontWeight: "600", color: "#8888a0" },
  input: {
    borderWidth: 1,
    borderColor: "#e2e2ef",
    borderRadius: 12,
    paddingHorizontal: 14,
    height: 48,
    fontSize: 16,
    color: "#1a1a2e",
    backgroundColor: "#f9f9fb",
  },
  inputDisabled: { opacity: 0.6 },
  errorBox: {
    backgroundColor: "#fef2f2",
    borderRadius: 10,
    borderWidth: 1,
    borderColor: "#fecaca",
    padding: 12,
  },
  errorText: { fontSize: 13, color: "#dc2626" },
});
