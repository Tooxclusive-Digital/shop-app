import { View, Text, Pressable, StyleSheet } from "react-native";
import { Feather } from "@expo/vector-icons";
import { Colors } from "@/shared/constants/colors";
import { useGetPickupLocations } from "@/features/shipping/pickup/hooks/use-pickup-locations";
import type { OrderDeliveryMethod } from "../lib/order-delivery";

export const DELIVERY_CHOICES: {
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

/**
 * Delivery, Pickup or In store, as admin's DeliveryMethodChoices: the
 * order page's Delivery editor and Create order from quote share it.
 * `onlyDelivery` greys out the other two, for an order whose delivery fee
 * makes it a delivery.
 */
export function DeliveryMethodChoices({
  value,
  onChange,
  onlyDelivery = false,
}: {
  value: OrderDeliveryMethod | null;
  onChange: (value: OrderDeliveryMethod) => void;
  onlyDelivery?: boolean;
}) {
  return (
    <View style={styles.list}>
      {DELIVERY_CHOICES.map((choice) => {
        const disabled = onlyDelivery && choice.value !== "shipping";
        const selected = value === choice.value;
        return (
          <Pressable
            key={choice.value}
            disabled={disabled}
            onPress={() => onChange(choice.value)}
            accessibilityRole="radio"
            accessibilityState={{ selected, disabled }}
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
              <Text style={styles.choiceDescription}>{choice.description}</Text>
            </View>
          </Pressable>
        );
      })}
    </View>
  );
}

/** The store's active pickup locations to choose from, or a note when
 * there are none. */
export function PickupLocationChoices({
  value,
  onChange,
}: {
  value: string | null;
  onChange: (id: string) => void;
}) {
  const { data: pickupLocations = [], isLoading } = useGetPickupLocations();
  const active = pickupLocations.filter((p) => p.isActive);

  if (!isLoading && active.length === 0) {
    return (
      <Text style={styles.hint}>
        This store has no pickup locations yet. Add one under Shipping → Pickup.
      </Text>
    );
  }
  return (
    <View style={styles.pickupList}>
      {active.map((p) => {
        const selected = value === p.id;
        return (
          <Pressable
            key={p.id}
            onPress={() => onChange(p.id)}
            accessibilityRole="radio"
            accessibilityState={{ selected }}
            style={[styles.pickupRow, selected && styles.choiceSelected]}
          >
            <Text style={styles.pickupName}>{p.name}</Text>
            {selected && (
              <Feather name="check" size={16} color={Colors.primary} />
            )}
          </Pressable>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  list: { gap: 12 },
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
});
