import { View, Text, Pressable, StyleSheet } from "react-native";
import { useState } from "react";
import { Feather } from "@expo/vector-icons";

type ElsewhereLocation = {
  locationId: string;
  locationName: string;
  sellable: number;
};

type StockItem = {
  itemId: string;
  name: string;
  requested: number;
  sellable: number;
  shortfall: number;
  sufficient: boolean;
  availableElsewhere?: ElsewhereLocation[];
};

type Props = {
  insufficientItems: StockItem[];
  fulfillmentModel?: "stock_first" | "payment_first";
};

export function StockWarning({ insufficientItems, fulfillmentModel }: Props) {
  const [expanded, setExpanded] = useState(false);

  if (!insufficientItems.length) return null;

  const anyTransferable = insufficientItems.some(
    (i) => (i.availableElsewhere?.length ?? 0) > 0,
  );

  return (
    <View style={styles.container}>
      {/* Header */}
      <Pressable style={styles.header} onPress={() => setExpanded((v) => !v)}>
        <View style={styles.iconCircle}>
          <Feather name="alert-triangle" size={14} color="#d97706" />
        </View>
        <View style={styles.headerTextGroup}>
          <Text style={styles.headerTitle}>
            {insufficientItems.length} item
            {insufficientItems.length > 1 ? "s" : ""} with insufficient stock
          </Text>
          {anyTransferable && (
            <Text style={styles.headerSubtitle}>
              <Feather name="repeat" size={11} color="#d97706" /> Stock
              available at other locations — transfer to fulfil
            </Text>
          )}
        </View>
        <Feather
          name={expanded ? "chevron-up" : "chevron-down"}
          size={16}
          color="#d97706"
        />
      </Pressable>

      {/* Expanded rows */}
      {expanded && (
        <View style={styles.body}>
          {insufficientItems.map((item) => (
            <View key={item.itemId} style={styles.itemRow}>
              {/* Item info + shortfall */}
              <View style={styles.itemHeader}>
                <View style={styles.itemInfo}>
                  <Text style={styles.itemName} numberOfLines={1}>
                    {item.name}
                  </Text>
                  <View style={styles.itemStockRow}>
                    <Text style={styles.itemStock}>
                      Requested:{" "}
                      <Text style={styles.itemStockBold}>{item.requested}</Text>
                    </Text>
                    <Text style={styles.dot}>·</Text>
                    <Text style={styles.itemStock}>
                      Available:{" "}
                      <Text style={styles.itemStockBold}>{item.sellable}</Text>
                    </Text>
                  </View>
                </View>
                <View style={styles.shortfallBadge}>
                  <Text style={styles.shortfallText}>
                    −{item.shortfall} short
                  </Text>
                </View>
              </View>

              {/* Transfer hint */}
              {(item.availableElsewhere?.length ?? 0) > 0 && (
                <View style={styles.transferBox}>
                  <Text style={styles.transferTitle}>
                    <Feather name="repeat" size={11} color="#047857" />
                    {"  "}Can transfer from:
                  </Text>
                  {item.availableElsewhere!.map((loc) => (
                    <View key={loc.locationId} style={styles.transferRow}>
                      <Text style={styles.transferLocation}>
                        <Feather name="map-pin" size={11} color="#059669" />
                        {"  "}
                        {loc.locationName}
                      </Text>
                      <Text style={styles.transferQty}>
                        {loc.sellable} units
                      </Text>
                    </View>
                  ))}
                </View>
              )}
            </View>
          ))}

          {/* Footer */}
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
                  {" — restock or transfer before submitting."}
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

  // Header
  header: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 12,
    paddingVertical: 10,
    gap: 10,
  },
  iconCircle: {
    width: 28,
    height: 28,
    borderRadius: 14,
    backgroundColor: "#fef3c7",
    alignItems: "center",
    justifyContent: "center",
  },
  headerTextGroup: {
    flex: 1,
    gap: 2,
  },
  headerTitle: {
    fontSize: 13,
    fontWeight: "600",
    color: "#92400e",
  },
  headerSubtitle: {
    fontSize: 11,
    color: "#d97706",
  },

  // Body
  body: {
    borderTopWidth: 1,
    borderTopColor: "#fde68a",
  },
  itemRow: {
    paddingHorizontal: 12,
    paddingVertical: 10,
    borderBottomWidth: 1,
    borderBottomColor: "#fef3c7",
    gap: 8,
  },
  itemHeader: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: 8,
  },
  itemInfo: {
    flex: 1,
    gap: 4,
  },
  itemName: {
    fontSize: 12,
    fontWeight: "600",
    color: "#92400e",
  },
  itemStockRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
  },
  itemStock: {
    fontSize: 11,
    color: "#d97706",
  },
  itemStockBold: {
    fontWeight: "600",
  },
  dot: {
    fontSize: 11,
    color: "#fbbf24",
  },
  shortfallBadge: {
    backgroundColor: "#fee2e2",
    borderRadius: 20,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderWidth: 1,
    borderColor: "#fecaca",
  },
  shortfallText: {
    fontSize: 11,
    fontWeight: "600",
    color: "#dc2626",
  },

  // Transfer hint
  transferBox: {
    backgroundColor: "#ecfdf5",
    borderRadius: 8,
    borderWidth: 1,
    borderColor: "#a7f3d0",
    padding: 8,
    gap: 4,
  },
  transferTitle: {
    fontSize: 11,
    fontWeight: "600",
    color: "#047857",
    marginBottom: 2,
  },
  transferRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  transferLocation: {
    fontSize: 11,
    color: "#059669",
  },
  transferQty: {
    fontSize: 11,
    fontWeight: "600",
    color: "#047857",
  },

  // Footer
  footer: {
    paddingHorizontal: 12,
    paddingVertical: 8,
    backgroundColor: "#fef9c3",
    borderTopWidth: 1,
    borderTopColor: "#fde68a",
  },
  footerText: {
    fontSize: 11,
    color: "#92400e",
    lineHeight: 16,
  },
  footerBold: {
    fontWeight: "600",
  },
});
