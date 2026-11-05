import { useState } from "react";
import { View, Pressable, TextInput, StyleSheet } from "react-native";
import { Feather } from "@expo/vector-icons";
import { Colors } from "@/shared/constants/colors";

type Props = {
  value: number;
  onChange: (qty: number) => void;
  /** − stops here. A picker passes 0 so − at 1 drops the item. Typing
   * only ever commits 1 or more. */
  min?: number;
  /** Caps both + and typing. */
  max?: number;
  /** Names the item in the buttons' labels for screen readers. */
  itemName?: string | null;
};

/**
 * − / typed quantity / +, as admin's QuantityStepper. Typing keeps a
 * draft, so the field can be cleared on the way to a new number without
 * the quantity jumping; leaving the field puts back the last committed
 * value.
 */
export function QuantityStepper({
  value,
  onChange,
  min = 1,
  max,
  itemName,
}: Props) {
  // null while not typing, so the field always follows value.
  const [draft, setDraft] = useState<string | null>(null);
  const name = itemName || "item";
  const atMin = value <= min;
  const atMax = max != null && value >= max;

  return (
    <View style={styles.stepper}>
      <Pressable
        style={[styles.button, atMin && styles.disabled]}
        disabled={atMin}
        onPress={() => onChange(value - 1)}
        accessibilityLabel={`One fewer ${name}`}
        hitSlop={4}
      >
        <Feather name="minus" size={14} color={Colors.foreground} />
      </Pressable>
      <TextInput
        style={styles.input}
        value={draft ?? String(value)}
        keyboardType="number-pad"
        selectTextOnFocus
        accessibilityLabel={`Quantity of ${name}`}
        onChangeText={(t) => {
          const text = t.replace(/\D/g, "");
          const n = max != null ? Math.min(Number(text), max) : Number(text);
          if (n < 1) {
            setDraft(text);
            return;
          }
          setDraft(String(n));
          if (n !== value) onChange(n);
        }}
        onBlur={() => setDraft(null)}
      />
      <Pressable
        style={[styles.button, atMax && styles.disabled]}
        disabled={atMax}
        onPress={() => onChange(value + 1)}
        accessibilityLabel={`One more ${name}`}
        hitSlop={4}
      >
        <Feather name="plus" size={14} color={Colors.foreground} />
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  stepper: {
    flexDirection: "row",
    alignItems: "center",
    height: 32,
    borderWidth: 1,
    borderColor: Colors.border,
    borderRadius: 8,
    backgroundColor: Colors.card,
    flexShrink: 0,
  },
  button: {
    width: 32,
    height: 30,
    alignItems: "center",
    justifyContent: "center",
  },
  disabled: { opacity: 0.35 },
  input: {
    width: 40,
    height: 30,
    padding: 0,
    textAlign: "center",
    fontSize: 14,
    fontWeight: "600",
    color: Colors.foreground,
  },
});
