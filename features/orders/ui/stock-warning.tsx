import { View, Text, Pressable, StyleSheet } from "react-native";
import { useState } from "react";
import { Ionicons } from "@expo/vector-icons";

type StockItem = {
  itemId: string;
  name: string;
  requested: number;
  sellable: number;
  shortfall: number;
  sufficient: boolean;
};

type Props = {
  insufficientItems: StockItem[];
  fulfillmentModel?: "stock_first" | "payment_first";
};

export function StockWarning({ insufficientItems, fulfillmentModel }: Props) {
  const [expanded, setExpanded] = useState(false);

  if (!insufficientItems.length) return null;

  return (
    <View style={styles.container}>
      {/* Header — tappable */}
      <Pressable style={styles.header} onPress={() => setExpanded((v) => !v)}>
        <Ionicons name="warning-outline" size={14} color="#d97706" />
        <Text style={styles.headerText}>
          {insufficientItems.length} item
          {insufficientItems.length > 1 ? "s" : ""} low on stock
        </Text>
        <Ionicons
          name={expanded ? "chevron-up" : "chevron-down"}
          size={14}
          color="#d97706"
          style={styles.chevron}
        />
      </Pressable>

      {/* Expanded rows */}
      {expanded && (
        <View style={styles.body}>
          {insufficientItems.map((item) => (
            <View key={item.itemId} style={styles.itemRow}>
              <Ionicons name="cube-outline" size={12} color="#d97706" />
              <View style={styles.itemInfo}>
                <Text style={styles.itemName} numberOfLines={1}>
                  {item.name}
                </Text>
                <Text style={styles.itemStock}>
                  Need {item.requested} · Have {item.sellable}
                </Text>
              </View>
              <View style={styles.shortfallBadge}>
                <Text style={styles.shortfallText}>-{item.shortfall}</Text>
              </View>
            </View>
          ))}

          {/* Footer note */}
          <View style={styles.footer}>
            <Text style={styles.footerText}>
              {fulfillmentModel === "payment_first" ? (
                <>
                  <Text style={styles.footerBold}>Payment first</Text>
                  {" — stock checked at fulfillment."}
                </>
              ) : (
                <>
                  <Text style={styles.footerBold}>Stock first</Text>
                  {" — restock before submitting."}
                </>
              )}
            </Text>
          </View>
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    borderRadius: 12,
    borderWidth: 1,
    borderColor: "#fde68a",
    backgroundColor: "#fffbeb",
    overflow: "hidden",
  },
  header: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 12,
    paddingVertical: 10,
    gap: 8,
  },
  headerText: {
    flex: 1,
    fontSize: 13,
    fontWeight: "600",
    color: "#d97706",
  },
  chevron: { marginLeft: "auto" },
  body: {
    borderTopWidth: 1,
    borderTopColor: "#fde68a",
  },
  itemRow: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 12,
    paddingVertical: 10,
    borderBottomWidth: 1,
    borderBottomColor: "#fef3c7",
    gap: 8,
  },
  itemInfo: { flex: 1, minWidth: 0 },
  itemName: {
    fontSize: 12,
    fontWeight: "600",
    color: "#92400e",
  },
  itemStock: {
    fontSize: 11,
    color: "#d97706",
    marginTop: 2,
  },
  shortfallBadge: {
    backgroundColor: "#fee2e2",
    borderRadius: 6,
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderWidth: 1,
    borderColor: "#fecaca",
  },
  shortfallText: {
    fontSize: 11,
    fontWeight: "700",
    color: "#dc2626",
  },
  footer: {
    paddingHorizontal: 12,
    paddingVertical: 8,
    backgroundColor: "#fffbeb",
  },
  footerText: {
    fontSize: 11,
    color: "#d97706",
    lineHeight: 16,
  },
  footerBold: {
    fontWeight: "700",
  },
});
