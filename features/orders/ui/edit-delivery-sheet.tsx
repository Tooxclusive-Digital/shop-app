import { View, Text, Pressable, StyleSheet, TextInput } from "react-native";
import { useState } from "react";
import { Feather } from "@expo/vector-icons";
import { Button } from "@/shared/ui/button";
import { SheetModal } from "@/shared/ui/sheet-modal";
import { useFormatMoney } from "@/shared/hooks/use-format-money";
import { getApiErrorMessage } from "@/shared/api/get-api-error-message";
import { Colors } from "@/shared/constants/colors";
import { useGetPickupLocations } from "@/features/shipping/pickup/hooks/use-pickup-locations";
import { useSetOrderDelivery } from "../hooks/use-update-order-customer-shipping";
import { attemptPaidEdit } from "../lib/paid-order-edits";
import type { OrderDeliveryMethod } from "../lib/order-delivery";
import type { Order } from "../types/order.type";

const CHOICES: {
  value: OrderDeliveryMethod;
  title: string;
  description: string;
}[] = [
  {
    value: "shipping",
    title: "Delivery",
    description: "Sent to the customer's address.",
  },
  {
    value: "pickup",
    title: "Pickup",
    description: "Collected from one of your pickup locations.",
  },
  {
    value: "in_store",
    title: "In store",
    description: "Handed over at the sale.",
  },
];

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
  const { data: pickupLocations = [], isLoading: pickupLoading } =
    useGetPickupLocations();
  const activePickups = pickupLocations.filter((p) => p.isActive);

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
        {CHOICES.map((choice) => {
          const disabled = keepsFee && choice.value !== "shipping";
          const selected = type === choice.value;
          return (
            <Pressable
              key={choice.value}
              disabled={disabled}
              onPress={() => {
                setType(choice.value);
                setError(null);
              }}
              style={[
                styles.choice,
                selected && styles.choiceSelected,
                disabled && styles.choiceDisabled,
              ]}
            >
              <View style={[styles.radio, selected && styles.radioOn]}>
                {selected && <View style={styles.radioDot} />}
              </View>
              <View style={styles.choiceText}>
                <Text style={styles.choiceTitle}>{choice.title}</Text>
                <Text style={styles.choiceDescription}>
                  {choice.description}
                </Text>
              </View>
            </Pressable>
          );
        })}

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
            {!pickupLoading && activePickups.length === 0 ? (
              <Text style={styles.hint}>
                This store has no pickup locations yet. Add one under Shipping →
                Pickup.
              </Text>
            ) : (
              <View style={styles.pickupList}>
                {activePickups.map((p) => {
                  const selected = pickupLocationId === p.id;
                  return (
                    <Pressable
                      key={p.id}
                      onPress={() => {
                        setPickupLocationId(p.id);
                        setError(null);
                      }}
                      style={[
                        styles.pickupRow,
                        selected && styles.choiceSelected,
                      ]}
                    >
                      <Text style={styles.pickupName}>{p.name}</Text>
                      {selected && (
                        <Feather
                          name="check"
                          size={16}
                          color={Colors.primary}
                        />
                      )}
                    </Pressable>
                  );
                })}
              </View>
            )}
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
  choice: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: 10,
    borderWidth: 1,
    borderColor: "#e2e2ef",
    borderRadius: 12,
    padding: 12,
  },
  choiceSelected: { borderColor: Colors.primary },
  choiceDisabled: { opacity: 0.5 },
  radio: {
    width: 18,
    height: 18,
    borderRadius: 9,
    borderWidth: 2,
    borderColor: "#c4c4d4",
    alignItems: "center",
    justifyContent: "center",
    marginTop: 1,
  },
  radioOn: { borderColor: Colors.primary },
  radioDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: Colors.primary,
  },
  choiceText: { flex: 1, gap: 2 },
  choiceTitle: { fontSize: 14, fontWeight: "600", color: "#1a1a2e" },
  choiceDescription: { fontSize: 12, color: "#8888a0" },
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
  pickupList: { gap: 8 },
  pickupRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    borderWidth: 1,
    borderColor: "#e2e2ef",
    borderRadius: 12,
    paddingHorizontal: 14,
    height: 48,
  },
  pickupName: { fontSize: 14, color: "#1a1a2e" },
  errorBox: {
    backgroundColor: "#fef2f2",
    borderRadius: 10,
    borderWidth: 1,
    borderColor: "#fecaca",
    padding: 12,
  },
  errorText: { fontSize: 13, color: "#dc2626" },
});
