import { View, Text, Pressable, StyleSheet } from "react-native";
import { Feather } from "@expo/vector-icons";
import { Colors } from "@/shared/constants/colors";
import { SheetModal } from "@/shared/ui/sheet-modal";

export type Option<T extends string> = {
  label: string;
  value: T;
  /** A status colour, shown as a dot before the label. */
  color?: string;
  /** One line under the label, saying what choosing it does. */
  description?: string;
};

/**
 * Pick one value from a short list, opened from a tap-to-edit row
 * (redesign, 2026-11-06): a quote's status, say. The current value is
 * ticked; choosing another calls onSelect and closes.
 */
export function OptionSheet<T extends string>({
  open,
  title,
  options,
  value,
  onSelect,
  onClose,
}: {
  open: boolean;
  title: string;
  options: Option<T>[];
  value: T | null | undefined;
  onSelect: (value: T) => void;
  onClose: () => void;
}) {
  return (
    <SheetModal visible={open} onClose={onClose}>
      <Text style={styles.title}>{title}</Text>
      <View style={styles.list}>
        {options.map((o, i) => {
          const selected = o.value === value;
          return (
            <Pressable
              key={o.value}
              accessibilityRole="radio"
              accessibilityState={{ selected }}
              style={({ pressed }) => [
                styles.row,
                i < options.length - 1 && styles.divider,
                pressed && styles.pressed,
              ]}
              onPress={() => {
                onClose();
                if (!selected) onSelect(o.value);
              }}
            >
              {o.color ? (
                <View style={[styles.dot, { backgroundColor: o.color }]} />
              ) : null}
              <View style={styles.text}>
                <Text style={[styles.label, selected && styles.labelSelected]}>
                  {o.label}
                </Text>
                {o.description ? (
                  <Text style={styles.description}>{o.description}</Text>
                ) : null}
              </View>
              {selected ? (
                <Feather name="check" size={20} color={Colors.primary} />
              ) : null}
            </Pressable>
          );
        })}
      </View>
    </SheetModal>
  );
}

const styles = StyleSheet.create({
  title: { fontSize: 17, fontWeight: "600", color: Colors.foreground },
  list: { marginTop: 8 },
  row: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    minHeight: 54,
    paddingVertical: 8,
  },
  divider: { borderBottomWidth: 1, borderBottomColor: Colors.borderLight },
  pressed: { opacity: 0.6 },
  dot: { width: 8, height: 8, borderRadius: 4 },
  text: { flex: 1, gap: 2 },
  label: { fontSize: 16, fontWeight: "500", color: Colors.foreground },
  labelSelected: { fontWeight: "600" },
  description: { fontSize: 13, color: Colors.foregroundMuted },
});
