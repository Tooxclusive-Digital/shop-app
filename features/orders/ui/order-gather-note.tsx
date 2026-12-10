import { View, Text, StyleSheet } from "react-native";
import { Feather } from "@expo/vector-icons";
import { Colors } from "@/shared/constants/colors";
import type { OrderGather } from "../types/order.type";

/**
 * What to bring to where the order ships from before it goes, as admin's
 * OrderGatherCard (#263): an online order holds what its location lacks
 * at the store's other locations. Nothing when it's all there, and gone
 * once the order is fulfilled (the backend stops sending it).
 */
export function OrderGatherNote({
  gather,
  shipsFrom,
}: {
  gather?: OrderGather[];
  shipsFrom?: string | null;
}) {
  if (!gather?.length) return null;
  return (
    <View style={styles.box}>
      <Feather name="repeat" size={16} color={Colors.warning} />
      <View style={styles.body}>
        <Text style={styles.title}>
          Bring these to {shipsFrom ?? "the shipping location"} before sending
        </Text>
        {gather.map((g) => (
          <Text key={g.locationId} style={styles.line}>
            <Text style={styles.from}>From {g.locationName}: </Text>
            {g.items.map((i) => `${i.name} × ${i.quantity}`).join(", ")}
          </Text>
        ))}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  // A tinted callout keeps its border (redesign rule).
  box: {
    flexDirection: "row",
    gap: 10,
    padding: 12,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: "rgba(217, 119, 6, 0.4)",
    backgroundColor: "rgba(217, 119, 6, 0.06)",
  },
  body: { flex: 1, gap: 6 },
  title: { fontSize: 14, fontWeight: "600", color: Colors.foreground },
  line: { fontSize: 13, lineHeight: 18, color: Colors.foreground },
  from: { color: Colors.foregroundMuted },
});
